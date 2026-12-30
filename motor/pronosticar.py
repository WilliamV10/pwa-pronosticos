"""Lee los CSV ya descargados, calcula los pronósticos y escribe los JSON de la PWA."""
import json, math, os
from datetime import datetime, timezone
from io import StringIO
from pathlib import Path

import numpy as np
import pandas as pd

LIGAS = ["E0", "SP1", "I1", "D1", "F1", "N1", "P1", "E1", "B1", "SC0", "I2"]
# Cómo se llama cada liga en ESPN, de donde salen los partidos de los próximos días
ESPN = {"eng.1": "E0", "esp.1": "SP1", "ita.1": "I1", "ger.1": "D1", "fra.1": "F1", "ned.1": "N1",
        "por.1": "P1", "eng.2": "E1", "bel.1": "B1", "sco.1": "SC0", "ita.2": "I2"}
CSV, SALIDA = Path(os.environ.get("CSV", "csv")), Path(os.environ.get("SALIDA", "public/datos"))
ESCUDOS = Path(__file__).parent.parent / "public/escudos.json"
CUOTAS = ["AvgH", "AvgD", "AvgA", "Avg>2.5", "Avg<2.5"]
REAL = ["FTHG", "FTAG", "HTHG", "HTAG", "HC", "AC", "HY", "AY"]
TIROS = ["HS", "AS", "HST", "AST"]  # totales y a puerta; solo para las gráficas
RHO, PRIMERA_MITAD = -0.10, 0.447
# Lo que no se publica en una liga porque ahí acierta menos que decir siempre lo más común. "Ambos marcan" en la
# Serie B: 49.2% contra 54.8% en 1,139 partidos, y por debajo en cada una de las tres temporadas medidas.
SIN_PUBLICAR = {"I2": ["ambos"]}
# columnas, vida media (días), encogimiento, dispersión, (local, visita), (ventaja, ventaja², goles), líneas
CONTEOS = {
    "corners":   (["HC", "AC"], 150, 200, 0.015, (-0.047, 0.038), (0.152, -0.016, 0.045), (8.5, 9.5, 10.5)),
    "amarillas": (["HY", "AY"], 90, 50, 0.0, (0.043, 0.008), (-0.068, -0.052, 0.033), (3.5, 4.5, 5.5)),
}
SUMA = np.add.outer(np.arange(11), np.arange(11))
# Lo que se cuenta en rachas y escenarios. f, c = goles a favor y en contra; m = goles de la
# primera mitad; k = corners; a = amarillas (los tres últimos, de los dos equipos juntos)
EVENTOS = {
    "gana": lambda f, c, m, k, a: f > c, "empata": lambda f, c, m, k, a: f == c,
    "pierde": lambda f, c, m, k, a: f < c, "marca": lambda f, c, m, k, a: f > 0,
    "recibe": lambda f, c, m, k, a: c > 0, "ambos": lambda f, c, m, k, a: min(f, c) > 0,
    "mas15": lambda f, c, m, k, a: f + c > 1, "mas25": lambda f, c, m, k, a: f + c > 2,
    "mas35": lambda f, c, m, k, a: f + c > 3, "mitad05": lambda f, c, m, k, a: m > 0,
    "corners95": lambda f, c, m, k, a: k > 9, "amarillas35": lambda f, c, m, k, a: a > 3,
}


def leer(ruta):
    crudo = ruta.read_bytes()
    try:
        texto = crudo.decode("utf-8-sig")
    except UnicodeDecodeError:
        texto = crudo.decode("latin-1")
    df = pd.read_csv(StringIO(texto), on_bad_lines="skip").dropna(subset=["HomeTeam", "AwayTeam"])
    # Si al archivo le falta una columna, queda vacía
    df = df.reindex(columns=["Div", "Date", "Time", "HomeTeam", "AwayTeam"] + CUOTAS + REAL + TIROS)
    hora = pd.to_datetime(df["Date"] + " " + df["Time"].astype(object).fillna("15:00"), dayfirst=True, format="mixed")
    df["inicio"], df["linea"] = hora.dt.tz_localize("Europe/London").dt.tz_convert("UTC"), 2.5  # la de las cuotas de goles
    return df


def decimal(cuota):
    """De cuota americana a decimal: -145 da 1.69 y 350 da 4.5."""
    cuota = pd.to_numeric(cuota, errors="coerce")
    return 1 + (cuota / 100 if cuota > 0 else 100 / -cuota) if cuota else math.nan


def de_espn():
    """Los partidos de los próximos días según ESPN, con la misma forma que fixtures.csv. El archivo de cada equipo en
    escudos.json lleva su número de ESPN: con él se sabe cómo lo llama el CSV."""
    equipos = {ruta.split("/")[1]: e for e, ruta in json.loads(ESCUDOS.read_text("utf-8")).items()}
    filas = []
    for ruta in sorted((CSV / "espn").glob("*.json")):
        try:
            ligas = json.loads(ruta.read_text("utf-8"))["sports"][0]["leagues"]
        except (ValueError, LookupError, TypeError):
            print(f"::warning::{ruta.name} no trae partidos")
            continue
        for liga, x in ((l["slug"], x) for l in ligas if l["slug"] in ESPN for x in l["events"] if x["status"] == "pre"):
            lados = {c["homeAway"]: c for c in x["competitors"]}
            local, visita = (equipos.get(str(lados[k]["id"])) for k in ("home", "away"))
            if not (local and visita):
                print("::warning::equipo de ESPN sin número en escudos.json:", x["name"], [lados[k]["id"] for k in lados])
                continue
            o = x.get("odds") or {}
            cuotas = [*((o.get(k) or {}).get("moneyLine") for k in ("home", "draw", "away")), o.get("overOdds"), o.get("underOdds")]
            filas.append([ESPN[liga], pd.Timestamp(x["date"]), local, visita, *map(decimal, cuotas), o.get("overUnder")])
    return pd.DataFrame(filas, columns=["Div", "inicio", "HomeTeam", "AwayTeam", *CUOTAS, "linea"])


def juntar(fixtures, espn):
    """Los próximos partidos de las dos fuentes, sin repetir. Se quedan las cuotas de fixtures.csv, que son el promedio
    de muchas casas, y la hora de ESPN, que se corrige si el partido se mueve."""
    cruce = ["Div", "HomeTeam", "AwayTeam"]
    x = pd.concat([fixtures, espn], ignore_index=True)
    x["inicio"] = pd.to_datetime(x["inicio"], utc=True)
    x["sin"] = ~(x[CUOTAS].apply(pd.to_numeric, errors="coerce") > 1).all(axis=1)
    x["inicio"] = x.groupby(cruce)["inicio"].transform("last")
    return x.sort_values("sin", kind="stable").drop_duplicates(cruce).drop(columns="sin")


def con_clave(df, prefijo):
    """Le pone a cada partido su id. En Escocia y en Bélgica un cruce se repite en la misma cancha: el segundo
    lleva "-2". Los partidos tienen que venir en orden."""
    vez = df.groupby(["HomeTeam", "AwayTeam"]).cumcount() + 1
    return df.assign(clave=prefijo + df["HomeTeam"] + "-" + df["AwayTeam"] + vez.map(lambda n: f"-{n}" if n > 1 else ""))


def sin_margen(cuotas):
    """Probabilidades que suman 1 (método de la potencia)."""
    q, bajo, alto = 1 / np.asarray(cuotas, float), 0.5, 3.0
    for _ in range(60):
        k = (bajo + alto) / 2
        bajo, alto = (k, alto) if (q ** k).sum() > 1 else (bajo, k)
    return q ** k


def matriz(gl, gv):
    """Probabilidad de cada marcador: fila = goles del local, columna = goles de la visita."""
    i = np.arange(11)
    fac = np.array([math.factorial(x) for x in i], float)
    m = np.outer(np.exp(-gl) * gl ** i / fac, np.exp(-gv) * gv ** i / fac)
    m[0, 0] *= 1 - gl * gv * RHO
    m[0, 1] *= 1 + gl * RHO
    m[1, 0] *= 1 + gv * RHO
    m[1, 1] *= 1 - RHO
    return m / m.sum()


def goles_esperados(p1, p2, mas, linea=2.5):
    """Goles de cada equipo que reproducen las probabilidades de las cuotas."""
    def error(v):
        m = matriz(*np.exp(v))
        return np.array([np.tril(m, -1).sum() - np.triu(m, 1).sum() - (p1 - p2), m[SUMA > linea].sum() - mas])
    v = np.log([1.5, 1.2])
    for _ in range(20):
        e = error(v)
        J = np.column_stack([(error(v + h) - e) / 1e-4 for h in np.eye(2) * 1e-4])
        v = np.clip(v - np.clip(np.linalg.solve(J, e), -0.5, 0.5), -3, 2)
    return np.exp(v)


def ritmos(df, cols, ahora, vida, k):
    """Ritmo de cada equipo a favor (A) y en contra (D); lo reciente pesa más."""
    x = df.dropna(subset=cols)
    w = 0.5 ** ((ahora - x["inicio"]).dt.total_seconds().to_numpy() / 86400 / vida)
    eq = {e: i for i, e in enumerate(sorted(set(x["HomeTeam"]) | set(x["AwayTeam"])))}
    l, v = x["HomeTeam"].map(eq).to_numpy(), x["AwayTeam"].map(eq).to_numpy()
    yl, yv = (x[c].to_numpy(float) for c in cols)
    suma = lambda i, z: np.bincount(i, z, len(eq))
    A = D = np.ones(len(eq))
    for _ in range(40):
        ml = (w * yl).sum() / (w * A[l] * D[v]).sum()
        mv = (w * yv).sum() / (w * A[v] * D[l]).sum()
        A = (suma(l, w * yl) + suma(v, w * yv) + k) / (suma(l, w * ml * D[v]) + suma(v, w * mv * D[l]) + k)
        D = (suma(v, w * yl) + suma(l, w * yv) + k) / (suma(v, w * ml * A[l]) + suma(l, w * mv * A[v]) + k)
    return eq, A, D, ml, mv, suma(l, w) + suma(v, w)


def mas_de(mu, linea, disp=0.0):
    """P(total > línea): Poisson, o binomial negativa si disp > 0."""
    p, acum = (1 + disp * mu) ** (-1 / disp) if disp else math.exp(-mu), 0.0
    for x in range(int(linea) + 1):
        acum += p
        p *= (1 / disp + x) * disp * mu / (1 + disp * mu) / (x + 1) if disp else mu / (x + 1)
    return 1 - acum


def pronosticar(f, conteos):
    """Todos los mercados de un partido, o None si faltan cuotas válidas."""
    c, linea = pd.to_numeric(f[CUOTAS], errors="coerce").to_numpy(float), f["linea"]
    if not (c > 1).all() or linea % 1 != 0.5:
        return None
    p1, px, p2 = sin_margen(c[:3])
    gl, gv = goles_esperados(p1, p2, sin_margen(c[3:])[0], linea)
    m, total, ventaja = matriz(gl, gv), gl + gv, gl - gv
    p = {"1": p1, "X": px, "2": p2, "ambos": m[1:, 1:].sum(),
         "marca_local": m[1:, :].sum(), "marca_visita": m[:, 1:].sum()}
    for n in (1, 2, 3):
        p[f"mas{n}5"] = m[SUMA > n].sum()
    for n in (0, 1):
        p[f"mitad{n}5"] = mas_de(total * PRIMERA_MITAD, n)
    # Con tres decimales la app puede rehacer cualquier línea y le da lo mismo que aquí
    esperados = {"goles": [round(gl, 3), round(gv, 3)]}
    for nombre, (_, _, _, disp, (a_l, a_v), (b1, b2, b3), lineas) in CONTEOS.items():
        eq, A, D, ml, mv, peso = conteos[nombre]
        l, v = eq.get(f["HomeTeam"]), eq.get(f["AwayTeam"])
        if l is None or v is None or min(peso[l], peso[v]) < 3:
            continue  # sin historial suficiente: mejor no publicar
        comun = b2 * ventaja ** 2 + b3 * math.log(total / 2.7)
        mu = [ml * A[l] * D[v] * math.exp(a_l + b1 * ventaja + comun),
              mv * A[v] * D[l] * math.exp(a_v - b1 * ventaja + comun)]
        esperados[nombre] = [round(x, 3) for x in mu]
        for linea in lineas:
            p[f"{nombre}{int(linea * 10)}"] = mas_de(sum(mu), linea, disp)
    top = np.argsort(m, axis=None)[::-1][:3]
    return {"p": {k: round(float(x), 3) for k, x in p.items()}, "esperados": esperados,
            "marcadores": [[f"{i // 11}-{i % 11}", round(float(m.flat[i]), 3)] for i in top]}


def por_equipo(df):
    """Partidos de cada equipo, del más viejo al más nuevo. Cada uno: fecha, rival, sede, goles a favor y
    en contra; de los dos equipos juntos, goles de la 1.ª mitad, corners y amarillas; y del equipo solo,
    corners, amarillas, tiros a favor y en contra, tiros a puerta a favor y en contra, y goles de la 1.ª mitad."""
    equipos = {}
    for _, f in df.dropna(subset=REAL).sort_values("inicio").iterrows():
        gl, gv, ml, mv, cl, cv, al, av = (int(x) for x in f[REAL])
        tl, tv, pl, pv = (int(f[c]) if pd.notna(f.get(c)) else None for c in TIROS)
        dia, ambos = f["inicio"].strftime("%Y-%m-%d"), [ml + mv, cl + cv, al + av]
        equipos.setdefault(f["HomeTeam"], []).append([dia, f["AwayTeam"], "casa", gl, gv, *ambos, cl, al, tl, tv, pl, pv, ml])
        equipos.setdefault(f["AwayTeam"], []).append([dia, f["HomeTeam"], "fuera", gv, gl, *ambos, cv, av, tv, tl, pv, pl, mv])
    return equipos


def anteriores(df, equipos, liga):
    """Los partidos de la liga en las temporadas pasadas, y los que esos equipos jugaron en otra, del más viejo al más
    nuevo, para las gráficas. Cada uno: fecha, local, visita y, primero lo del local, goles, goles de la 1.ª mitad,
    corners, amarillas, tiros y tiros a puerta. Al final va la liga, si ese partido fue en otra."""
    suyos = (df["liga"] == liga) | df["HomeTeam"].isin(equipos) | df["AwayTeam"].isin(equipos)
    x = df[suyos].dropna(subset=REAL).sort_values("inicio")
    return [[f["inicio"].strftime("%Y-%m-%d"), f["HomeTeam"], f["AwayTeam"],
             *(int(f[c]) if pd.notna(f[c]) else None for c in REAL + TIROS), *([f["liga"]] if f["liga"] != liga else [])]
            for _, f in x.iterrows()]


def hechos(partidos, sede=None):
    """Por evento: [veces, racha]. Racha positiva: seguidos que se dio; negativa: seguidos que no."""
    partidos = [x for x in partidos if sede in (None, x[2])]
    r = {"n": len(partidos)}
    for nombre, se_dio in EVENTOS.items():
        s = [se_dio(*x[3:8]) for x in partidos]
        racha = next((i for i, ok in enumerate(reversed(s)) if ok != s[-1]), len(s))
        r[nombre] = [sum(s), racha if s and s[-1] else -racha]
    return r


def registro(liga, f, conteos, equipos):
    """Pronóstico de un partido con lo que traen los dos equipos en la temporada."""
    r = pronosticar(f, conteos)
    if r is None:
        return None
    for mercado in SIN_PUBLICAR.get(liga, []):
        del r["p"][mercado]
    l, v = equipos.get(f["HomeTeam"], []), equipos.get(f["AwayTeam"], [])
    return {"liga": liga, "inicio": f["inicio"].strftime("%Y-%m-%dT%H:%MZ"),
            "local": f["HomeTeam"], "visita": f["AwayTeam"], **r,
            "hechos": {"local": {"todos": hechos(l), "sede": hechos(l, "casa")},
                       "visita": {"todos": hechos(v), "sede": hechos(v, "fuera")}},
            "real": None}


def resultado(f):
    """Lo que pasó en el partido, o None si al CSV le falta algo."""
    if f[REAL].isna().any():
        return None
    gl, gv, ml, mv, cl, cv, al, av = (int(x) for x in f[REAL])
    return {"goles": [gl, gv], "mitad": ml + mv, "corners": cl + cv, "amarillas": al + av}


def cumplio(k, r):
    """¿Se dio el mercado k con el resultado real r?"""
    l, v = r["goles"]
    if k in ("1", "X", "2"):
        return k == ("1" if l > v else "2" if v > l else "X")
    if k in ("ambos", "marca_local", "marca_visita"):
        return {"ambos": min(l, v), "marca_local": l, "marca_visita": v}[k] > 0
    nombre, linea = k.rstrip("0123456789"), int(k.lstrip("abcdefghijklmnopqrstuvwxyz")) / 10
    return {"mas": l + v, **r}[nombre] > linea


def aciertos(historial):
    """Por mercado y tramo: cuántas veces se cumplió lo que la app daba como más probable."""
    tramos = {}
    for h in (h for h in historial.values() if h["real"]):
        p, favorito = h["p"], max("1X2", key=lambda k: h["p"][k])
        casos = [("1X2", p[favorito], cumplio(favorito, h["real"]))]
        for k in p.keys() - {"1", "X", "2"}:
            si = p[k] >= 0.5
            casos.append((k, p[k] if si else 1 - p[k], cumplio(k, h["real"]) == si))
        for mercado, prob, ok in casos:
            t = tramos.setdefault((mercado, min(int(prob * 10), 9) * 10), [0, 0.0, 0])
            t[0] += 1
            t[1] += prob
            t[2] += ok
    return {"partidos": sum(1 for h in historial.values() if h["real"]),
            "reconstruidos": sum(1 for h in historial.values() if h["real"] and h.get("reconstruido")),
            "tramos": [{"mercado": m, "desde": d, "n": n, "dicho": round(100 * s / n, 1),
                        "cumplido": round(100 * c / n, 1)} for (m, d), (n, s, c) in sorted(tramos.items())]}


def main():
    ahora = pd.Timestamp(os.environ.get("AHORA") or datetime.now(timezone.utc)).tz_convert("UTC")
    a = ahora.year - (ahora.month < 7)
    temporadas = [f"{(a - i) % 100:02d}{(a - i + 1) % 100:02d}" for i in range(3)]
    SALIDA.mkdir(parents=True, exist_ok=True)
    ruta = SALIDA / "historial.json"
    historial = json.loads(ruta.read_text("utf-8")) if ruta.exists() else {}
    rachas, bajadas, pendientes, proximos = [], {}, [], juntar(leer(CSV / "fixtures.csv"), de_espn())
    for liga in LIGAS:
        archivos = [(t, CSV / t / f"{liga}.csv") for t in temporadas]
        jugados = pd.concat([leer(r).assign(t=t) for t, r in archivos if r.exists()], ignore_index=True)
        jugados = jugados[jugados["FTHG"].notna() & (jugados["inicio"] < ahora)]
        nuevos = proximos[(proximos["Div"] == liga) & (proximos["inicio"] > ahora)].assign(t="")
        temporada = pd.concat([jugados[jugados["t"] == temporadas[0]], nuevos]).sort_values("inicio", kind="stable")
        temporada = con_clave(temporada, f"{liga}-{temporadas[0]}-")
        actual, nuevos = temporada[temporada["t"] != ""], temporada[temporada["t"] == ""]
        bajadas[liga] = jugados[jugados["t"] != temporadas[0]].assign(liga=liga), {*temporada["HomeTeam"], *temporada["AwayTeam"]}
        equipos = por_equipo(actual)
        calcular = lambda df, hasta: {n: ritmos(df, c[0], hasta, c[1], c[2]) for n, c in CONTEOS.items()}
        # Los jugados que no tienen pronóstico (la primera vez son todos; después, los de una ejecución
        # perdida) se reconstruyen solo con datos anteriores a cada día
        faltan = actual[~actual["clave"].isin(historial)]
        for dia, grupo in faltan.groupby(faltan["inicio"].dt.floor("D")):
            conteos = calcular(jugados[jugados["inicio"] < dia], dia)
            antes = {e: [x for x in xs if x[0] < f"{dia:%Y-%m-%d}"] for e, xs in equipos.items()}
            for _, f in grupo.iterrows():
                r = registro(liga, f, conteos, antes)
                if r:
                    historial[f["clave"]] = {**r, "reconstruido": True}
        for _, f in actual.iterrows():
            h = historial.get(f["clave"])
            if h:
                h["real"] = resultado(f) or h["real"]
        conteos = calcular(jugados, ahora)
        for _, f in nuevos.iterrows():
            r = registro(liga, f, conteos, equipos)  # al empezar el partido queda congelado
            if r:
                historial[f["clave"]] = r
            elif f["clave"] not in historial:  # todavía no hay cuotas: se publica solo que se juega
                pendientes.append({"liga": liga, "inicio": f["inicio"].strftime("%Y-%m-%dT%H:%MZ"),
                                   "local": f["HomeTeam"], "visita": f["AwayTeam"]})
        rachas += [{"liga": liga, "equipo": e, "todos": hechos(xs), "casa": hechos(xs, "casa"),
                    "fuera": hechos(xs, "fuera"), "ultimos": xs} for e, xs in sorted(equipos.items())]
    escribir = lambda n, x: (SALIDA / n).write_text(json.dumps(x, ensure_ascii=False, separators=(",", ":")), "utf-8")
    generado = ahora.strftime("%Y-%m-%dT%H:%MZ")
    futuros = [{"id": k, **h} for k, h in historial.items() if pd.Timestamp(h["inicio"]) > ahora]
    escribir("historial.json", historial)
    futuros.sort(key=lambda h: (h["inicio"], h["id"]))
    # Los que ya empezaron y todavía no traen resultado: la app los muestra en "Jugados" mientras llega
    esperando = [{"id": k, **{c: h[c] for c in ("liga", "inicio", "local", "visita")}} for k, h in historial.items()
                 if not h["real"] and pd.Timedelta(0) <= ahora - pd.Timestamp(h["inicio"]) < pd.Timedelta(days=4)]
    escribir("pronosticos.json", {"generado": generado, "partidos": futuros, "esperando": esperando,
                                  "pendientes": sorted(pendientes, key=lambda x: x["inicio"])})
    escribir("rachas.json", {"generado": generado, "equipos": rachas})
    escribir("aciertos.json", aciertos(historial))
    # Un archivo por liga, que la app baja solo al ver gráficas. Un recién ascendido trae también lo que jugó en la
    # otra división de su país ("E0" y "E1"), si se baja.
    pais = lambda liga: liga.rstrip("0123456789")
    for liga, (_, equipos) in bajadas.items():
        antes = pd.concat([df for l, (df, _) in bajadas.items() if pais(l) == pais(liga)])
        escribir(f"anteriores-{liga}.json", {"partidos": anteriores(antes, equipos, liga)})
    print(len(futuros), "partidos próximos,", len(pendientes), "sin cuotas,", sum(1 for h in historial.values() if h["real"]), "con resultado,",
          len(rachas), "equipos")


if __name__ == "__main__":
    main()

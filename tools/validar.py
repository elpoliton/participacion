#!/usr/bin/env python3
"""Valida datos/alertas.json. Uso: python3 tools/validar.py  (sale con código 1 si hay errores)."""
import json, re, sys
from pathlib import Path

ARCHIVO = Path(__file__).resolve().parent.parent / "datos" / "alertas.json"

CATEGORIAS = {"presupuesto", "rendicion", "concertacion", "vecinal", "consulta", "prepublicacion",
              "juventud", "derechos", "elecciones", "normativa-electoral", "judicial", "colegios",
              "universidades", "sociedad-civil", "redes"}
TIPOS = {"norma", "convocatoria", "eleccion", "evento", "noticia"}
AMBITOS = {"nacional", "regional", "provincial", "distrital", "institucional"}
MODALIDADES = {"presencial", "virtual", "mixta", ""}
ACCESOS = {"libre", "pro"}
OBLIGATORIOS = ["id", "publicado", "agregado", "tipo", "categoria", "titulo", "resumen", "entidad",
                "ambito", "lugar", "lat", "lng", "fuente", "enlace", "acceso", "destacado"]
FECHA = re.compile(r"^\d{4}-\d{2}-\d{2}$")
HORA = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


def main():
    errores = []
    try:
        datos = json.loads(ARCHIVO.read_text(encoding="utf-8"))
    except Exception as e:
        print(f"ERROR: datos/alertas.json no es JSON válido: {e}")
        return 1
    if not isinstance(datos, list):
        print("ERROR: datos/alertas.json debe ser una lista")
        return 1
    ids = set()
    for i, a in enumerate(datos):
        ref = a.get("id", f"#{i}")
        def err(msg):
            errores.append(f"{ref}: {msg}")
        for c in OBLIGATORIOS:
            if c not in a or a[c] is None or (isinstance(a[c], str) and not a[c].strip() and c not in ("lugar",)):
                err(f"falta el campo obligatorio «{c}»")
        if a.get("id") in ids:
            err("id repetido")
        ids.add(a.get("id"))
        if a.get("tipo") not in TIPOS:
            err(f"tipo inválido «{a.get('tipo')}»")
        if a.get("categoria") not in CATEGORIAS:
            err(f"categoría inválida «{a.get('categoria')}»")
        if a.get("ambito") not in AMBITOS:
            err(f"ámbito inválido «{a.get('ambito')}»")
        if a.get("modalidad", "") not in MODALIDADES:
            err(f"modalidad inválida «{a.get('modalidad')}»")
        if a.get("acceso") not in ACCESOS:
            err(f"acceso inválido «{a.get('acceso')}»")
        for c in ("publicado", "agregado", "actualizado", "fecha_clave"):
            v = a.get(c, "")
            if v and not FECHA.match(v):
                err(f"«{c}» debe tener formato AAAA-MM-DD")
        if a.get("hora") and not HORA.match(a["hora"]):
            err("«hora» debe tener formato HH:MM")
        for c in ("lat", "lng"):
            if not isinstance(a.get(c), (int, float)):
                err(f"«{c}» debe ser un número")
        if not isinstance(a.get("destacado"), bool):
            err("«destacado» debe ser true o false")
        if not str(a.get("enlace", "")).startswith("http"):
            err("«enlace» debe empezar con http")
        for r in a.get("relacionados", []) or []:
            if not r.get("titulo") or not str(r.get("enlace", "")).startswith("http"):
                err("cada relacionado necesita «titulo» y «enlace»")
            if r.get("fecha") and not FECHA.match(r["fecha"]):
                err("fecha de relacionado debe ser AAAA-MM-DD")
        if not isinstance(a.get("etiquetas", []), list):
            err("«etiquetas» debe ser una lista")
    # Boletines diarios
    ruta_b = ARCHIVO.parent / "boletines.json"
    if ruta_b.exists():
        try:
            boletines = json.loads(ruta_b.read_text(encoding="utf-8"))
            fechas = set()
            for b in boletines:
                if not FECHA.match(str(b.get("fecha", ""))):
                    errores.append(f"boletines.json: fecha inválida «{b.get('fecha')}»")
                if b.get("fecha") in fechas:
                    errores.append(f"boletines.json: fecha repetida {b.get('fecha')}")
                fechas.add(b.get("fecha"))
                if not b.get("titulo") or not b.get("contenido"):
                    errores.append(f"boletines.json {b.get('fecha')}: falta «titulo» o «contenido»")
        except Exception as e:
            errores.append(f"boletines.json no es JSON válido: {e}")
    ruta_t = ARCHIVO.parent / "tareas.json"
    if ruta_t.exists():
        try:
            json.loads(ruta_t.read_text(encoding="utf-8"))
        except Exception as e:
            errores.append(f"tareas.json no es JSON válido: {e}")
    ruta_pp = ARCHIVO.parent / "pp-lima.json"
    if ruta_pp.exists():
        try:
            pp = json.loads(ruta_pp.read_text(encoding="utf-8"))
            for p in pp.get("procesos", []):
                n = p.get("nombre", "?")
                if p.get("tipo") not in {"metropolitano", "distrital"}:
                    errores.append(f"pp-lima.json {n}: tipo inválido")
                if p.get("estado") not in {"documentado", "sin_datos"}:
                    errores.append(f"pp-lima.json {n}: estado inválido")
                if not all(isinstance(p.get(c), (int, float)) for c in ("lat", "lng")):
                    errores.append(f"pp-lima.json {n}: lat/lng deben ser números")
                if p.get("estado") == "documentado" and not str(p.get("enlace", "")).startswith("http"):
                    errores.append(f"pp-lima.json {n}: un proceso documentado necesita «enlace»")
        except Exception as e:
            errores.append(f"pp-lima.json no es JSON válido: {e}")
    if errores:
        print(f"{len(errores)} error(es):")
        for e in errores:
            print(" -", e)
        return 1
    print(f"OK: {len(datos)} alertas válidas")
    return 0


if __name__ == "__main__":
    sys.exit(main())

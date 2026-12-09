"""Conteos esperados de la carga, calculados sin usar el cargador de la API.

Reglas: recorte de espacios, categoría y subcategoría en mayúsculas, UPC de
1 a 11 dígitos rellenado a 12, fila desplazada reparada, UPC repetido gana el
UpdatedDate más reciente. Se rechaza UPC inválido, categoría o subcategoría
vacía, y subcategoría que no pertenece a la categoría.
"""
import csv
import json
import re
import sys
from datetime import datetime

FORMATS = ("%Y-%m-%dT%H:%M:%SZ", "%d/%m/%Y %H:%M")


def parse_date(text):
    for fmt in FORMATS:
        try:
            return datetime.strptime(text.strip(), fmt)
        except ValueError:
            continue
    return None


def repair_shifted(row):
    if len(row) == 10 and not re.fullmatch(r"\d+", row[2].strip()) and re.fullmatch(r"\d{12}", row[3].strip()):
        return [row[0], row[1] + "," + row[2]] + row[3:]
    return row


def main(path):
    with open(path, encoding="utf-8", newline="") as handle:
        rows = list(csv.reader(handle))[1:]
    products, rejected = {}, []
    for raw in rows:
        row = [v.strip() for v in repair_shifted(raw)]
        row_id, _desc, upc, cat, sub, _added, updated = row[:7]
        cat, sub = cat.upper(), sub.upper()
        if re.fullmatch(r"\d{1,11}", upc):
            upc = upc.zfill(12)
        if not re.fullmatch(r"\d{12}", upc):
            rejected.append(row_id)
        elif not cat or not sub or not sub.startswith(cat + "-"):
            rejected.append(row_id)
        else:
            current = products.get(upc)
            newer = (
                (parse_date(updated) or datetime.min) > (parse_date(current[1]) or datetime.min)
                if current
                else True
            )
            if newer:
                products[upc] = (row_id, updated, cat, sub)
    result = {
        "filas": len(rows),
        "productos": len(products),
        "categorias": len({p[2] for p in products.values()}),
        "subcategorias": len({(p[2], p[3]) for p in products.values()}),
        "rechazadas": sorted(rejected, key=int),
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "data/productos.csv")

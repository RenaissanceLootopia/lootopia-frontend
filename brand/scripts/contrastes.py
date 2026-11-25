#!/usr/bin/env python3
"""Calcule les ratios de contraste WCAG 2 de la palette Lootopia et génère les tables de la charte.

Source unique : brand/tokens.json. Aucune dépendance (Python 3.8 ou plus).

Utilisation :
  python3 brand/scripts/contrastes.py                      affiche les tables, code de sortie 1 si un seuil échoue
  python3 brand/scripts/contrastes.py --ecrire docs/charte-graphique.md
        remplace les blocs situés entre <!-- debut:NOM --> et <!-- fin:NOM -->
  python3 brand/scripts/contrastes.py --css brand/variables-design.css
        écrit les variables CSS des deux thèmes

Les ratios sont arrondis à l'inférieur (deux décimales) pour ne jamais surestimer un contraste.
La distance entre deux couleurs est le Delta E CIE76 calculé dans l'espace CIELAB (D65).
"""
import argparse
import json
import math
import re
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parents[2]
TOKENS = RACINE / "brand" / "tokens.json"


def canaux(hexa):
    hexa = hexa.lstrip("#")
    return [int(hexa[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def lineaire(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def luminance(hexa):
    r, g, b = (lineaire(c) for c in canaux(hexa))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(a, b):
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def lab(hexa):
    r, g, b = (lineaire(c) for c in canaux(hexa))
    x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047
    y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883

    def f(t):
        return t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116

    return 116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))


def delta_e(a, b):
    return math.dist(lab(a), lab(b))


def plancher(v):
    return math.floor(v * 100) / 100


def fr(v):
    return f"{v:.2f}".replace(".", ",")


def charger():
    return json.loads(TOKENS.read_text(encoding="utf-8"))


def valeurs(donnees, theme):
    return {c["nom"]: c[theme] for c in donnees["couleurs"]}


def table_variables(donnees):
    lignes = ["| Variable | Thème clair | Thème sombre | Usage |", "|---|---|---|---|"]
    for c in donnees["couleurs"] + donnees["autres"]:
        lignes.append(f"| `{c['nom']}` | `{c['clair']}` | `{c['sombre']}` | {c['usage']} |")
    return "\n".join(lignes)


def table_contrastes(donnees, theme, echecs):
    v = valeurs(donnees, theme)
    lignes = ["| Avant-plan | Fond | Valeurs | Ratio | Seuil | Résultat | Usage |",
              "|---|---|---|---|---|---|---|"]
    for p in donnees["contrastes"]:
        a, b = v[p["avant"]], v[p["fond"]]
        r = plancher(ratio(a, b))
        if p["min"] == 0:
            seuil, res = "exempté", "information"
        else:
            seuil = f"{fr(p['min'])}:1"
            ok = r >= p["min"]
            res = "conforme" if ok else "ÉCHEC"
            if not ok:
                echecs.append(f"{theme} : {p['avant']} sur {p['fond']} = {fr(r)}:1 < {seuil}")
        lignes.append(f"| `{p['avant']}` | `{p['fond']}` | {a} sur {b} | **{fr(r)}:1** | {seuil} | {res} | {p['usage']} |")
    return "\n".join(lignes)


def table_distinctions(donnees, echecs, seuil=20.0):
    lignes = ["| Couleur | Comparée à | Delta E clair | Delta E sombre |", "|---|---|---|---|"]
    for a, b in donnees["distinctions"]:
        cells = []
        for theme in ("clair", "sombre"):
            v = valeurs(donnees, theme)
            d = delta_e(v[a], v[b])
            if d < seuil:
                echecs.append(f"{theme} : {a} trop proche de {b} (Delta E {d:.1f})")
            cells.append(f"{d:.1f}".replace(".", ","))
        lignes.append(f"| `{a}` | `{b}` | {cells[0]} | {cells[1]} |")
    return "\n".join(lignes)


def css(donnees):
    def bloc(theme):
        out = []
        for c in donnees["couleurs"]:
            out.append(f"  {c['nom']}: {c[theme]};")
        for c in donnees["autres"]:
            if theme == "clair" or c["sombre"] != "identique":
                out.append(f"  {c['nom']}: {c['clair'] if c['sombre'] == 'identique' else c[theme]};")
        return "\n".join(out)

    sombre = bloc("sombre")
    polices = "".join(
        f"@font-face {{\n  font-family: '{fam}';\n  font-style: normal;\n  font-weight: {w};\n  font-display: swap;\n"
        f"  src: url('/fonts/{fichier}.woff2') format('woff2');\n}}\n\n"
        for fam, w, fichier in (("Outfit", 600, "outfit-600"), ("Public Sans", 400, "public-sans-400"),
                                ("Public Sans", 600, "public-sans-600")))
    return ("/* Variables de design Lootopia, générées par brand/scripts/contrastes.py depuis brand/tokens.json. */\n\n"
            + polices +
            ":root,\n[data-theme='light'] {\n  color-scheme: light;\n" + bloc("clair") + "\n}\n\n"
            "@media (prefers-color-scheme: dark) {\n  :root:not([data-theme='light']) {\n    color-scheme: dark;\n"
            + "\n".join("  " + l for l in sombre.splitlines()) + "\n  }\n}\n\n"
            "[data-theme='dark'] {\n  color-scheme: dark;\n" + sombre + "\n}\n\n"
            "@media (prefers-reduced-motion: reduce) {\n  :root {\n    --duration-fast: 0ms;\n    --duration-base: 0ms;\n  }\n}\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ecrire", help="fichier Markdown dont les blocs générés sont remplacés")
    ap.add_argument("--css", help="fichier CSS de variables à écrire")
    args = ap.parse_args()
    donnees = charger()
    echecs = []
    blocs = {
        "variables": table_variables(donnees),
        "contrastes-clair": table_contrastes(donnees, "clair", echecs),
        "contrastes-sombre": table_contrastes(donnees, "sombre", echecs),
        "distinctions": table_distinctions(donnees, echecs),
    }
    if args.ecrire:
        chemin = Path(args.ecrire)
        texte = chemin.read_text(encoding="utf-8")
        for nom, contenu in blocs.items():
            motif = re.compile(rf"(<!-- debut:{nom} -->\n).*?(<!-- fin:{nom} -->)", re.S)
            if not motif.search(texte):
                sys.exit(f"bloc {nom} introuvable dans {chemin}")
            texte = motif.sub(lambda m: m.group(1) + contenu + "\n" + m.group(2), texte)
        chemin.write_text(texte, encoding="utf-8")
        print(f"tables écrites dans {chemin}")
    if args.css:
        Path(args.css).write_text(css(donnees), encoding="utf-8")
        print(f"variables écrites dans {args.css}")
    if not args.ecrire and not args.css:
        for nom, contenu in blocs.items():
            print(f"## {nom}\n\n{contenu}\n")
    nb = len(donnees["contrastes"]) * 2
    if echecs:
        print("\n".join(echecs))
        sys.exit(1)
    print(f"{nb} couples de contraste vérifiés (clair et sombre), {len(donnees['distinctions']) * 2} distinctions : tout est conforme")


if __name__ == "__main__":
    main()

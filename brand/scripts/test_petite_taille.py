#!/usr/bin/env python3
"""Vérifie sur les rendus PNG réels (16 et 32 px) que la flèche du panneau reste lisible.

Aucune dépendance : lecteur PNG minimal (8 bits, RGB ou RGBA, non entrelacé).

Pour chaque image, chaque pixel est rangé dans la couleur pure la plus proche (fond, poteau, panneau),
ce qui revient à une couverture d'au moins 50 %.
L'anneau extérieur (1/16 de la taille) est ignoré : il ne contient que les coins lissés de la tuile. La flèche est lisible si :
  1. au moins N colonnes de panneau dépassent à droite le pied du poteau (N = 15 % de la taille, 3 au minimum) ;
  2. la hauteur du panneau décroît dans ces colonnes (pointe) et la dernière colonne fait au plus
     la moitié de la première ;
  3. le panneau pèse plus que le poteau (il domine la lecture, loin d'un t seul).

Les rendus sont produits par Chrome sans interface (headless), à la taille exacte et sur un fond fixé.
Utilisation : python3 brand/scripts/test_petite_taille.py   (code de sortie 1 si un rendu attendu conforme échoue)
"""
import struct
import sys
import zlib
from pathlib import Path

RACINE = Path(__file__).resolve().parents[2]
CLAIR = {"fond": "#F4EEE4", "poteau": "#AE4328", "panneau": "#0F5866"}
SOMBRE = {"fond": "#1A1412", "poteau": "#E9845F", "panneau": "#5FC3D3"}
ONGLET = dict(CLAIR, onglet="#35363A")  # coins de la tuile sur un onglet sombre de navigateur
PHASE1 = {"fond": "#F4EEE4", "poteau": "#B9472A", "panneau": "#0F5866"}
CAS = [
    ("public/favicon-16.png", CLAIR, True),
    ("public/favicon-32.png", CLAIR, True),
    ("brand/tests/rendu-favicon-16-onglet-sombre.png", ONGLET, True),
    ("brand/tests/rendu-favicon-32-onglet-sombre.png", ONGLET, True),
    ("brand/tests/rendu-petit-sombre-16.png", SOMBRE, True),
    ("brand/tests/rendu-symbole-principal-32.png", CLAIR, True),
    ("brand/tests/rendu-symbole-principal-16.png", CLAIR, False),
    ("brand/tests/rendu-phase1-16.png", PHASE1, False),
    ("brand/tests/rendu-phase1-32.png", PHASE1, False),
]


def lire_png(chemin):
    data = Path(chemin).read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n", "pas un PNG"
    pos, idat, w = 8, b"", 0
    while pos < len(data):
        n, typ = struct.unpack(">I4s", data[pos:pos + 8])
        corps = data[pos + 8:pos + 8 + n]
        if typ == b"IHDR":
            w, h, prof, coul, _, _, entrel = struct.unpack(">IIBBBBB", corps)
            assert prof == 8 and coul in (2, 6) and entrel == 0, "format PNG non géré"
            bpp = 4 if coul == 6 else 3
        elif typ == b"IDAT":
            idat += corps
        pos += 12 + n
    brut = zlib.decompress(idat)
    ligne, prec, px = w * bpp, bytearray(w * bpp), []
    for y in range(h):
        f = brut[y * (ligne + 1)]
        cur = bytearray(brut[y * (ligne + 1) + 1:(y + 1) * (ligne + 1)])
        for i in range(ligne):
            a = cur[i - bpp] if i >= bpp else 0
            b = prec[i]
            c = prec[i - bpp] if i >= bpp else 0
            if f == 1:
                cur[i] = (cur[i] + a) & 255
            elif f == 2:
                cur[i] = (cur[i] + b) & 255
            elif f == 3:
                cur[i] = (cur[i] + (a + b) // 2) & 255
            elif f == 4:
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                cur[i] = (cur[i] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        px.append([tuple(cur[x * bpp:(x + 1) * bpp]) for x in range(w)])
        prec = cur
    return w, h, px


def rgb(hexa):
    return tuple(int(hexa[i:i + 2], 16) for i in (1, 3, 5))


def analyser(chemin, couleurs):
    w, h, px = lire_png(chemin)
    fond = rgb(couleurs["fond"])
    pures = {k: rgb(v) for k, v in couleurs.items()}
    marge = w // 16  # anneau extérieur ignoré : coins lissés de la tuile, hors du dessin
    classe = []
    for y, ligne in enumerate(px):
        rang = []
        for x, p in enumerate(ligne):
            if min(x, y, w - 1 - x, h - 1 - y) < marge:
                rang.append("fond")
                continue
            if len(p) == 4:  # composition sur le fond de la tuile
                a = p[3] / 255
                p = tuple(round(p[i] * a + fond[i] * (1 - a)) for i in range(3))
            rang.append(min(pures, key=lambda k: sum((p[i] - pures[k][i]) ** 2 for i in range(3))))
        classe.append(rang)
    hauteurs = [sum(1 for y in range(h) if classe[y][x] == "panneau") for x in range(w)]
    pied = max(x for x in range(w) if any(classe[y][x] == "poteau" for y in range(h)))
    fleche = [hauteurs[x] for x in range(pied + 1, w) if hauteurs[x] > 0]
    n_panneau = sum(hauteurs)
    n_poteau = sum(1 for y in range(h) for x in range(w) if classe[y][x] == "poteau")
    besoin = max(3, round(0.15 * w))
    decroit = all(a >= b for a, b in zip(fleche, fleche[1:])) and len(fleche) >= 2 and fleche[-1] * 2 <= fleche[0]
    ok = len(fleche) >= besoin and decroit and n_panneau > n_poteau
    return w, fleche, besoin, decroit, n_panneau, n_poteau, ok


def main():
    erreurs = 0
    print("| Rendu | Taille | Colonnes de flèche après le pied (hauteurs) | Requis | Pointe | Panneau / poteau (px) | Lisible | Attendu |")
    print("|---|---|---|---|---|---|---|---|")
    for chemin, couleurs, attendu in CAS:
        w, fleche, besoin, decroit, npan, npot, ok = analyser(RACINE / chemin, couleurs)
        print(f"| `{chemin}` | {w} px | {len(fleche)} ({', '.join(map(str, fleche)) or 'aucune'}) | {besoin} | "
              f"{'oui' if decroit else 'non'} | {npan} / {npot} | {'oui' if ok else 'non'} | {'oui' if attendu else 'non'} |")
        if ok != attendu:
            erreurs += 1
    if erreurs:
        print(f"{erreurs} rendu(s) ne donnent pas le résultat attendu")
        sys.exit(1)
    print(f"{len(CAS)} rendus analysés : résultats conformes aux attentes")


if __name__ == "__main__":
    main()

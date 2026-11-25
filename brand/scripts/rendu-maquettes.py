"""Exporte chaque état des maquettes en PNG.

Chrome sans interface à la largeur exacte du format, fenêtre volontairement
haute, puis rognage du fond #FF00FF sous l'écran. La liste des états est dans
docs/maquettes/etats.json.

Usage : python3 brand/scripts/rendu-maquettes.py [filtre ...]
Exemple : python3 brand/scripts/rendu-maquettes.py e-05 e-08-liste
Dépendances : google-chrome et Pillow (pip install pillow).
"""

import json
import pathlib
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

from PIL import Image

MAQUETTES = pathlib.Path(__file__).resolve().parents[2] / "docs" / "maquettes"
ETATS = json.loads((MAQUETTES / "etats.json").read_text(encoding="utf-8"))
FILTRES = sys.argv[1:]


def est_magenta(px, largeur, y):
    for x in range(0, largeur, 7):
        r, g, b = px[x, y]
        if not (r > 245 and g < 10 and b > 245):
            return False
    return True


def rendre(etat):
    if FILTRES and not any(f in etat["id"] for f in FILTRES):
        return None
    png = MAQUETTES / "png" / f'{etat["id"]}.png'
    hauteur = 7000 if etat["largeur"] == 360 else 4000
    commande = [
        "google-chrome",
        "--headless=new",
        "--hide-scrollbars",
        "--disable-gpu",
        "--force-device-scale-factor=1",
        f"--screenshot={png}",
        f"--window-size={etat['largeur']},{hauteur}",
        f"file://{MAQUETTES / etat['fichier']}#{etat['id']}",
    ]
    subprocess.run(commande, capture_output=True, timeout=120, check=True)
    image = Image.open(png).convert("RGB")
    largeur, haut = image.size
    px = image.load()
    y = haut - 1
    while y > 0 and est_magenta(px, largeur, y):
        y -= 1
    if y >= haut - 1:
        print("Attention, pas de fond sous l'écran (fenêtre trop petite ?) :", etat["id"])
    image.crop((0, 0, largeur, y + 1)).save(png, optimize=True)
    return f'{etat["id"]} {largeur}x{y + 1}'


with ThreadPoolExecutor(4) as pool:
    for ligne in pool.map(rendre, ETATS):
        if ligne:
            print(ligne)

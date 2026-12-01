"""Rappel quotidien de Pépite TOEIC : une notification ntfy avec le mot du jour.

Lancé chaque soir par .github/workflows/toeic-rappel.yml. Le mot du jour est
choisi avec le même calcul que dans l'appli (web/toeic/app.js, wordOfDay).
"""
import datetime
import json
import os
import urllib.request
import zoneinfo
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
TITRES = [
    "Ta fiche TOEIC du jour t'attend 📒",
    "10 minutes d'anglais et ta série continue 🔥",
    "Petit quiz du soir ? Ta fiche est prête ✍️",
    "Allez, on garde la série ! 🔥",
    "Ta dose de TOEIC du jour 💪",
    "Fiche du jour : c'est l'heure ! ⏰",
    "On révise 10 minutes ? 🎧",
]


def main() -> None:
    sujet = os.environ.get("NTFY_TOPIC")
    if not sujet:
        print("NTFY_TOPIC absent : pas de notification.")
        return
    aujourdhui = datetime.datetime.now(zoneinfo.ZoneInfo("Europe/Paris")).date()
    jour = (aujourdhui - datetime.date(1970, 1, 1)).days
    mots = json.loads((RACINE / "web/toeic/data/vocab.json").read_text("utf-8"))["words"]
    mot = mots[(jour * 37) % len(mots)]
    titre = TITRES[jour % len(TITRES)]
    corps = (
        f"Mot du jour : {mot['en']} = {mot['fr']}\n"
        f"« {mot['ex']} »\n"
        "Ouvre Pépite TOEIC depuis ton écran d'accueil : cours, 5 mots, quiz."
    )
    req = urllib.request.Request(
        f"https://ntfy.sh/{sujet}",
        data=corps.encode("utf-8"),
        method="POST",
        headers={"Title": titre.encode("utf-8"), "Tags": "books", "Priority": "default"},
    )
    urllib.request.urlopen(req, timeout=15)
    print(f"Rappel envoyé ({mot['en']}).")


if __name__ == "__main__":
    main()

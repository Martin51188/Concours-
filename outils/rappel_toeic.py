"""Rappel quotidien de Pépite TOEIC (mode éval « les temps »).

Lancé chaque soir par .github/workflows/toeic-rappel.yml. Jusqu'à l'éval, la
notification donne le compte à rebours, la mission du jour (même programme que
dans l'appli : web/toeic/temps.js, MISSIONS) et une règle à retenir.
Après l'éval, il reste une règle du jour.
"""
import datetime
import os
import urllib.request
import zoneinfo

# Date de l'éval (modifiable avec la variable TOEIC_EVAL_DATE, au format AAAA-MM-JJ).
EVAL = datetime.date.fromisoformat(os.environ.get("TOEIC_EVAL_DATE") or "2026-12-15")
DEBUT = datetime.date(2026, 12, 9)  # premier jour du programme

MISSIONS = [
    "Le point de départ : test de niveau + la recette des temps",
    "Présent simple ou be + -ing",
    "Prétérit et past continuous",
    "Present perfect ou prétérit",
    "« Depuis » et le present perfect continuous",
    "Le past perfect",
    "Contrôle blanc n°1, puis tes erreurs",
    "Le QCM du prof en mode examen",
    "La veille : contrôle blanc n°2 + antisèche",
]
# Programme resserré quand il reste moins de 9 jours (comme COMPACT dans temps.js).
COMPACT = [
    "Le point de départ et le présent",
    "Prétérit et past continuous",
    "Present perfect ou prétérit",
    "« Depuis » et le past perfect",
    "Contrôle blanc et QCM du prof",
    "La veille : on consolide",
]
REVISION = "Révision ciblée : tes temps les plus faibles"

REGLES = [
    "« Depuis » + ça dure encore → present perfect : I have lived here since 2019 (jamais I live here since…).",
    "Une date passée (yesterday, last week, in 2020, ago) → prétérit, jamais le present perfect.",
    "Après did / didn't / does / doesn't → base verbale : I didn't go, she doesn't work.",
    "Verbes d'état (know, like, want, need, believe) → jamais en -ing : I know, pas I'm knowing.",
    "while + action longue (was -ing) ; when + action courte (prétérit) : I was cooking when the phone rang.",
    "by the time / before / already + 2 moments passés → past perfect pour le plus ancien : the train had left.",
    "He / she / it au présent simple → -s : she works, it costs, he has.",
    "since + point de départ (since Monday) ; for + durée (for 3 days).",
    "Combien ? → present perfect simple (I've written 3 emails). Depuis combien de temps ? → continuous (I've been writing all morning).",
    "ago = il y a, toujours avec le prétérit : I met him two years ago.",
]


def programme() -> list[str]:
    span = (EVAL - DEBUT).days
    if span < len(MISSIONS):
        return COMPACT[:4] + [REVISION] * max(0, span - len(COMPACT)) + COMPACT[4:]
    extra = max(0, min(5, span - len(MISSIONS)))
    return MISSIONS[:6] + [REVISION] * extra + MISSIONS[6:]


def message(aujourdhui: datetime.date) -> tuple[str, str]:
    regle = REGLES[aujourdhui.toordinal() % len(REGLES)]
    reste = (EVAL - aujourdhui).days
    if reste < 0:
        return "La règle du jour 💡", f"{regle}\nOuvre Pépite TOEIC pour t'entraîner 10 minutes."
    if reste == 0:
        return "Jour J : tu vas gérer 💪", f"Relis l'antisèche et fais l'échauffement (10 questions).\nÀ retenir : {regle}"
    liste = programme()
    i = min(max(0, (aujourdhui - DEBUT).days), len(liste) - 1)
    titre = f"J-{reste} avant ton éval sur les temps"
    if reste == 1:
        titre = "C'est demain ! Dernière ligne droite 🏁"
    corps = (
        f"Mission du jour : {liste[i]}.\n"
        f"À retenir : {regle}\n"
        "Ouvre Pépite TOEIC depuis ton écran d'accueil."
    )
    return titre, corps


def main() -> None:
    sujet = os.environ.get("NTFY_TOPIC")
    aujourdhui = datetime.datetime.now(zoneinfo.ZoneInfo("Europe/Paris")).date()
    titre, corps = message(aujourdhui)
    if not sujet:
        print("NTFY_TOPIC absent : pas de notification.")
        print(titre, "|", corps)
        return
    req = urllib.request.Request(
        f"https://ntfy.sh/{sujet}",
        data=corps.encode("utf-8"),
        method="POST",
        headers={"Title": titre.encode("utf-8"), "Tags": "hourglass_flowing_sand", "Priority": "default"},
    )
    urllib.request.urlopen(req, timeout=15)
    print(f"Rappel envoyé : {titre}")


if __name__ == "__main__":
    main()

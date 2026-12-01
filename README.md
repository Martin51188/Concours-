# 🎟️ Chasseur de Concours

Agent qui repère **3 fois par jour** les meilleurs jeux concours gratuits sur 5 sites français,
écarte les petits lots et les doublons, et les classe dans un tableau de bord consultable sur téléphone.

👉 **Tableau de bord : https://martin51188.github.io/Concours-/**

La recherche tourne toute seule grâce à GitHub Actions (`.github/workflows/chasse.yml`).
La participation reste manuelle (les règlements annulent les participations faites par un robot) :
le tableau de bord ouvre le concours, tu remplis (préremplissage Safari / bouton ✍), tu valides.

Version PC : voir `LISEZ-MOI.txt` (`Lancer.bat`).

---

# 💎 Pépite TOEIC

Appli iPhone pour réviser l'anglais et le TOEIC 10 minutes par jour, avec un gros focus sur **les temps du présent et du passé**.

👉 **https://martin51188.github.io/Concours-/toeic/**. À ouvrir dans **Safari**, puis
Partager → « Sur l'écran d'accueil ». Elle s'ouvre ensuite en plein écran et marche hors ligne.

**Les temps** (onglet ⏳) :
- frise interactive des 8 temps, 8 fiches complètes (formation, emplois, mots-signaux, pièges,
  erreurs des Français, exemples audio), 14 duels avec quiz, la « recette » des temps, 10 mini-leçons ;
- **le QCM du prof** (40 questions) en entraînement ou en examen noté sur 20, plus un contrôle blanc
  et un test de niveau ;
- exercices : le bon verbe (224 QCM), conjugue (à taper), quel temps ?, trouve l'erreur, traduis,
  remets dans l'ordre, dictée, histoires à trous ;
- jeux : survie, vrai ou faux, paires, mots-signaux, son du -ed, irréguliers à taper ;
- conjugueur (n'importe quel verbe aux 8 temps), antisèche imprimable.

**TOEIC** : fiche du jour, 24 cours de grammaire, 360 QCM Part 5, Parts 6 et 7, écoute (Parts 2, 3, 4),
350 mots en cartes mémoire, faux amis, phrasal verbs, 102 verbes irréguliers, TOEIC blanc.

**Outils** : recherche, favoris, notes perso, glossaire, statistiques (calendrier, courbe des notes,
bilan de la semaine), plan de révision jusqu'à l'éval, minuteur de concentration, thème clair/sombre,
taille du texte, badges. **Rappel quotidien** vers 18 h via ntfy (`.github/workflows/toeic-rappel.yml`).

Les fichiers sont dans `web/toeic/` (`app.js`, `temps.js`, `outils.js`, `lib.js`, `app.css`).
Contenu dans `web/toeic/data/` (JSON). La progression reste sur le téléphone (sauvegarde par code dans Profil).

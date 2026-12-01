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

Appli iPhone pour réviser le TOEIC 10 minutes par jour.

👉 **https://martin51188.github.io/Concours-/toeic/**. À ouvrir dans **Safari**, puis
Partager → « Sur l'écran d'accueil ». Elle s'ouvre ensuite en plein écran et marche hors ligne.

- **Fiche du jour** : mini-cours + 5 mots + quiz de 12 questions, avec série 🔥 et pépites.
- **24 cours de grammaire** (mots grammaticaux en premier) avec pièges, astuces, exemples à écouter
  et lien vers des vidéos YouTube.
- **360 QCM Part 5**, 12 textes Part 6, 16 documents Part 7.
- **Écoute** (Parts 2, 3, 4) lue par les voix anglaises de l'iPhone, plusieurs accents.
- **350 mots** en cartes mémoire à répétition espacée, 50 faux amis, 70 phrasal verbs, 100 verbes irréguliers.
- Carnet d'erreurs, révision intelligente, défi chrono 90 s, mini TOEIC blanc avec score estimé, badges.
- **Rappel quotidien** vers 18 h via ntfy (`.github/workflows/toeic-rappel.yml`).

Les fichiers sont dans `web/toeic/`. Contenu dans `web/toeic/data/` (JSON).
La progression reste sur le téléphone (sauvegarde par code dans Profil).

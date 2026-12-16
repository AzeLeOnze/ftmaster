# FTMaster — journal des versions

## 0.2.14 — 16 décembre 2026

- Cartes souhait (`st.wish = {ids, hidden}`) : 3 au plus, choisies parmi toutes les communes sauf Capitale (Paris) et Souvenir (`G.canWish`). Dans `G.open`, chaque carte de la pochette a `G.WISH_BONUS` (0,0003) de chance d'être une carte souhait si elle appartient au thème de la pochette. Obtenue (pochette, escapade, GuessR…) : retirée de la liste ; animation dorée et bandeau dans `flip`, badge dans les récapitulatifs, toast + notification système (`UI.wishToast`, événement `wish` hors pochette). Profil public : `s.wish` (vide si cachée), affiché sur la fiche d'un ami seulement.
- Marché : prix ×1 / ×5 / ×10 des pochettes régionales dans le titre de la section ; boutons « ×5 » / « ×10 » sans prix.

## 0.2.13 — 15 décembre 2026 (mise à jour discrète)

- Icônes des régions = leur contour réel : `tools/build-regions.py` (france-geojson simplifié → Douglas-Peucker, îles minuscules écartées) écrit `js/regions.js` (`window.FT_REGION_ICONS`, chargé avant `core.js`, fusionné dans la table des icônes) ; albums `r-<id>`. Outre-mer garde le palmier. Crédit ajouté.

## 0.2.12 — 15 décembre 2026 (mise à jour discrète)

- Marché : boutons ×5 / ×10 sous chaque pochette régionale (même chemin que les autres pochettes : `G.buyPacks`, `FX.openMany`).

## 0.2.11 — 6 décembre 2026 (mise à jour discrète)

- Site : boutons de téléchargement sans `target="_blank"` (téléchargement dans le même onglet), bouton « Windows (.zip) » (`FTMaster-windows.zip` joint à chaque release) et lien vers la page de la dernière release.

## 0.2.10 — 6 décembre 2026 (mise à jour discrète)

- Ouverture ×5 / ×10 : plus de pochette à déchirer ni de récapitulatif entre deux pochettes ; les cartes s'enchaînent (`queueNext`), compteur « Pochette k / n · carte j / 5 », « Tout révéler » ouvre le reste d'un coup (`revealAll`), récapitulatif final limité à 15 cartes (nouvelles puis plus rares, `manySummary`).

## 0.2.9 — 6 décembre 2026 (mise à jour discrète)

- GuessR : nom de la commune affiché (« Où est … ? », plus d'indice Nom) ; tirage seulement parmi les communes possédées (métropole et Corse, photos sans indice de réponse en priorité) ; une seule partie libre (gains ×1,3, +25 écus par commune repérée) ; défi du jour tiré dans la collection du joueur (exemplaire en plus si repérée).
- GuessR se débloque avec 200 communes possédées (`FT.Guess.NEED`), plus au niveau 2.
- `quiet: true` dans `FT.PATCHNOTES` : la fenêtre des nouveautés ne s'ouvre pas toute seule.

## 0.2.8 — 6 décembre 2026

- GuessR (`js/guess.js`) : photo Wikipédia de la commune, carte de France interactive (mode `guess` de `FT.MapView`, épingle, grandes villes de repère, zone de repérage), 5 manches de 45 s, score `1000 × e^(−d/150)` réduit par les indices (nom −15 %, habitants −10 %, altitude −10 %, région −25 %, département −25 %). Repérage (8 / 12 / 15 km selon Villes / Bourgs / Villages) : carte gagnée (nouvelle et jusqu'à Rare en partie libre, exemplaire en plus au défi). Défi du jour tiré avec `FT.rng('guessr:' + jour)`, une tentative, pochette dès 2 500 points, texte à partager, classement « GuessR » (`s.guess`, `rk.guess`). `FT.unproj`, `FT.distKm`, `FT.PROJ_KM`.
- Ouverture ×5 / ×10 : file d'attente (`FX.openMany` → `FX.openPack(type, true)` à la suite), plus de récapitulatif géant.
- Exe / Linux : `UI.checkUpdate()` interroge l'API GitHub (dernière release) 3 s après le démarrage ; si elle est plus récente, toast + encadré « Nouvelle version » (accueil, réglages) avec le lien de téléchargement. Aide sur les avertissements (fichier non signé, SmartScreen) sous les boutons du site.
- Grand Tour : seule l'étape `best + 1` se joue (`Duel.startStage`, `Duel.preview`, carte du Tour) ; plus de « Rejouer l'étape » après une victoire.

## 0.2.7 — 4 décembre 2026

- Collection : onglet « Mes cartes » (tri par rareté, habitants, nom, niveau, doublons, département, altitude, superficie ; filtres rareté / doublons / finitions / nouvelles).
- Ma délégation : bouton « Niv. n · coût » sous chaque carte pour la faire rayonner (`G.fuse`).
- Vitrine : retirer (croix) et remplacer (clic sur la carte) depuis le profil ; fenêtre de choix avec les 3 cases.
- Ouvrir ×5/×10 (accueil, pochettes) et acheter ×5/×10 (marché) : `G.buyPacks`, `FX.openMany` (récapitulatif trié par rareté).
- Chrono : 20 s par question de quiz, 10 s par réponse au Plus ou Moins ; le temps écoulé compte comme une erreur.
- Pied de page (`js/legal.js`) : mentions légales, confidentialité, cookies, crédits, contact. Suppression du compte (sauvegarde, profil public, photo, puis compte Firebase).
- Boutons de la fenêtre photo alignés ; nom des pochettes recadré dans le marché.

## 0.2.6 — 3 décembre 2026

- Sauvegarde de la partie dans le compte (Firestore `saves/<uid>`, privé) : reprise automatique sur un autre appareil, choix entre les deux parties si elles ont avancé chacune de leur côté, envoi automatique après chaque progrès.
- Photos des communes : image principale de leur page Wikipédia (récupérée par `tools/fetch-images.py`, fichier `js/images.js` chargé après le démarrage), crédit et lien vers la page de l'image dans la fiche ; repli sur le paysage dessiné.
- Photo de profil : bouton « Recadrer » pour la photo actuelle ; l'image d'origine (720 px au plus) est gardée dans la partie pour recadrer sans perte.
- Pseudo long : tient sur l'écran d'un téléphone.

## 0.2.5 — 3 décembre 2026

- FTMaster pour Linux : `FTMaster-linux.run` (script + archive : installe le jeu dans ~/.local/share/ftmaster, ajoute un raccourci au menu, sert le jeu en local sur http://localhost:47816 et l'ouvre dans une fenêtre d'application Chromium/Chrome/Brave/Edge, sinon dans le navigateur par défaut ; statut Discord relayé par le serveur local ; Python 3 requis). Bouton de téléchargement Windows / Linux dans le jeu.
- Recadrage de la photo de profil avec aperçu (glisser, molette, curseur de zoom).
- Les parties encore nommées « Voyageur » reçoivent un pseudo aléatoire.

## 0.2.4 — 3 décembre 2026

- Pseudo de départ au hasard, d'après le gentilé d'une commune : [Gentilé]00[5 chiffres] (ex. Rennais0061280), et icône de profil au hasard.
- FTMaster.exe : connexion Google par le navigateur habituel (OAuth « application de bureau » avec retour sur 127.0.0.1).
- Plus de profil anonyme : sans compte, rien n’est écrit dans Firebase (classement visible quand même) ; les anciens profils anonymes sont effacés à l’ouverture du jeu ; seuls les profils de comptes (v3) apparaissent au classement. Règles Firestore : lecture publique, écriture réservée aux vrais comptes.
- Déconnexion (Profil › Amis) ; une fois déconnecté, le jeu ne recrée pas de profil anonyme tout seul : « J’ai déjà un compte », « Créer un compte » ou « Continuer sans compte ». Les listes d’amis suivent le compte connecté.

## 0.2.3 — 3 décembre 2026

- Fenêtre de connexion facultative au premier lancement : « Continuer avec Google » (site), « Créer un compte avec un e-mail », « J’ai déjà un compte » ou « Plus tard, jouer sans compte ».

## 0.2.2 — 3 décembre 2026

- Amis et classement sur le site GitHub et dans FTMaster.exe (Firebase : profil anonyme créé automatiquement, protection par Google ou e-mail pour le garder sur plusieurs appareils, recherche par nom, top 100 par catégorie). La version claude.ai garde son propre classement.
- Statut Discord (Rich Presence) dans FTMaster.exe : ce que tu fais en direct (pochettes, duels avec le score, étape du Grand Tour, quiz, Plus ou Moins, collection), le temps de jeu et un bouton « Jouer à FTMaster ». Réglage pour le couper dans Profil › Réglages. Discord doit être ouvert sur le PC ; sans lui, rien ne change.

## 0.2.1 — 2 décembre 2026

- FTMaster pour Windows : `FTMaster.exe` (un seul fichier, Windows 10 et 11, hors ligne), téléchargeable depuis l'accueil et le profil, et sur la page des versions GitHub.

## 0.2.0 — 2 décembre 2026

- Photo de profil (ta propre image, recadrée en carré) ou emblème au choix avec sa couleur.
- Vitrine : 3 communes de ta collection montrées sur ton profil.
- Amis : recherche de voyageurs, demandes envoyées et reçues, acceptation ou refus.
- Classement global en 8 catégories (Prestige, Communes, Niveau, Grand Tour, Duels, Départements, Plus ou Moins, Quiz), pour tout le monde ou entre amis. Amis et classement passent par le stockage partagé de l'artifact claude.ai.
- Escapades : notification au retour du voyageur (dans le jeu, et dans le navigateur si activé), badge sur « Jouer », bandeau sur l'accueil, compteur dans le titre de l'onglet.
- Cartes plus grandes sur ordinateur (ouverture de pochette, duels), tailles calées sur la hauteur de l'écran.
- Effet holographique (Brillante, Tricolore) sans coupure.
- Les 12 premiers niveaux demandent plus d'expérience ; la suite de la courbe est inchangée.

## 0.1.0 — 2 décembre 2026

Première version de **FTMaster** (FrenchTownMaster), jeu de cartes à collectionner sur les communes de France.

- 34 953 cartes : toutes les communes de France métropolitaine et d'outre-mer (DROM et collectivités), d'après les populations légales INSEE (millésime 2026).
- Rareté selon le nombre d'habitants : Commune (moins de 500), Peu commune (500 à 1 999), Rare (2 000 à 9 999), Épique (10 000 à 49 999), Légendaire (50 000 à 199 999), Mythique (200 000 à 999 999), Capitale (Paris). Dans une même rareté, plus la commune est peuplée, plus elle est rare : Rochefourchat est la carte la plus commune, Paris la plus rare.
- Série Mémoire : les six villages de Verdun « morts pour la France » (0 habitant), offerts aux niveaux 5, 10, 15, 20, 25 et 30.
- Cartes illustrées à partir des vraies données (relief, littoral, type d'habitat, fenêtres allumées selon la population), mini-carte de France, trois finitions (Brillante, Dorée, Tricolore), rayonnement jusqu'au niveau 5.
- Pochettes : Découverte gratuite toutes les 10 minutes, thématiques (Montagne, Littoral, Outre-mer, Grandes Villes, régions), Coffret Tricolore, garanties Épique/Légendaire/Mythique, pochettes surprises.
- Collection par région et département avec paliers, 14 collections spéciales, carte de France interactive.
- Modes : Duel (5 manches, 8 épreuves), Grand Tour (21 étapes, Paris à gagner), Quiz des Communes, Plus ou Moins, Escapades, Marché.
- Progression : niveaux 1 à 100, quêtes du jour, récompense quotidienne, succès, dos de carte.

### Données

- Source : « Liste des communes de France » sur data.gouv.fr (millésime 2026) et geo.api.gouv.fr (collectivités d'outre-mer, superficies, centres).
- Corrections : la commune 93066 (Saint-Denis, fusionnée avec Pierrefitte-sur-Seine en 2025) est nommée par erreur « Pierrefitte-sur-Seine » dans la source ; ~1 170 communes n'ont pas d'altitude minimale et maximale dans la source, leur altitude moyenne est affichée à la place (« ≈ »).
- Reconstruire : `node tools/build-data.js`.

/* FTMaster — démarrage. */
(function (FT) {
  'use strict';
  const $ = FT.$, G = FT.G, UI = FT.UI;

  FT.PATCHNOTES = [
    { v: '0.2.3', date: '2026-12-03', items: [
      'Au premier lancement, une fenêtre propose de te connecter (Google sur le site, e-mail partout) pour garder ton profil, tes amis et ton classement sur tous tes appareils. Ce n’est pas obligatoire : « Plus tard, jouer sans compte ».'
    ] },
    { v: '0.2.2', date: '2026-12-02', items: [
      'Amis et classement partout : sur le site et dans FTMaster.exe aussi, plus seulement sur claude.ai. Ton profil est créé tout seul ; protège-le avec Google ou un e-mail pour le retrouver sur tous tes appareils.',
      'Recherche d’amis par le début du nom, classement des 100 meilleurs dans chaque catégorie.',
      'FTMaster pour Windows affiche ton activité dans ton statut Discord : pochette en cours, duel et score, étape du Grand Tour, quiz… avec le temps de jeu et un bouton « Jouer à FTMaster ». Désactivable dans Profil › Réglages.'
    ] },
    { v: '0.2.1', date: '2026-12-02', items: [
      'FTMaster existe aussi pour Windows : un seul fichier FTMaster.exe, à télécharger depuis l’accueil ou le profil. Il ouvre le jeu dans sa propre fenêtre et marche hors ligne.'
    ] },
    { v: '0.2.0', date: '2026-12-02', items: [
      'Photo de profil : envoie ta propre photo ou choisis un emblème et sa couleur.',
      'Ta vitrine : 3 communes de ta collection à montrer sur ton profil.',
      'Amis : cherche un voyageur, envoie une demande, accepte ou refuse celles que tu reçois.',
      'Classement global en 8 catégories (Prestige, Communes, Niveau, Grand Tour, Duels, Départements, Plus ou Moins, Quiz), pour tout le monde ou entre amis. Le Prestige compte chaque commune selon sa rareté.',
      'Escapades : une notification quand un voyageur revient (dans le jeu, et dans le navigateur si tu l’actives dans les réglages), un badge sur « Jouer » et un bandeau sur l’accueil.',
      'Cartes plus grandes sur ordinateur, à l’ouverture des pochettes comme en duel.',
      'L’effet holographique des cartes Brillantes et Tricolores glisse sans coupure.',
      'Les premiers niveaux demandent plus d’expérience ; la suite de la progression ne change pas.'
    ] },
    { v: '0.1.0', date: '2026-12-02', items: [
      'Première version de FTMaster (FrenchTownMaster) : chaque commune de France est une carte à collectionner, ' + FT.fmt(FT.N) + ' cartes en tout, outre-mer compris.',
      'La rareté vient du nombre d’habitants (populations légales INSEE 2026) : Commune, Peu commune, Rare, Épique, Légendaire, Mythique et Capitale. Rochefourchat est la plus commune, Paris la plus rare.',
      'Chaque carte montre les vraies données de la commune (habitants, altitude, superficie, densité, gentilé) et un paysage magique dessiné à partir d’elles, avec sa position sur une mini-carte de France.',
      'Pochette Découverte gratuite toutes les 10 minutes (réserve de 10), pochettes Montagne, Littoral, Outre-mer, Grandes Villes et régionales, Coffret Tricolore, garanties Épique, Légendaire et Mythique.',
      'Trois finitions : Brillante, Dorée et Tricolore. Les communes rayonnent jusqu’au niveau 5 avec des écus (un doublon divise le prix par quatre).',
      'Collection par région et par département, avec des paliers récompensés (10 cartes, 10 %, 25 %, 50 %, 75 %, complet), 14 collections spéciales et une carte de France où tes communes s’allument.',
      'Duels en 5 manches sur les vraies données (population, tranquillité, superficie, altitude, densité, nord, sud, longueur du nom) et le Grand Tour : 21 étapes jusqu’aux Champs-Élysées, où l’on gagne Paris.',
      'Le Quiz des Communes (10 questions : départements, gentilés, carte, préfectures…) et le Plus ou Moins sur la population.',
      'Escapades dans les régions, Marché (Étal, pochettes, vente des doublons), quêtes du jour, récompense quotidienne, succès, niveaux 1 à 100 et dos de carte.',
      'Mémoire de Verdun : les six villages morts pour la France, offerts aux niveaux 5 à 30.'
    ] }
  ];

  function boot() {
    G.load();
    document.body.classList.toggle('calm', !!G.settings().calm);
    document.documentElement.style.setProperty('--mm', 'url(' + FT.Art.miniMapURL() + ')');
    FT.FX.init();
    $('#brand').innerHTML = FT.logo(34) + '<span class="wm">FT<b>Master</b></span>';
    $('#brand').onclick = function () { UI.go('home'); };
    $('#chipLv').onclick = function () { UI.go('profile'); };
    $('#chipEcu').onclick = function () { if (G.unlocked('market')) UI.go('market'); else UI.lockedToast('market'); };
    $('#chipPk').onclick = function () { UI.go('home'); };
    document.addEventListener('pointerdown', function once() { FT.Snd.unlock(); document.removeEventListener('pointerdown', once); }, { once: true });
    const h = location.hash.slice(1);
    UI.go(['home', 'col', 'play', 'tour', 'deck', 'exp', 'market', 'profile'].indexOf(h) >= 0 ? h : 'home');
    if (G.isNewPlayer() && !G.seenVersion()) setTimeout(UI.firstRun, 50);   // après le démarrage des amis (Social.init)
    else if (G.seenVersion() && G.seenVersion() !== FT.VERSION) setTimeout(UI.notes, 400);
    G.setSeenVersion(FT.VERSION);
    G.checkAch();
    setInterval(UI.tick, 1000);
    if (FT.Social) FT.Social.init();   // amis et classement (seulement sur claude.ai)
    window.__FT = FT;   // accès pour les tests dans la console
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.FT);

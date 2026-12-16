/* FTMaster — démarrage. */
(function (FT) {
  'use strict';
  const $ = FT.$, G = FT.G, UI = FT.UI;

  FT.PATCHNOTES = [
    { v: '0.2.14', date: '2026-12-16', items: [
      'Nouveau : les cartes souhait ! Dans ton profil, choisis jusqu’à 3 communes que tu rêves d’avoir. Chacune a 0,03 % de chance en plus de tomber à chaque carte d’une pochette qui peut la contenir.',
      'Quand une carte souhait sort, elle a droit à une animation dorée et une notification, puis quitte ta liste.',
      'Tes amis voient tes cartes souhait sur ta fiche (tu peux les cacher dans ton profil).',
      'Marché : les prix des pochettes régionales (×1, ×5, ×10) sont affichés en haut de la section.'
    ] },
    { v: '0.2.13', date: '2026-12-15', quiet: true, items: [
      'Les régions ont maintenant leur vraie forme (contour) en guise d’icône : collection, Marché, escapades.'
    ] },
    { v: '0.2.12', date: '2026-12-15', quiet: true, items: [
      'Marché : les pochettes régionales s’achètent aussi par 5 et par 10.'
    ] },
    { v: '0.2.11', date: '2026-12-06', quiet: true, items: [
      'Téléchargement de la version Windows depuis le site : il se fait dans le même onglet, avec en plus une version .zip (moins souvent bloquée par les navigateurs) et un lien vers la page de téléchargement GitHub.'
    ] },
    { v: '0.2.10', date: '2026-12-06', quiet: true, items: [
      'Ouvrir ×5 ou ×10 : plus d’animation de pochette, les cartes se retournent directement l’une après l’autre, d’une pochette à la suivante. À la fin, un récapitulatif avec tes nouvelles cartes et les plus rares (« Tout révéler » pour sauter jusqu’au bout).'
    ] },
    { v: '0.2.9', date: '2026-12-06', quiet: true, items: [
      'GuessR : le nom de la commune est affiché, et seules les communes de ta collection sont à placer. Une partie libre unique remplace les trois niveaux ; repérer une commune rapporte des écus (un exemplaire de plus au défi du jour).',
      'GuessR se débloque maintenant avec 200 communes dans ta collection.'
    ] },
    { v: '0.2.8', date: '2026-12-06', items: [
      'Nouveau jeu : GuessR ! Une photo, la carte de France : place ton épingle sur la commune. 5 manches de 45 secondes, jusqu’à 1 000 points par manche, des indices à acheter (nom, habitants, altitude, région, département). Repère une commune à quelques kilomètres près et sa carte est à toi.',
      'Défi du jour GuessR : les 5 mêmes communes pour tout le monde, une seule tentative, une pochette dès 2 500 points, un résultat à partager et un nouveau classement.',
      'Ouvrir ×5 ou ×10 : les pochettes s’ouvrent maintenant l’une après l’autre, 5 cartes à la fois (« Tout révéler » pour aller plus vite, « Arrêter là » pour garder le reste).',
      'Grand Tour : seule l’étape en cours se joue. Une étape gagnée ne se rejoue plus, et le Tour terminé ne rapporte plus rien.',
      'FTMaster.exe et la version Linux préviennent maintenant quand une nouvelle version sort, avec un bouton pour la télécharger (ta partie est gardée). Sur le site, l’encadré de téléchargement explique quoi faire si le navigateur ou Windows avertit.'
    ] },
    { v: '0.2.7', date: '2026-12-04', items: [
      'Collection : nouvel onglet « Mes cartes » pour trier tes communes (rareté, habitants, nom, niveau, doublons, département, altitude, superficie) et filtrer (rareté, doublons, finitions, nouvelles).',
      'Ma délégation : un bouton sous chaque carte pour la faire rayonner (monter son niveau) sans quitter l’écran.',
      'Vitrine : une croix pour retirer une carte, un clic sur une carte pour la remplacer ; la fenêtre de choix montre tes 3 cases en haut.',
      'Ouvre ou achète 5 ou 10 pochettes d’un coup, avec un seul récapitulatif trié par rareté.',
      'Quiz : 20 secondes par question ; Plus ou Moins : 10 secondes par réponse. Fini de chercher sur Internet !',
      'Pied de page avec mentions légales, politique de confidentialité, cookies, crédits et contact. Tu peux supprimer ton compte et tes données en ligne (Profil › Amis).',
      'Fenêtre de la photo de profil : boutons bien alignés. Marché : le nom des pochettes ne déborde plus.'
    ] },
    { v: '0.2.6', date: '2026-12-03', items: [
      'Ta partie est enregistrée dans ton compte : connecte-toi sur un autre appareil (site, Windows, Linux, téléphone) et tu retrouves ta collection, ton niveau, ton pseudo et ta photo. Si deux parties ont avancé chacune de leur côté, le jeu te demande laquelle garder.',
      'Les cartes montrent maintenant la photo principale de la page Wikipédia de chaque commune (le paysage dessiné reste là quand il n’y a pas de photo ou hors ligne). Le nom de l’image et le lien vers son auteur et sa licence sont dans la fiche de la commune.',
      'Photo de profil : bouton « Recadrer » pour ajuster ta photo actuelle à tout moment (glisser, zoom, aperçu de l’avatar). L’image d’origine est gardée pour recadrer sans perte.',
      'Sur téléphone, les longs pseudos ne dépassent plus de l’écran.'
    ] },
    { v: '0.2.5', date: '2026-12-03', items: [
      'FTMaster pour Linux : un seul fichier FTMaster-linux.run, à télécharger depuis l’accueil ou le profil. Il ouvre le jeu dans sa propre fenêtre, s’ajoute au menu des applications et affiche aussi ton statut Discord.',
      'Photo de profil : tu la recadres toi-même (glisser pour déplacer, zoom), avec un aperçu de ton avatar.',
      'Les parties qui s’appelaient encore « Voyageur » reçoivent elles aussi un pseudo tiré d’un gentilé.'
    ] },
    { v: '0.2.4', date: '2026-12-03', items: [
      'Chaque nouveau voyageur reçoit un pseudo tiré d’un gentilé au hasard (par exemple Rennais0061280) et une icône de profil au hasard. Tu peux toujours les changer dans ton profil.',
      'FTMaster.exe : « Continuer avec Google » marche aussi dans l’exe. La connexion se fait dans ton navigateur habituel, puis tu reviens dans le jeu.',
      'Sans compte, rien n’est enregistré en ligne : tu joues et tu regardes le classement, et tu y apparais (avec tes amis) dès que tu crées un compte Google ou e-mail. Les anciens profils anonymes s’effacent tout seuls.',
      'Profil › Amis : bouton « Se déconnecter ». Quand tu te connectes à un compte, tes amis et tes demandes sont ceux de ce compte.'
    ] },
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
    else if (G.seenVersion() && G.seenVersion() !== FT.VERSION && !(FT.PATCHNOTES[0] && FT.PATCHNOTES[0].quiet)) setTimeout(UI.notes, 400);   // mise à jour discrète : pas de fenêtre
    G.setSeenVersion(FT.VERSION);
    G.checkAch();
    setInterval(UI.tick, 1000);
    if (FT.Social) FT.Social.init();
    setTimeout(UI.checkUpdate, 3000);   // exe / Linux : une nouvelle version est-elle sortie ?
    // photos des communes (Wikipédia) : chargées après le démarrage, pas sur claude.ai (images extérieures bloquées)
    if (!window.claude) {
      const s = document.createElement('script');
      s.src = 'js/images.js?v=' + FT.VERSION;
      s.onload = function () {
        if (!window.FTIMG) return;
        FT.Art.setImages(window.FTIMG); window.FTIMG = null;
        if ($('#ov').hidden && !UI.isModal()) UI.refresh();
      };
      document.head.appendChild(s);
    }
    // application Linux : le serveur local s'arrête quand le jeu ne donne plus signe de vie
    if (window.FT_APP) setInterval(function () { fetch('/ping', { cache: 'no-store' }).catch(function () {}); }, 30000);   // amis et classement (seulement sur claude.ai)
    window.__FT = FT;   // accès pour les tests dans la console
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.FT);

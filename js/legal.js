/* FTMaster — pied de page et pages légales : mentions légales, confidentialité, cookies, crédits et contact. */
(function (FT) {
  'use strict';
  const $ = FT.$, esc = FT.esc;
  const CONTACT = 'https://github.com/AzeLeOnze/ftmaster/issues';
  const MAJ = '4 décembre 2026';

  const a = function (href, txt) { return '<a href="' + href + '" target="_blank" rel="noopener">' + txt + '</a>'; };
  const PAGES = {
    mentions: {
      title: 'Mentions légales',
      html: function () {
        return '<h3>Éditeur</h3><p>FTMaster est un jeu gratuit et non commercial créé par <b>Aze Le Onze</b>, particulier. Conformément à l’article 6-III-2 de la loi n° 2004-575 du 21 juin 2004 (LCEN), l’éditeur non professionnel peut garder l’anonymat ; ses coordonnées sont connues de l’hébergeur.</p>'
          + '<p>Contact : ' + a(CONTACT, 'page de contact du projet sur GitHub') + '.</p>'
          + '<h3>Hébergement</h3><p>Site : <b>GitHub, Inc.</b> (GitHub Pages), 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.<br>Comptes, profils et sauvegardes : <b>Google Firebase</b>, Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irlande.</p>'
          + '<h3>Propriété intellectuelle</h3><p>© 2026 Aze Le Onze — FTMaster (code, graphismes, textes). Le jeu a été réalisé avec l’aide de Claude (Anthropic).</p>'
          + '<p>Données des communes : INSEE et data.gouv.fr (« Liste des communes de France », Licence Ouverte 2.0) et geo.api.gouv.fr. Photos des communes : images principales des pages Wikipédia, hébergées par Wikimedia Commons ou Wikipédia sous licences libres ; l’auteur et la licence de chaque photo sont sur sa page, accessible depuis la fiche de la commune. Polices Unbounded et Outfit : SIL Open Font License.</p>'
          + '<p>FTMaster n’est affilié ni à l’INSEE, ni à la Wikimedia Foundation, ni à WikiMasters.</p>';
      }
    },
    privacy: {
      title: 'Politique de confidentialité',
      html: function () {
        return '<p class="muted sm">Mise à jour le ' + MAJ + '.</p>'
          + '<h3>Sans compte</h3><p>Ta partie reste sur ton appareil (stockage local du navigateur ou de l’application). Rien de toi n’est enregistré sur nos serveurs. Pour afficher le jeu, ton appareil contacte des services tiers qui voient ton adresse IP, comme pour tout site : polices (Google Fonts), photos (Wikimedia), bibliothèque Firebase et lecture du classement (Google).</p>'
          + '<h3>Avec un compte (Google ou e-mail)</h3><p>Données enregistrées dans Google Firebase :</p><ul>'
          + '<li><b>ton identifiant de connexion</b> : ton adresse e-mail (et, avec Google, l’identifiant de ton compte Google) ;</li>'
          + '<li><b>ton profil public</b>, visible des autres joueurs : pseudo, avatar ou photo, vitrine, niveau, statistiques de jeu, liste d’amis ;</li>'
          + '<li><b>ta sauvegarde</b>, privée : ta partie, pour la retrouver sur tes autres appareils.</li></ul>'
          + '<p>Nous n’utilisons pas ton e-mail pour t’écrire, nous ne le montrons à personne et nous ne vendons aucune donnée. Pas de publicité, pas de mesure d’audience.</p>'
          + '<h3>Pourquoi et combien de temps</h3><p>Ces données servent uniquement à faire fonctionner ton compte, le classement, les amis et la synchronisation (exécution du service que tu demandes en créant un compte). Elles sont gardées tant que ton compte existe et effacées quand tu le supprimes.</p>'
          + '<h3>Destinataires</h3><p>Google (Firebase) héberge ces données en tant que sous-traitant ; des transferts hors de l’Union européenne peuvent avoir lieu, encadrés par les clauses contractuelles types de la Commission européenne. Les autres joueurs voient seulement ton profil public.</p>'
          + '<h3>Tes droits</h3><p>Tu peux accéder à tes données, les corriger, les récupérer (code de sauvegarde dans Profil › Sauvegarde) et les effacer à tout moment : <b>Profil › Amis › Supprimer mon compte</b> efface ton compte, ton profil public, ta photo et ta sauvegarde en ligne. Pour toute question : ' + a(CONTACT, 'contact') + '. Tu peux aussi saisir la ' + a('https://www.cnil.fr/fr/plaintes', 'CNIL') + '.</p>'
          + '<h3>Application Windows et Linux</h3><p>Le statut Discord passe par l’application Discord installée sur ton ordinateur, seulement si elle est ouverte ; il se coupe dans Profil › Réglages. Aucune donnée n’est envoyée à nos serveurs pour cela.</p>';
      }
    },
    cookies: {
      title: 'Cookies et stockage',
      html: function () {
        return '<p>FTMaster n’utilise <b>aucun cookie publicitaire ni de mesure d’audience</b>, et aucun traceur.</p>'
          + '<p>Le jeu enregistre seulement ce qui est strictement nécessaire à son fonctionnement, dans le stockage de ton navigateur ou de l’application :</p><ul>'
          + '<li><b>ta partie et tes réglages</b> (stockage local) ;</li>'
          + '<li><b>ta session de connexion</b>, si tu as un compte (Firebase, stockage IndexedDB) ;</li>'
          + '<li><b>une copie du jeu pour jouer hors ligne</b> (cache de l’application).</li></ul>'
          + '<p>Ces éléments sont indispensables au service et ne demandent pas de consentement (lignes directrices de la CNIL). Tu peux les effacer en vidant les données du site dans ton navigateur ; pense à copier ton code de sauvegarde avant si tu n’as pas de compte.</p>';
      }
    },
    credits: {
      title: 'Crédits',
      html: function () {
        return '<p><b>FTMaster</b> (FrenchTownMaster) — © 2026 Aze Le Onze. Version ' + esc(FT.VERSION) + '.</p><ul>'
          + '<li>Populations légales et données des communes : ' + a('https://www.data.gouv.fr/fr/datasets/communes-et-villes-de-france-en-csv-excel-json-parquet-et-feather/', 'data.gouv.fr') + ' (INSEE, Licence Ouverte 2.0) et ' + a('https://geo.api.gouv.fr/', 'geo.api.gouv.fr') + '.</li>'
          + '<li>Photos : ' + a('https://commons.wikimedia.org/', 'Wikimedia Commons') + ' et Wikipédia, licences libres ; crédit de chaque photo dans la fiche de sa commune.</li>'
          + '<li>Contours des régions : ' + a('https://github.com/gregoiredavid/france-geojson', 'france-geojson') + ' (d’après l’IGN et Etalab, Licence Ouverte).</li>'
          + '<li>Polices : Unbounded et Outfit (Google Fonts, SIL Open Font License).</li>'
          + '<li>Inspiré de WikiMasters. Réalisé avec l’aide de Claude (Anthropic).</li></ul>';
      }
    }
  };

  FT.legal = function (key) {
    const P = PAGES[key];
    if (!P) { window.open(CONTACT, '_blank', 'noopener'); return; }
    FT.UI.modal('<h2>' + P.title + '</h2><div class="legal">' + P.html() + '</div><div class="mBtns"><button class="btn primary" data-close>Fermer</button></div>', { cls: 'wide' });
  };

  // pied de page discret, sous chaque écran
  function footer() {
    const f = $('#foot');
    if (!f) return;
    f.innerHTML = '<span>© 2026 Aze Le Onze · FTMaster ' + esc(FT.VERSION) + '</span>'
      + '<button data-legal="mentions">Mentions légales</button><button data-legal="privacy">Confidentialité</button><button data-legal="cookies">Cookies</button><button data-legal="credits">Crédits</button>'
      + '<a href="' + CONTACT + '" target="_blank" rel="noopener">Contact</a>';
  }
  document.addEventListener('click', function (e) {
    const b = e.target.closest && e.target.closest('[data-legal]');
    if (b) { e.preventDefault(); FT.legal(b.dataset.legal); }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', footer); else footer();
})(window.FT);

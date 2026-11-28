# Rapport d’usage de l’assistant IA — Sonora

> Journal poursuivi pour les TP4, TP5 et TP6. Les prompts et résultats sont ajoutés au fil des missions; une preuve n’est indiquée comme capture que si le fichier correspondant existe réellement dans `docs/evidence/`.

> **État de restitution : en cours.** Les preuves TP4 des missions 1 et 2 sont consignées plus bas. Les captures Network TP1–TP3 et une capture directe du panneau Network TP4 restent à ajouter. L’historique exact des prompts utilisés avant la mise en place de ce journal pour TP1–TP3 n’a pas été conservé; il n’est pas reconstitué de mémoire. Les sections TP5–TP6 attendent leurs consignes.

## Cadre

- Assistant : Codex (OpenAI).
- Objectif : reprendre le dépôt fourni et réaliser la version Angular + API audio demandée pour les TP1 à TP3.
- Choix effectué : application standalone Angular, API REST Express, persistance Mongoose/MongoDB Atlas, stockage audio sur disque côté API.
- Sécurité : l’URI Atlas et le secret JWT restent dans `backend/.env`, ignoré par Git. Le token n’est conservé que côté navigateur et ajouté aux requêtes par l’intercepteur.

Le modèle du cours demande, pour chaque mission, l’objectif, le prompt principal, le plan de l’agent, les vérifications du binôme, les erreurs/propositions rejetées, les fichiers modifiés, les preuves et ce que chaque membre sait expliquer. Les deux missions TP4 ci-dessous suivent ces rubriques; les vérifications qui doivent encore être répétées ou expliquées par le binôme sont explicitement marquées « à compléter ».

## Travail produit

- TP1 : formulaires réactifs de connexion et d’inscription, validations, service d’authentification, signal `currentUser`, stockage local du JWT, guard, intercepteur, déconnexion et chargement/modification du profil.
- TP2 : bibliothèque paginée côté serveur, validation frontend/backend de l’upload, formulaire multipart `audio` + `title`, progression d’envoi, cartes, lecture via `Blob` et `ObjectURL`, erreurs et état vide/chargement.
- TP3 : suppression confirmée, résultat signalé avec SnackBar, rafraîchissement de la page, gestion des pistes absentes, tests unitaires ciblés des appels login/pagination/intercepteur.
- API : tests de contrat sans base et test d’intégration avec MongoDB mémoire pour l’inscription, le profil, l’upload, la pagination, l’isolation du propriétaire et la suppression.
- Contrat : [API_CONTRACT.md](API_CONTRACT.md). Configuration Atlas : [ATLAS_SETUP.md](ATLAS_SETUP.md).

## Choix et limites

- Angular utilise des composants standalone, des formulaires réactifs et des services séparés de l’interface.
- La pagination demande chaque page à l’API. Les fichiers ne sont téléchargés qu’au clic d’écoute.
- Le mode démo local prépare un compte et un court accord audio synthétique pour faciliter la présentation sans contenu tiers.
- L’API protège les pistes par JWT et vérifie le propriétaire avant lecture ou suppression. Elle stocke les fichiers sous des noms aléatoires et diffuse la lecture depuis un flux disque.
- `localStorage` conserve le token entre deux visites; le signal Angular conserve le profil réactif pendant l’exécution de l’application. Le signal est rechargé depuis `/api/users/me` à la reprise d’une session.
- Le mode démo local utilise une base MongoDB éphémère ; le mode Atlas persistant se configure dans `backend/.env`. Aucun secret n’a été inventé ou inclus dans le dépôt.

## Vérifications et preuves

Vérifications exécutées le 28 novembre 2026 :

- `cd frontend && npm run build` : réussi ;
- `cd frontend && npm test -- --watch=false` : 4 tests réussis (connexion, paramètres de pagination, intercepteur JWT et absence du token sur une URL externe) ;
- `cd backend && npm test` : 6 tests réussis, dont le parcours d’intégration avec MongoDB mémoire ;
- `cd backend && npm run smoke:local` : réussi avec la base mémoire ; connexion Syrine, refus de l’ancien compte demo, piste WAV, pagination, écoute, suppression, profil et health vérifiés ;
- accueil Angular et proxy API : HTTP 200.

Le test d’API utilise une piste audio temporaire, supprimée à la fin. Les commandes sont dans le README.

### Résultats attendus et observés des tests

| Vérification | Résultat attendu | Résultat observé |
|---|---|---|
| Tests Angular (`npm test -- --watch=false`) | Les tests HTTP vérifient les routes, paramètres et headers simulés sans backend | 4 réussis, 0 échec : connexion, pagination, ajout du JWT à l’API et absence du JWT sur une URL externe |
| Tests API (`npm test`) | Contrats publics/protégés valides et parcours complet isolé avec MongoDB mémoire | 6 réussis, 0 échec : santé, refus sans/avec JWT invalide, validation d’inscription, 404 JSON, puis inscription, profil, upload, pagination, accès propriétaire, lecture et suppression |
| Build Angular (`npm run build`) | Compilation sans erreur | Réussi |
| Smoke local (`npm run smoke:local`) | Parcours utilisateur de démonstration complet via l’API locale | Réussi : connexion Syrine, piste audio, profil, upload, pagination, lecture, suppression et santé |

## Réponses pour la restitution (TP1–TP3)

### TP1 — Authentification et profil

- Connexion : `frontend/src/app/pages/login.page.ts` valide le formulaire et appelle `AuthService.login`; le service envoie `POST /api/auth/login`. `backend/src/routes/auth.js` vérifie le hash du mot de passe et renvoie un JWT ainsi que le profil public.
- Protection : `auth.guard.ts` bloque les pages privées sans token. `auth.interceptor.ts` ajoute `Authorization: Bearer …` aux requêtes `/api` uniquement. Si une requête protégée répond `401`, l’intercepteur efface la session et renvoie vers `/login`.
- Profil : `profile.page.ts` appelle les méthodes de `AuthService`; celui-ci effectue `GET /api/users/me` et `PUT /api/users/me`; `backend/src/routes/users.js` vérifie le JWT avant lecture ou modification.
- `localStorage` garde le token après rechargement de la page. Le Signal `currentUser` garde le profil réactif pendant l’exécution Angular; le profil est rechargé depuis l’API à la reprise.
- Assistant utilisé : Codex (OpenAI); le contexte de cette session indique le modèle GPT-6. Aucun compteur fiable de tokens consommés n’est exposé dans les traces conservées pour ce travail; le rapport n’invente donc pas de total.

### TP2 — Pagination, envoi et écoute audio

- Pagination : `TrackService.list(page, limit)` transmet les paramètres au serveur. L’API filtre par propriétaire, trie les pistes et renvoie les métadonnées `page`, `limit`, `total` et `pages`; Angular redemande les données à chaque changement de page.
- Upload : le formulaire envoie un `FormData` contenant exactement `audio` et `title`. Le frontend refuse les formats hors liste et les fichiers de plus de 25 Mo avant l’envoi. Multer vérifie de nouveau le champ, le type déclaré et la taille côté API; la validation frontend améliore le retour immédiat mais ne remplace pas cette vérification serveur.
- Progression : `HttpEventType.UploadProgress` fournit les octets envoyés; le composant calcule le pourcentage et bloque une seconde soumission pendant l’envoi.
- Écoute : le clic passe par `TrackService.audio`; l’intercepteur ajoute le JWT; Angular reçoit un `Blob`, crée une URL avec `URL.createObjectURL`, puis l’affecte à `<audio>`. L’ancienne URL est révoquée au changement de piste et à la destruction du composant.
- Avec `responseType: 'blob'`, Angular remet le fichier au composant après réception complète; le lecteur peut ensuite lire le Blob. La liste paginée ne charge que les métadonnées, pas les fichiers audio. Cent pistes affichées ne chargent donc pas cent fichiers audio en mémoire.
- Un `<audio src="URL HTTP">` peut demander directement des métadonnées puis des données selon son attribut `preload` et l’action de lecture; le navigateur n’a pas besoin de télécharger intégralement les cent pistes à l’ouverture de la liste. En revanche, cette approche ne joint pas le JWT du service Angular. Ici, l’API lit le fichier disque avec `createReadStream` et envoie la réponse progressivement; elle n’implémente pas les requêtes HTTP `Range`.
- L’URL objet relie le Blob à l’élément média sans copier le contenu dans une URL HTTP publique. `URL.revokeObjectURL` libère la ressource quand elle n’est plus utilisée.

### TP3 — Suppression, progression et tests

- Suppression : le composant demande confirmation et passe par `TrackService.delete`; l’API cherche une piste correspondant à la fois à l’identifiant et au propriétaire issu du JWT. Un autre compte reçoit `404`, même s’il modifie la requête lui-même; le guard et l’interface seuls ne constituent pas une protection serveur.
- Upload asynchrone : une réponse finale seule ne donne pas l’avancement; les événements `UploadProgress` décrivent les octets transmis avant la réponse finale. Le composant traite séparément progression, réussite et erreur.
- Tests unitaires Angular : `HttpTestingController` simule les réponses HTTP pour vérifier route, méthode, corps, pagination et header, sans API ni MongoDB.
- Test d’intégration API : Express et Mongoose sont exécutés avec une instance MongoDB mémoire; il vérifie inscription, profil, upload, pagination, isolation du propriétaire, lecture et suppression.
- Un test unitaire vérifie une unité isolée avec des dépendances simulées; un test d’intégration vérifie plusieurs éléments assemblés ensemble.

### TP4 — Mini-projet : recherche dans la bibliothèque personnelle

- Périmètre choisi : ajouter une recherche par titre ou nom original du fichier à Sonora, en conservant les comptes et les pistes privées par propriétaire. Ce choix prolonge le projet audio Angular/Express retenu pour les TP précédents.
- Interface : champ de recherche avec délai court pour éviter une requête à chaque frappe, bouton d’effacement, état vide propre aux recherches sans résultat et pagination conservée dans les résultats.
- API : `GET /api/tracks?q=...` applique le filtre du propriétaire connecté et recherche sans distinction de casse dans le titre et le nom original. Le terme est échappé pour être traité comme du texte et sa longueur est limitée.
- Découpage des tâches : contrat API et validation; recherche MongoDB filtrée par propriétaire; intégration dans Angular; tests du résultat correspondant, de l’absence de résultat et d’un caractère spécial. Les changements correspondants sont documentés dans `API_CONTRACT.md` et `README.md`.
- Frontière du périmètre : le TP4 laisse le sujet libre. Cette version n’ajoute pas de partage entre amis ni de publication publique; les fichiers restent privés et ces fonctions ne sont pas présentées comme réalisées.
- Vérifications exécutées : 6 tests API passent, dont les recherches avec résultat, sans résultat et caractère spécial; 4 tests Angular passent; `npm run build` réussit. `npm run smoke:local` valide aussi le parcours API complet. La recherche peut se montrer au professeur après connexion et ajout d’une piste.
- Fichiers de la fonctionnalité TP4 implémentée avant la tenue du journal prompt par prompt : `backend/src/routes/tracks.js`, `backend/test/full-flow.integration.test.js`, `frontend/src/app/core/track.service.ts`, `frontend/src/app/pages/library.page.ts`, `frontend/src/styles.css`, `API_CONTRACT.md` et `README.md`.

#### Journal des prompts TP4

##### Mission 1 — Cadrage et audit du mini-projet

**Prompt proposé et utilisé**

> À partir des consignes des TD1 à TD4 et du dépôt Sonora existant, fais un audit sans modifier le code. Distingue les exigences obligatoires des pistes facultatives du TD4, relève ce qui existe déjà dans Angular et l’API, puis propose un périmètre de mini-projet cohérent avec l’application audio. Donne des critères d’acceptation vérifiables et une liste de missions dans l’ordre. Ne prétends pas qu’une fonctionnalité ou une capture existe sans l’avoir vérifiée.

**Résultat de la mission**

- Le TD4 autorise un mini-projet libre et cite notamment gestion des utilisateurs, transfert de fichiers, confidentialité, recherche, partage entre amis et orientation musicale. Le périmètre Sonora retenu est une bibliothèque audio personnelle, avec recherche privée par titre ou nom de fichier; le partage entre amis et la publication publique restent hors périmètre.
- L’audit du dépôt confirme que l’application possède déjà authentification/profil, upload et lecture audio, pagination, suppression sécurisée, tests et recherche. La recherche TP4 a été codée avant la mise en place de ce journal; cette mission formalise son périmètre et ses critères, elle ne constitue pas une nouvelle implémentation.
- Critères vérifiables : la recherche trouve un titre ou nom de fichier sans distinguer la casse; un terme sans correspondance produit un état vide; les caractères spéciaux sont littéraux; les résultats restent filtrés par le compte connecté; pagination, tests et build continuent de fonctionner.
- Suite proposée à la fin de la mission 1 : démonstration et preuves du parcours de recherche, puis revue finale des livrables et réponses pour la restitution. Les consignes TP5 et TP6 seront ajoutées quand elles seront fournies, sans leur inventer d’exigences.

**Objectif et plan de l’agent**

- Objectif : choisir une fonctionnalité TP4 qui prolonge Sonora et définir comment la vérifier.
- Plan proposé : lire les consignes, auditer l’application existante sans la modifier pour cette mission, puis énoncer un périmètre et des critères vérifiables.

**Vérifications du binôme, erreurs et fichiers**

- Vérification faite par l’agent : audit des fichiers et des résultats de tests/build déjà disponibles. Aucune vérification indépendante du binôme n’est consignée à cette étape.
- Erreurs ou propositions rejetées : aucune proposition de fonctionnalité n’a été rejetée dans cette mission; l’implémentation de la recherche existait déjà.
- Fichier modifié pendant cette mission : `RAPPORT_IA_MODELE.md` uniquement.

**Ce que chaque membre peut maintenant expliquer**

- À compléter par chacun après répétition : pourquoi la recherche est privée, quels critères la rendent vérifiable et où se trouvent la route API et le champ Angular.

**Preuves**

- Tests et build : voir « Vérifications et preuves » ci-dessus; 6 tests API, 4 tests Angular et le build réussissent.
- À cette étape, aucune capture TP4 n’était encore jointe; les preuves réalisées ensuite sont consignées dans la mission 2 ci-dessous.

##### Mission 2 — Démonstration de la recherche et preuves

**Prompt proposé et utilisé**

> Dans le projet Sonora, démontre la recherche de morceaux par titre et par nom de fichier. Vérifie un résultat trouvé, un terme sans résultat et que les pistes restent propres au compte connecté. Dans les DevTools, onglet Network, relève les requêtes de recherche et leurs paramètres sans afficher ni capturer le JWT. Enregistre des captures utiles dans `docs/evidence/` et indique pour chacune ce qu’elle prouve. N’invente aucun résultat ni aucune capture.

**Résultat observé**

- Connecté avec le compte de démonstration, le terme `Accord` renvoie « Accord de Syrine » avec `GET /api/tracks?page=1&limit=5&q=Accord` (`200`).
- Le terme `aucun-resultat-tp4` renvoie `200`, zéro piste et l’état « Aucun morceau trouvé. ».
- Le caractère spécial `[` est transmis comme `%5B`; la recherche se termine en `200` et ne provoque pas d’erreur de regex.
- La route applique le filtre du propriétaire connecté; le test d’intégration confirme l’isolation entre deux comptes. La démonstration navigateur a été faite sur le compte Syrine et sa piste personnelle.

**Objectif et plan de l’agent**

- Objectif : démontrer le comportement de recherche réel dans le navigateur et conserver des preuves sans exposer le JWT.
- Plan exécuté : ouvrir Sonora avec le compte de présentation, essayer une recherche correspondante, une recherche vide et un caractère spécial, puis enregistrer les écrans et les requêtes HTTP expurgées.

**Vérifications du binôme, erreurs et fichiers**

- Vérification faite par l’agent : les trois recherches ont répondu `200`; les deux états visuels sont dans les captures ci-dessous. Aucune répétition indépendante par le binôme n’est encore consignée.
- Erreurs ou propositions rejetées : une première tentative de capture n’a pas démarré avec le runner Node; elle a été corrigée en utilisant le protocole de débogage du navigateur. Cela n’a pas révélé d’erreur dans l’application.
- Fichiers créés/modifiés pendant cette mission : `RAPPORT_IA_MODELE.md` et les trois preuves dans `docs/evidence/`. La fonctionnalité de recherche elle-même avait été implémentée avant cette mission; ses fichiers sont listés dans la section suivante.

**Ce que chaque membre peut maintenant expliquer**

- À compléter par chacun après répétition : comment `q` traverse le champ Angular, `TrackService` et `GET /api/tracks`; comment l’API conserve le filtre propriétaire; et comment vérifier le statut dans Network sans révéler le header Authorization.

**Preuves ajoutées**

- [Résultat de recherche TP4](docs/evidence/tp4-search-result.png) — résultat correspondant visible dans la bibliothèque.
- [Recherche sans résultat TP4](docs/evidence/tp4-search-no-result.png) — compteur à zéro et message d’état vide.
- [Requêtes réseau TP4](docs/evidence/tp4-search-network.json) — méthodes, paramètres et statuts relevés via le protocole réseau du navigateur; les headers, dont Authorization, ont été omis. Ce fichier est un relevé JSON, pas une capture de l’onglet Network de DevTools.

La capture directe du panneau DevTools Network reste à faire si l’enseignant exige précisément une image de ce panneau. Les deux captures d’interface et le relevé des requêtes sont bien enregistrés.

Les pièces fournies pour préparer le travail sont regroupées dans `docs/consignes/` (sujets TP1–TP4). Le guide IA et une copie du modèle initial du cours sont conservés à la racine et dans `docs/references/`. La capture de connexion fournie par l’étudiante est conservée dans `docs/references/capture-login-initiale.png` comme contexte initial, pas comme preuve de fonctionnement.

### Vérification de la copie dans le dossier officiel du cours

Le projet a été copié dans `AngularM1_Miage_2026_2027_TP123-main/musique` sans reprendre l’ancien historique Git ni le remote Raed, sans `backend/.env` ni les dépendances embarquées. À la demande de rendre les commits visibles, un historique local propre a été créé : un commit pour l’application et un pour les consignes, le rapport IA et les preuves. La branche `main` a ensuite été publiée sur [sybenmaad/Angular-M1](https://github.com/sybenmaad/Angular-M1). Les vérifications ont été relancées depuis cette copie le 28 novembre 2026 :

- installation frontend avec `npm ci` : réussie; npm a signalé 16 vulnérabilités modérées dans l’arbre de dépendances, sans correctif automatique appliqué;
- frontend `npm test -- --watch=false` : 4 tests réussis, 0 échec;
- frontend `npm run build` : réussi;
- installation backend avec `npm ci` : réussie, 0 vulnérabilité signalée;
- backend `npm test` : 6 tests réussis, 0 échec;
- backend `npm run smoke:local` : réussi;
- interface `http://localhost:4200` et santé API `http://localhost:3000/api/health` : réponses HTTP 200 et `ok`.
- Écart à connaître : le starter fourni à la racine annonce Angular 22, tandis que le code Sonora copié conserve Angular 21.2, la version sur laquelle ses tests et son build ont été validés. Aucun passage à Angular 22 n’a été effectué dans cette mission de regroupement.

Captures à joindre après démarrage de l’API locale ou d’Atlas :

- `docs/evidence/tp1-login-network.png` — réponse d’une connexion, sans afficher le corps du mot de passe ni le JWT ;
- `docs/evidence/tp1-profile-network.png` — GET ou PUT du profil, header JWT masqué ;
- `docs/evidence/tp2-pagination-network.png` — deux pages et leurs paramètres ;
- `docs/evidence/tp2-upload-network.png` — requête multipart `audio` + `title`, valeurs personnelles masquées ;
- `docs/evidence/tp2-audio-playback.png` — lecture d’une piste ;
- `docs/evidence/tp3-delete-network.png` — suppression après confirmation.

Ne capturez aucun mot de passe, URI Atlas ou token JWT. Les captures ne sont pas incluses ici afin de ne pas présenter comme preuves des échanges qui n’ont pas encore été effectués dans le navigateur.

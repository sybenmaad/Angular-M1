# Configuration MongoDB Atlas

## Lancer tout de suite sans Atlas

Le modèle `backend/.env.example` active `USE_IN_MEMORY_DB=true`. Vous pouvez démarrer l’API directement avec `npm run dev` dans `backend` : une base MongoDB temporaire se lance, le compte `syrine@example.com` / `Syrine1234!` et une courte piste audio de Syrine sont créés automatiquement. Le premier lancement télécharge le binaire MongoDB. Les comptes et métadonnées des pistes sont effacés à l’arrêt de l’API.

Pour garder les données entre les redémarrages et utiliser le service demandé dans le cours, configurez Atlas avec les étapes suivantes.

1. Dans MongoDB Atlas, créez un cluster gratuit, une base de données et un utilisateur dédié à l’application. Utilisez un mot de passe robuste.
2. Dans **Network Access**, autorisez l’adresse IP de votre machine. Évitez `0.0.0.0/0` pour un usage autre qu’un test temporaire.
3. Dans **Connect → Drivers**, copiez l’URI Node.js et remplacez les marqueurs par l’utilisateur, le mot de passe et le nom de base. Encodez les caractères réservés du mot de passe dans l’URI.
4. Dans PowerShell, créez `backend/.env` depuis le modèle :

   ```powershell
   Copy-Item backend/.env.example backend/.env
   ```

5. Dans `backend/.env`, réglez `USE_IN_MEMORY_DB=false`, renseignez `MONGODB_URI` et générez une clé JWT indépendante :

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
   ```

   Copiez la valeur dans `JWT_SECRET` du fichier `backend/.env`. Ne la partagez pas et ne la collez jamais dans Angular.

6. Démarrez l’API dans `backend` avec `npm run dev`, puis ouvrez `http://localhost:3000/api/health`. La réponse doit indiquer `status: ok` et `database: connected`.
7. Créez le compte de présentation avec `npm run seed:demo`, puis vérifiez `syrine@example.com` / `Syrine1234!` sur l’écran de connexion. Si l’ancien compte `demo@example.com` existe et qu’aucun compte Syrine n’existe, le script le renomme en Syrine et conserve son identifiant.

Les `.env` et fichiers audio locaux sont ignorés par Git. Aucun secret Atlas n’est fourni dans le dépôt.

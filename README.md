# Sonora — portail audio personnel

Sonora est la version Angular + Express/Mongoose des TP1 à TP3 avec une amélioration TP4 : comptes, profil, bibliothèque audio paginée et recherchable, upload avec progression, écoute authentifiée et suppression réservée au propriétaire.

## Démarrage local

Prérequis : Node.js 22 ou plus récent, comme dans le package de cours. Le mode de démonstration démarre MongoDB temporairement sans compte Atlas. Au premier démarrage, MongoDB Memory Server télécharge le binaire `mongod` adapté à la machine. Pour enregistrer durablement les comptes et les pistes et utiliser Atlas comme dans le cours, voir [ATLAS_SETUP.md](ATLAS_SETUP.md). Ne placez jamais l’URI MongoDB ou le secret JWT dans le frontend, Git, une capture ou un message.

1. (Facultatif) Dans `backend`, copier `.env.example` vers `.env`. Le modèle active le mode démo local. Pour Atlas, mettre `USE_IN_MEMORY_DB=false`, renseigner l’URI et générer un `JWT_SECRET` aléatoire d’au moins 32 caractères.
2. Installer et lancer l’API :

   ```powershell
   cd backend
   npm install
   npm run dev
   ```

3. Dans un second terminal, lancer Angular :

   ```powershell
   cd frontend
   npm install
   npm start
   ```

4. Ouvrir http://localhost:4200. Le proxy Angular transmet `/api` vers `http://127.0.0.1:3000`.

Compte de présentation : `syrine@example.com` / `Syrine1234!`. Il est créé automatiquement avec un accord audio original déjà chargé. Ce mode est réinitialisé à l’arrêt de l’API. Pour conserver les comptes et les pistes entre les démarrages, configurez Atlas puis exécutez `npm run seed:demo`.

## Commandes de vérification

```powershell
cd frontend
npm test -- --watch=false
npm run build
```

```powershell
cd backend
npm test
```

Les tests Angular vérifient l’appel de connexion, la pagination serveur et l’intercepteur JWT. Les requêtes de test simulent HTTP et ne nécessitent pas Atlas.
Les tests API couvrent la santé, les validations de compte et les routes protégées sans Atlas, ainsi que le parcours d’intégration complet sur MongoDB en mémoire.
Avec l’API démarrée, `cd backend; npm run smoke:local` vérifie aussi le parcours complet avec une piste audio temporaire, automatiquement supprimée à la fin.

## Documentation

- [Contrat API](API_CONTRACT.md)
- [Configuration MongoDB Atlas](ATLAS_SETUP.md)
- [Rapport d’usage de l’IA](RAPPORT_IA_MODELE.md)

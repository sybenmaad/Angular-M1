# Contrat API Sonora

Base locale : `http://localhost:3000/api`. Les réponses JSON d’erreur ont la forme `{ "message": "..." }`. Toute route autre que health, inscription et connexion demande `Authorization: Bearer <JWT>`. Le JWT n’est jamais renvoyé dans une URL ni journalisé côté Angular.

## Authentification et profil

| Méthode | Route | Accès | Corps / réponse |
|---|---|---|---|
| GET | `/health` | Public | `{ status, database }` |
| POST | `/auth/register` | Public | Corps `{ name, email, password }`; `201 { token, user }` |
| POST | `/auth/login` | Public | Corps `{ email, password }`; `200 { token, user }` |
| GET | `/users/me` | JWT | `200 { id, name, email }` |
| PUT | `/users/me` | JWT | Corps `{ name }`; renvoie le profil mis à jour |

Le nom contient de 2 à 80 caractères. Le mot de passe contient au moins 8 caractères. Un e-mail déjà utilisé renvoie `409`; les données invalides renvoient `422`; une connexion refusée renvoie `401`.

## Bibliothèque audio

Toutes les routes `/tracks` sont JWT et limitées aux pistes du compte connecté.

| Méthode | Route | Résultat |
|---|---|---|
| GET | `/tracks?page=1&limit=5&q=accord` | Pistes récentes, pagination et recherche insensible à la casse dans le titre ou le nom original du fichier. Le filtre propriétaire s'applique aussi aux recherches. `q` est facultatif, limité à 100 caractères et interprété littéralement. |
| POST | `/tracks` | Multipart exact : `audio` (fichier) et `title` (texte); renvoie la piste créée (`201`) |
| GET | `/tracks/:id/audio` | Fichier audio en réponse, uniquement pour son propriétaire |
| DELETE | `/tracks/:id` | Supprime la piste et son fichier (`204`) |

Réponse de liste :

```json
{
  "items": [{ "_id": "…", "title": "…", "originalName": "…", "mimeType": "audio/mpeg", "size": 1234, "owner": "…", "createdAt": "…" }],
  "page": 1,
  "limit": 5,
  "total": 12,
  "pages": 3
}
```

`limit` est compris entre 1 et 50. Les fichiers dépassant 25 Mo renvoient `413`; les fichiers absents ou les formats refusés renvoient `400`. Un morceau absent ou appartenant à un autre compte renvoie `404`.

## Parcours des données

```text
Formulaire Angular → AuthService / TrackService → HttpClient → API Express → Mongoose / MongoDB Atlas
Lecteur : API → Blob authentifié → URL.createObjectURL → élément <audio>
```

Le navigateur ne joint pas automatiquement de JWT à une URL d’élément `<audio>`. Le service récupère donc le fichier avec `HttpClient` et le header ajouté par l’intercepteur, puis crée une URL objet. Le navigateur reçoit le `Blob` complet avant sa lecture avec ce parcours ; les fichiers audio eux-mêmes ne sont pas chargés lors de la pagination. L’API lit le fichier depuis le disque avec un flux Node, puis le transmet progressivement à la réponse HTTP.

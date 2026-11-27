# Application de gestion de tâches

Application full stack permettant de créer un compte et de gérer une liste privée de tâches. Le frontend utilise React et Vite. L’API repose sur Express et MongoDB.

## Prérequis

- Node.js 22.12 ou supérieur
- MongoDB 7 ou supérieur

## Installation

```bash
cd backend
cp .env.example .env
npm ci

cd ../frontend
npm ci
```

Compléter ensuite `backend/.env`. Le secret JWT doit contenir au moins 32 caractères et ne doit pas être commité.

```bash
openssl rand -base64 48
```

Variables du backend :

| Variable | Exemple | Rôle |
| --- | --- | --- |
| `NODE_ENV` | `development` | Environnement d’exécution |
| `PORT` | `5000` | Port de l’API |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/task_management` | Connexion MongoDB |
| `JWT_SECRET` | secret aléatoire | Signature des sessions |
| `CLIENT_ORIGINS` | `http://localhost:3000` | Origines autorisées, séparées par des virgules |
| `LOG_LEVEL` | `info` | Niveau de journalisation |

Le frontend utilise `/api` par défaut. `VITE_API_URL` permet de changer cette URL et `VITE_API_PROXY_TARGET` la cible du proxy de développement.

## Lancement local

Dans deux terminaux :

```bash
cd backend
npm run dev
```

```bash
cd frontend
npm run dev
```

L’interface est disponible sur `http://localhost:3000` et l’API sur `http://localhost:5000`.

## Vérifications

```bash
cd backend
npm test
npm audit

cd ../frontend
npm test
npm run build
npm audit
```

## API

| Méthode | Route | Authentification | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Non | État de l’API et de MongoDB |
| `POST` | `/api/auth/register` | Non | Création du compte et de la session |
| `POST` | `/api/auth/login` | Non | Ouverture de session |
| `POST` | `/api/auth/logout` | Non | Fermeture de session |
| `GET` | `/api/auth/me` | Oui | Utilisateur connecté |
| `GET` | `/api/tasks` | Oui | Liste des tâches de l’utilisateur |
| `POST` | `/api/tasks` | Oui | Création d’une tâche |
| `PUT` | `/api/tasks/:id` | Oui | Modification d’une tâche appartenant à l’utilisateur |
| `DELETE` | `/api/tasks/:id` | Oui | Suppression d’une tâche appartenant à l’utilisateur |

L’authentification utilise un cookie JWT `HttpOnly`, `SameSite=Strict`, valable une heure. En production, il est envoyé uniquement en HTTPS.

## Mesures de sécurité

- validation stricte et limitation de taille des données reçues ;
- suppression des balises HTML avant enregistrement ;
- contrôle du propriétaire lors des modifications et suppressions ;
- CORS limité aux origines configurées ;
- limitation du nombre de requêtes et des tentatives de connexion ;
- en-têtes HTTP de sécurité avec Helmet ;
- mots de passe hachés avec bcrypt et exclus des requêtes par défaut ;
- cookies, autorisations et secrets retirés des journaux ;
- messages d’erreur internes non exposés au client.

Les évolutions sont consignées dans [CHANGELOG.md](CHANGELOG.md).

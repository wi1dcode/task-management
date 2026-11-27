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
| `COOKIE_SECURE` | `false` en local | Envoi du cookie uniquement en HTTPS lorsqu’il vaut `true` |
| `LOG_LEVEL` | `info` | Niveau de journalisation |

Le frontend utilise `/api` par défaut. `VITE_API_URL` permet de changer cette URL et `VITE_API_PROXY_TARGET` la cible du proxy de développement.

`LOG_LEVEL` filtre les messages selon leur gravité : `trace`, `debug`, `info`, `warn`, `error`, puis `fatal`. Le niveau `info` convient au fonctionnement normal ; `debug` ajoute des détails de diagnostic et `warn` ne conserve que les avertissements et erreurs.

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

## Docker

Le stack Docker contient trois services :

```text
Navigateur → Nginx / React → API Express → MongoDB
                 :8080          :5000       :27017
```

Seul Nginx est publié sur la machine hôte. L’API reste dans le réseau applicatif et MongoDB dans un réseau interne séparé. Le backend utilise un compte MongoDB limité à la base `task_management`, sans droits administrateur.

Préparer les variables :

```bash
cp .env.example .env
openssl rand -hex 24
openssl rand -hex 24
openssl rand -base64 48
```

Reporter les deux valeurs hexadécimales dans `MONGO_ROOT_PASSWORD` et `MONGO_APP_PASSWORD`, puis la troisième dans `JWT_SECRET`.

Démarrer le stack :

```bash
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

L’application est alors disponible sur `http://localhost:3000`. Pour utiliser un autre port, modifier `APP_PORT` et `CLIENT_ORIGINS` avec la même origine.

Commandes utiles :

```bash
docker compose logs -f
docker compose logs -f backend
docker compose restart backend
docker compose down
```

`docker compose down` conserve les données MongoDB. La commande `docker compose down -v` supprime également le volume et toutes les données de l’application.

Pour un déploiement HTTPS, définir l’URL publique dans `CLIENT_ORIGINS` et passer `COOKIE_SECURE=true`.

## Intégration et déploiement continus

Le workflow `CI` exécute les tests, les audits de dépendances, le build du frontend et la construction des images Docker. Il se déclenche sur les push, les pull requests et à la demande.

Après un CI réussi sur `main`, le workflow `Deploy production` transfère une release sur le serveur puis active le stack Docker. Le déploiement est séquentiel et vérifie `/api/health` avant de rendre la release active. En cas d’échec, la release précédente est relancée.

La branche `staging` suit le même processus dans un environnement séparé. Elle utilise son propre projet Docker, sa propre base MongoDB, ses propres secrets et le domaine `https://staging.examen.wildcode.fr`. Une modification validée en staging peut ensuite être fusionnée dans `main` pour partir en production.

Configuration GitHub nécessaire dans les environnements `staging` et `production` :

| Nom | Type | Contenu |
| --- | --- | --- |
| `DEPLOY_SSH_KEY` | Secret | clé privée du compte serveur `deploy-account` |
| `DEPLOY_KNOWN_HOSTS` | Secret | empreinte SSH vérifiée de `SERVER_ADDRESS` |
| `DEPLOY_ENABLED` | Variable | `true` une fois le serveur préparé |

La production est exposée par Nginx sur `https://examen.wildcode.fr` et le staging sur `https://staging.examen.wildcode.fr`. Les frontends restent liés respectivement à `127.0.0.1:3100` et `127.0.0.1:3200`. Les bases MongoDB ne sont pas publiées sur l’hôte.

Le compte SSH `review-account` est limité aux commandes suivantes :

```bash
ssh review-account@SERVER_ADDRESS status
ssh review-account@SERVER_ADDRESS health
ssh review-account@SERVER_ADDRESS logs
ssh review-account@SERVER_ADDRESS staging-status
ssh review-account@SERVER_ADDRESS staging-health
ssh review-account@SERVER_ADDRESS staging-logs
ssh review-account@SERVER_ADDRESS monitor-status
```

Il ne possède ni shell libre, ni accès aux secrets, ni accès aux autres projets du serveur.

## Surveillance et alertes

Les conteneurs publient leur état de santé à Docker. Le CI démarre également le stack complet et vérifie la réponse de l’API avant de valider une modification.

Uptime Kuma supervise les URLs publiques de staging et de production. Son conteneur est isolé des applications, n'écoute que sur `127.0.0.1:3300` et conserve son historique dans un volume dédié. L'interface est publiée par Nginx sur `https://monitor.examen.wildcode.fr` avec prise en charge WebSocket. Après la création de l'enregistrement DNS, le certificat est activé avec `certbot --nginx -d monitor.examen.wildcode.fr`.

Le workflow `Environment monitoring` contrôle également les deux sites et leurs routes `/api/health` toutes les cinq minutes. En cas d’échec, il ouvre un incident distinct dans les issues GitHub et marque le workflow en erreur. L’incident est fermé après le rétablissement du service.

Les journaux du frontend et de l’API restent accessibles avec `docker compose logs`. Le compte `review-account` peut consulter les cent dernières lignes sans obtenir de shell ni accéder aux variables d’environnement.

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
- images Docker exécutées avec un utilisateur non privilégié pour le frontend et le backend ;
- système de fichiers en lecture seule et capacités Linux supprimées pour ces deux conteneurs ;
- compte MongoDB applicatif limité et base non exposée sur l’hôte.

Les évolutions sont consignées dans [CHANGELOG.md](CHANGELOG.md).

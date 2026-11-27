# Journal des évolutions

## Non publié

### Corrigé

- affichage immédiat après la création, la modification ou la suppression d’une tâche ;
- validation des formulaires et messages d’erreur visibles dans l’interface ;
- accès direct à `/tasks` réservé aux utilisateurs connectés ;
- démarrage de l’API uniquement après la connexion à MongoDB ;
- réponses HTTP cohérentes pour les données invalides, les sessions expirées et les ressources absentes ;
- interface de modification et de validation d’une tâche.

### Sécurité

- contrôle du propriétaire dans les requêtes de modification et de suppression ;
- validation Zod, rejet des champs inconnus et nettoyage du HTML ;
- remplacement du stockage local du JWT par un cookie `HttpOnly`, `SameSite=Strict` et `Secure` en production ;
- vérification de l’algorithme, de l’émetteur et du destinataire du JWT ;
- politique CORS restreinte et limitation des requêtes ;
- ajout de Helmet et réduction de la taille maximale des corps JSON ;
- validation obligatoire des variables d’environnement et du secret JWT ;
- mise à jour des dépendances et remplacement de Create React App par Vite.

### Tests

- tests de validation, d’authentification, de CORS et de contrôle d’accès ;
- scénario d’intégration complet avec MongoDB pour l’authentification et le CRUD des tâches.

### Conteneurisation

- images de production multi-stage pour le frontend et le backend ;
- serveur Nginx non privilégié pour les fichiers React et le proxy `/api` ;
- stack Compose avec MongoDB authentifié et compte applicatif limité ;
- health checks et démarrage ordonné des services ;
- réseaux séparés, systèmes de fichiers en lecture seule et capacités Linux supprimées ;
- configuration Docker documentée dans le README.

### Déploiement

- workflows GitHub Actions pour les tests, les audits, les images Docker et la production ;
- déploiement par releases avec contrôle de santé et retour à la version précédente ;
- configuration Nginx et TLS pour `examen.wildcode.fr` ;
- compte SSH de vérification limité au projet.

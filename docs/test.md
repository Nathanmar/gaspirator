# Tests du front (web)

Tests unitaires de `apps/web` avec [Vitest](https://vitest.dev). Les tests du serveur (pytest) sont décrits dans [ci.md](ci.md).

## Outils

| Outil | Rôle |
| ----- | ---- |
| Vitest | Lance les tests, fournit `describe` / `it` / `expect` et les mocks (`vi`) |
| jsdom | Simule un navigateur (`document`, `window`) dans Node |
| Testing Library (`@testing-library/react`, `@testing-library/user-event`) | Affiche un composant et interagit avec lui comme un utilisateur |
| jest-dom | Assertions pour le DOM : `toBeInTheDocument()`, `toBeDisabled()`… |

## Organisation

```
apps/web/
├── vitest.config.ts                      # configuration des tests
├── src/                                  # code testé
└── test/
    ├── setup.ts                          # exécuté avant chaque fichier de test
    ├── utils/                            # outils partagés (faux fetch, routeur)
    ├── fixtures/                         # données de test partagées, typées avec le contrat
    ├── components/
    │   ├── loader.test.tsx
    │   ├── space-layout.test.tsx
    │   └── landing/
    │       ├── hud.test.tsx
    │       └── join-buttons.test.tsx
    ├── lib/
    │   ├── format.test.ts
    │   ├── geo.test.ts
    │   └── local-time.test.ts
    └── features/
        ├── admin/
        │   ├── admin-api.test.ts
        │   ├── admin-layout.test.tsx
        │   ├── admin-loader.test.ts
        │   ├── back-office-mock.test.ts
        │   ├── lots-and-reservations-pages.test.tsx
        │   ├── organizations-pages.test.tsx
        │   ├── overview-page.test.tsx
        │   └── registration-requests-page.test.tsx
        ├── association/
        │   ├── association-api.test.ts
        │   ├── association-home.test.tsx
        │   ├── association-loader.test.ts
        │   ├── history-page.test.tsx
        │   ├── reservation-page.test.tsx
        │   ├── supplier-page.test.tsx
        │   └── suppliers-map.test.tsx
        ├── auth/
        │   ├── auth-api.test.ts
        │   ├── auth-guard.test.ts
        │   ├── auth-store.test.ts
        │   ├── authorized-request.test.ts
        │   ├── login-form.test.tsx
        │   ├── login-page.test.tsx
        │   ├── login-schema.test.ts
        │   ├── me.test.ts
        │   ├── register-page.test.tsx
        │   └── register-schema.test.ts
        ├── lots/
        │   ├── lot-schema.test.ts
        │   └── lots-api.test.ts
        └── supplier/
            ├── pickup-confirmation-schema.test.ts
            ├── publish-lot-page.test.tsx
            ├── supplier-api.test.ts
            ├── supplier-home.test.tsx
            ├── supplier-loader.test.ts
            └── supplier-lot-page.test.tsx
```

- `test/` reproduit l'arborescence de `src/` : le test de `src/a/b.ts` est `test/a/b.test.ts`.
- Seuls les fichiers `test/**/*.test.{ts,tsx}` sont lancés. Un test placé ailleurs est ignoré.
- Les tests importent le code avec l'alias `@/` (`@/features/auth/login-schema`), jamais avec des chemins relatifs vers `src/`.

## Configuration

`vitest.config.ts` reprend `vite.config.ts` avec `mergeConfig` (alias `@/`, plugins React et Tailwind) et ajoute :

| Option | Valeur | Pourquoi |
| ------ | ------ | -------- |
| `environment` | `jsdom` | Les composants React ont besoin d'un DOM |
| `include` | `test/**/*.test.{ts,tsx}` | Les tests ne vivent que dans `test/` |
| `setupFiles` | `test/setup.ts` | Charge jest-dom. Après chaque test : démonte les composants (`cleanup`), remet le vrai `fetch` et vide `localStorage` |
| `env` | `VITE_API_URL=http://api.test` | Adresse de l'API pendant les tests. `.test` est un domaine réservé : aucune requête ne peut partir vers un vrai serveur |

La configuration des tests est dans un fichier séparé pour ne pas la mélanger à celle de l'application dans `vite.config.ts`.

## Commandes

Depuis `apps/web` :

| Commande | Effet |
| -------- | ----- |
| `pnpm test` | Lance tous les tests une fois |
| `pnpm exec vitest` | Mode watch : relance les tests à chaque sauvegarde (à utiliser en TDD) |
| `pnpm exec vitest run test/features/auth` | Lance seulement un dossier ou un fichier |
| `pnpm check-types` | Vérifie les types, fichiers de test compris |

Depuis la racine, `pnpm test` lance aussi les tests du web.

La CI web (`.github/workflows/webci.yml`) lance `check-types`, `pnpm test` et `build` sur les PR vers `develop`.

## Outils partagés

### Simuler l'API : `test/utils/fetch.ts`

Les tests ne contactent jamais de serveur : ils remplacent `fetch` par un mock (`globalThis.fetch = vi.fn()…`), remis en place par `setup.ts` après chaque test.

| Outil | Rôle |
| ----- | ---- |
| `mockFetch(response)` | Remplace `fetch` par un mock qui renvoie `response` et le retourne pour vérifier les appels |
| `mockApi({ "/me": response, … })` | Remplace `fetch` par un mock qui répond selon le chemin, quelle que soit la query string. Pour les écrans qui font plusieurs requêtes |
| `jsonResponse(status, body)` | Construit une vraie `Response` JSON (`new Response(...)`), comme celle d'un navigateur |
| `sentBody(fetchMock)` | Relit le corps JSON de la première requête envoyée |
| `requestedPaths(fetchMock)` | Chemins demandés, dans l'ordre, avec la query string (`/suppliers?radius_km=25`) |

Pour simuler une coupure réseau : `globalThis.fetch = vi.fn<typeof fetch>().mockRejectedValue(new TypeError("Failed to fetch"))`.

Le corps d'une `Response` ne se lit qu'une fois : appeler le code testé une seule fois, garder l'erreur (`.catch((e: unknown) => e)`), puis faire plusieurs `expect`.

### Afficher une page : `test/utils/render-with-router.tsx`

`renderWithRouter(<Page />, { path: "/login" })` affiche la page dans un routeur en mémoire : `<Link>` et `useNavigate()` fonctionnent. Les autres chemins n'affichent rien ; après une redirection, vérifier `router.state.location.pathname`. Une page dont les filtres viennent de l'adresse reçoit aussi `search` (`{ path: "/admin/lots", search: { status: "withdrawn" } }`) : le routeur démarre alors sur cette adresse, comme dans l'application, et le lien du filtre actif est le bon. Le rendu du routeur est asynchrone : chercher le premier élément avec `findBy…`.

### Données : `test/fixtures/`

`tokens` (réponse de `POST /auth/login`), `supplierRegistration`, `associationRegistration` et `createdRegistration` (requêtes et réponse de `POST /registration-requests`). `association.ts` : les comptes renvoyés par `GET /me` (`associationMe`, `supplierMe`, `adminMe`), des fournisseurs trouvés autour de l'association et des réservations (à venir, collectée), plus `firstPage(data)` pour une réponse paginée. `lots.ts` : le formulaire de publication rempli (`lotFormValues`), le corps de `POST /lots` qui lui correspond (`lotCreate`), des lots disponible, réservé et expiré, et `NOW`, l'instant auquel les tests de dates figent l'horloge. `admin.ts` : trois demandes d'inscription en attente (une cantine, une association, un supermarché) et `ADMIN_NOW`. `supplier.ts` : les réservations d'un lot telles que son fournisseur les reçoit, sans code de collecte (deux à remettre, une remise), et `PICKUP_NOW`, pendant le créneau. Elles sont typées avec les types du contrat : si le contrat change, `check-types` le signale.

### Figer l'horloge

Les règles de dates (DLC passée, créneau terminé) dépendent de l'heure. Les tests qui les vérifient figent l'horloge avec `vi.useFakeTimers({ toFake: ["Date"] })` puis `vi.setSystemTime(NOW)`, et la rendent avec `vi.useRealTimers()` après chaque test. Seule la date est simulée : user-event garde ses vraies minuteries.

## Écrire un test

```ts
import { describe, expect, it } from "vitest";

import { loginSchema } from "@/features/auth/login-schema";

describe("loginSchema", () => {
  it("rejects an empty email", () => {
    const result = loginSchema.safeParse({ email: "", password: "secret" });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("L'adresse e-mail est obligatoire.");
  });
});
```

Règles :

- Importer `describe`, `it` et `expect` depuis `vitest` (pas de mode `globals`).
- Un `it` = un comportement, décrit par une phrase en anglais.
- Trois temps dans chaque test : préparer les données, appeler le code, vérifier le résultat.
- Chaque test crée ses propres données : aucun état partagé, les tests passent dans n'importe quel ordre.
- `async` uniquement si le test fait un `await` (appel réseau simulé, par exemple).
- `toBe` pour les valeurs simples (chaîne, nombre, booléen), `toEqual` pour les objets et les tableaux.
- `it.todo("…")` marque un test à écrire. Une fonction passée à `it.todo` n'est **jamais exécutée** : remplacer par `it(…)` une fois le test écrit.
- Données de test neutres (`marie.dupont@example.org`).
- Langue : commentaires du code et descriptions de tests en anglais ; textes affichés à l'utilisateur en français.

## Workflow TDD

Chaque fonctionnalité suit le cycle Red → Green → Refactor, avec un commit par étape :

| Étape | Contenu du commit | Message |
| ----- | ----------------- | ------- |
| Red | Uniquement les tests, qui échouent | `test(web): <description>` |
| Green | Uniquement le code minimal qui les fait passer, **sans modifier les tests** | `feat(web): <description>` ou `fix(web): …` |
| Refactor | Nettoyage sans changer le comportement, tests toujours verts | `refactor(web): <description>` |

Le type du commit indique l'étape : commitlint refuse un sujet qui commence par une majuscule, comme `RED` ou `GREEN`.

Ne pas ouvrir de PR sur un commit Red : `check-types` échoue tant que le code testé n'existe pas.

Chaque branche part de `develop` à jour et sa PR vise `develop`. Son préfixe suit ce qu'elle apporte (`feat/…` pour une fonctionnalité, même faite en TDD), pas l'étape TDD.

## Ce qui est testé

### `loginSchema` — `src/features/auth/login-schema.ts`

Validation du formulaire de connexion, alignée sur `LoginRequest` du contrat (`openapi.yaml`).

| Cas | Résultat attendu |
| --- | ---------------- |
| E-mail et mot de passe valides | Accepté |
| E-mail vide | Refusé : « L'adresse e-mail est obligatoire. » |
| E-mail sans `@` | Refusé : « L'adresse e-mail est invalide. » |
| Mot de passe vide | Refusé : « Le mot de passe est obligatoire. » |
| Espaces autour de l'e-mail | Retirés |
| Mot de passe court (`abc`) | Accepté : la longueur minimale de 8 caractères ne s'applique qu'à l'inscription (`AccountCreate`) |

### `LoginForm` — `src/features/auth/login-form.tsx`

Formulaire de connexion (TanStack Form) validé par `loginSchema`. Il reçoit une prop `onSubmit` ; l'appel à l'API est fait par `LoginPage`.

| Cas | Résultat attendu |
| --- | ---------------- |
| Affichage | Champs « E-mail » (`type="email"`) et « Mot de passe » (`type="password"`), bouton « Se connecter » |
| Envoi du formulaire vide | Les deux messages d'erreur s'affichent, le champ e-mail passe en `aria-invalid`, `onSubmit` n'est pas appelé |
| E-mail sans `@` | « L'adresse e-mail est invalide. » s'affiche |
| Formulaire valide | `onSubmit` reçoit l'e-mail sans les espaces autour et le mot de passe |
| Envoi en cours | Le bouton devient « Connexion… » et est désactivé tant que la promesse de `onSubmit` n'est pas terminée |

### `login` — `src/features/auth/auth-api.ts` et `src/lib/api-client.ts`

`POST /auth/login` à travers le client HTTP, avec un faux `fetch`.

| Cas | Résultat attendu |
| --- | ---------------- |
| Requête | `POST http://api.test/auth/login`, en-tête `Content-Type: application/json`, identifiants en JSON |
| 200 | Renvoie les tokens (`AuthTokens`) |
| 401, 403, 422 | Lève une `ApiError` avec `status`, `code`, `message` et `details` du format `Error` du contrat |
| JSON hors contrat (`{"detail": …}`) ou corps non JSON | `ApiError` avec `code: null` et le message de repli « Une erreur inattendue est survenue. Réessayez plus tard. » |
| Serveur injoignable | Lève une `NetworkError` (« Impossible de joindre le serveur. Vérifiez votre connexion. »), l'erreur d'origine dans `cause` |

### `createRegistrationRequest` — `src/features/auth/auth-api.ts`

| Cas | Résultat attendu |
| --- | ---------------- |
| Requête | `POST http://api.test/registration-requests` avec le corps `RegistrationRequestCreate`, renvoie la demande créée |

### `logout` — `src/features/auth/auth-api.ts`

| Cas | Résultat attendu |
| --- | ---------------- |
| Requête | `POST http://api.test/auth/logout`, en-tête `Authorization: Bearer <access_token>`, corps `{ refresh_token }` ; la réponse 204 n'a pas de corps |

### `useAuthStore` — `src/features/auth/auth-store.ts`

| Cas | Résultat attendu |
| --- | ---------------- |
| `setTokens` | Garde les tokens, aussi dans `localStorage` (clé `gaspirator-auth`) : la session survit à un rechargement |
| `clearTokens` | Oublie les tokens |

### `LoginPage` — `src/features/auth/login-page.tsx`

| Cas | Résultat attendu |
| --- | ---------------- |
| `?role=supplier` | Affiche « Espace fournisseur » |
| Lien d'inscription | « Créer un compte » mène à `/register` avec le même `role` |
| Connexion d'une association | Tokens enregistrés, `GET /me`, redirection vers `/association` |
| Connexion d'un fournisseur | Redirection vers `/supplier` |
| Connexion d'un admin | Redirection vers `/admin` |
| `GET /me` en échec après la connexion | L'utilisateur reste connecté, redirection vers `/` |
| 401 | « E-mail ou mot de passe incorrect. » (notre texte, pas celui du serveur) |
| 403 | Message du serveur (demande en attente ou refusée) |
| Serveur injoignable | Message de `NetworkError` |

### `registerSchema` — `src/features/auth/register-schema.ts`

Validation de l'inscription, alignée sur `RegistrationRequestCreate`. Sa sortie est le corps envoyé à l'API.

| Cas | Résultat attendu |
| --- | ---------------- |
| Fournisseur valide | `{ supplier, account }` (`SupplierCreate`), sans la confirmation du mot de passe |
| Association valide | `{ association, account }` (`AssociationCreate`), sans type d'établissement |
| Type d'organisation absent | « Choisissez le type de votre organisation. » |
| Fournisseur avec un n° RNA | « Le SIRET doit contenir 14 chiffres. » |
| Association avec un SIRET | « Le n° RNA doit commencer par W, suivi de 9 chiffres. » |
| SIRET tapé avec des espaces | Espaces retirés |
| Fournisseur sans type d'établissement | « Choisissez le type d'établissement. » |
| Code postal de 4 chiffres | « Le code postal doit contenir 5 chiffres. » |
| Téléphone trop court | « Le numéro de téléphone doit contenir au moins 10 caractères. » |
| Prénom vide, e-mail mal formé | Messages d'erreur sur le champ concerné |
| Mot de passe de moins de 8 caractères | « Le mot de passe doit contenir au moins 8 caractères. » |
| Confirmation différente | « Les mots de passe ne correspondent pas. » |
| Espaces autour des textes | Retirés |

### `RegisterPage` — `src/features/auth/register-page.tsx`

Inscription en deux étapes : le compte, puis l'organisation.

| Cas | Résultat attendu |
| --- | ---------------- |
| Arrivée | Étape 1 « Votre compte », l'organisation n'est pas affichée |
| « Continuer » avec un compte invalide | Erreurs affichées, on reste à l'étape 1 |
| « Continuer » avec un compte valide | Étape 2 « Votre organisation » |
| « Retour » | Retour à l'étape 1, valeurs conservées |
| `?role=association` | « Association » cochée, champ « N° RNA », pas de type d'établissement |
| `?role=supplier` | Champs « SIRET » et « Type d'établissement » |
| Lien de connexion | « Se connecter » mène à `/login` avec le même `role` |
| Étape 2 vide | Erreurs affichées, aucune requête |
| Fournisseur valide | `{ supplier, account }` envoyé, écran « Demande envoyée » avec le nom saisi |
| Association valide | `{ association, account }` envoyé, écran « Demande envoyée » avec le nom saisi (pas celui de la réponse : le mock renvoie toujours le même exemple) |
| 409 | Message du serveur (e-mail, ou SIRET / n° RNA déjà utilisé) |
| 422 | « Certaines informations ont été refusées : » suivi des champs refusés, avec leur libellé (« E-mail : adresse e-mail invalide ») |
| Serveur injoignable | Message de `NetworkError` |

### `redirectIfLoggedIn` et `requireLogin` — `src/features/auth/auth-guard.ts`

`redirectIfLoggedIn` est le `beforeLoad` des routes `/login` et `/register`, `requireLogin(space)` celui des espaces connectés et du back-office.

| Cas | Résultat attendu |
| --- | ---------------- |
| Visiteur sur `/login` | La page s'ouvre |
| Utilisateur connecté sur `/login` | Redirection vers `/` |
| Utilisateur connecté sur un espace | La page s'ouvre |
| Visiteur sur un espace | Redirection vers `/login?role=association` |
| Visiteur sur le back-office | Redirection vers `/login`, sans `role` |

### `authorizedRequest` — `src/features/auth/authorized-request.ts`

Appel d'une route réservée aux utilisateurs connectés. Le token d'accès dure 15 minutes ; le contrat demande au client de le renouveler lui-même (`POST /auth/refresh`).

| Cas | Résultat attendu |
| --- | ---------------- |
| Requête | En-tête `Authorization: Bearer <access_token>` |
| 401 (token d'accès expiré) | `POST /auth/refresh` avec le refresh token, nouveaux tokens enregistrés, la requête repart avec le nouveau token |
| Deux requêtes expirées en même temps | Un seul renouvellement : l'API invalide un refresh token dès qu'il sert |
| Refresh token refusé | Tokens oubliés, `SessionExpiredError` (« Votre session a expiré. Reconnectez-vous. ») |
| Serveur injoignable pendant le renouvellement | `NetworkError`, la session est gardée |
| Pas de session | `SessionExpiredError`, aucune requête |

### `getMe` et `homePath` — `src/features/auth/me.ts`

| Cas | Résultat attendu |
| --- | ---------------- |
| `getMe` | `GET /me`, renvoie l'utilisateur connecté |
| Responsable d'une association | `homePath` vaut `/association` |
| Responsable d'un fournisseur | `homePath` vaut `/supplier` |
| Admin | `homePath` vaut `/admin` |

### `searchSuppliers`, `listMyReservations` et `getReservation` — `src/features/association/association-api.ts`

| Cas | Résultat attendu |
| --- | ---------------- |
| `searchSuppliers({ radius_km: 25 })` | `GET /suppliers?radius_km=25` avec le token ; sans latitude ni longitude, l'API cherche autour de l'association |
| `listMyReservations()` | `GET /me/reservations` |
| `listMyReservations({ per_page: 100 })` | `GET /me/reservations?per_page=100` |
| `getReservation(3)` | `GET /reservations/3`, avec le code de collecte |
| `getSupplier(3)` | `GET /suppliers/3`, avec le nombre de lots disponibles |
| `listSupplierLots(3)` | `GET /suppliers/3/lots` : seulement les lots encore réservables |

### Loaders de l'espace association — `src/features/association/association-loader.ts`

L'espace est une route de mise en page (`routes/association/route.tsx`) : son `beforeLoad` vérifie la session et l'association avant les pages. Chaque page charge ensuite ses propres données.

| Cas | Résultat attendu |
| --- | ---------------- |
| `loadAssociationAccount`, responsable d'une association | `GET /me`, renvoie le prénom et l'association |
| `loadAssociationAccount`, compte sans association | Redirection vers `/` |
| Session expirée (n'importe quel loader) | Un seul message « Votre session a expiré. Reconnectez-vous. », redirection vers `/login?role=association` |
| `loadAssociationHome(25)` | Réservations et fournisseurs à 25 km, en parallèle |
| `loadReservationHistory` | `GET /me/reservations?per_page=100` (le maximum d'une page) |
| `loadReservation(3)` | `GET /reservations/3` |
| `loadSupplierPage(3)` | Le fournisseur et ses lots disponibles, en parallèle |
| `?radius_km=25` | Gardé |
| Autre rayon (`7`, `loin`) | Ignoré : rayon par défaut (10 km) |

### `AssociationHome` — `src/features/association/association-home.tsx`

Accueil de l'espace association (`/association`).

| Cas | Résultat attendu |
| --- | ---------------- |
| Titre | Le nom de l'association |
| Collectes à venir | Réservations `booked`, l'heure de passage la plus proche d'abord |
| Contenu d'une collecte | Lot, quantité, conservation, fournisseur, heure de passage réservée (« mar. 3 nov. à 15:15 ») |
| Code de collecte | Absent de l'accueil : toute la carte mène à `/association/reservations/{id}` |
| Réservations collectées | Absentes de l'accueil : lien « Historique des collectes » vers `/association/history` |
| Aucune collecte | « Aucune collecte prévue pour l'instant. » |
| Fournisseurs autour | Dans l'ordre de l'API (le plus proche d'abord) : type, nom, distance (« 350 m », « 4,3 km »), nombre de lots, adresse, lien `tel:` |
| « Liste » / « Carte » | Change de vue sur la même page (`aria-pressed`) |
| Rayon de recherche | Liens 5, 10, 25 et 50 km ; le rayon actuel porte `aria-current="page"` |
| Aucun fournisseur | « Aucun fournisseur n'a de lot disponible à moins de 10 km. » et un lien vers le rayon suivant (pas à 50 km) |

### `SuppliersMap` — `src/features/association/suppliers-map.tsx`

Carte interactive (MapLibre) des fournisseurs autour de l'association. jsdom n'a pas WebGL : les tests remplacent `createReserveMap` et vérifient ce que la carte reçoit.

| Cas | Résultat attendu |
| --- | ---------------- |
| Cadrage | Centrée sur l'association, à l'échelle du rayon, déplaçable |
| Épingles | Une par fournisseur, nommée avec sa distance (« Cantine du lycée Ampère, 350 m ») |
| Compteurs | Nombre de fournisseurs et de lots |
| Fournisseur sélectionné | Le plus proche d'abord, puis celui touché sur la carte ; nombre de lots disponibles, lien `tel:` |
| « Voir les lots » | Mène à la fiche du fournisseur (`/association/suppliers/3`) |
| Précédent, suivant | Parcourent les fournisseurs (en boucle) et déplacent la carte |
| Zoom | Boutons « Zoomer » et « Dézoomer » |
| Aucun fournisseur | La carte reste affichée, avec « Aucun fournisseur n'a de lot disponible à moins de 10 km. » |

### `SupplierPage` — `src/features/association/supplier-page.tsx`

Fiche d'un fournisseur vue par une association (`/association/suppliers/$supplierId`), ouverte par « Voir les lots » sur la carte. Horloge figée au lundi 2 novembre 2026, 10:00 à Lyon ; la carte est remplacée comme dans `SuppliersMap`.

| Cas | Résultat attendu |
| --- | ---------------- |
| En-tête | Type, nom, adresse, téléphone ; retour vers les fournisseurs autour |
| Plan d'accès | Carte centrée sur l'association, épingle du fournisseur sélectionnée, distance (« 656 m ») et lien « Itinéraire » (Google Maps) |
| Repères | Nombre de lots, prochaine collecte (« en ce moment, jusqu'à 12:00 » si un créneau est ouvert), DLC la plus proche (« aujourd'hui ») |
| Ordre des lots | Collecte la plus proche d'abord, avec un badge « En ce moment », « Aujourd'hui » ou « Demain » |
| Lot en partie réservé | « 18 portions disponibles », « sur 30 », catégorie, conservation, « Divisible », créneau, DLC, allergènes en liste (« Lait », « Gluten ») |
| Lot indivisible, sans allergène | « À prendre en entier », « Aucun allergène déclaré » |
| Aucun lot | « Ce fournisseur n'a plus de lot disponible pour l'instant. », sans repères |

### `ReservationPage` — `src/features/association/reservation-page.tsx`

Page d'une collecte (`/association/reservations/{id}`), à ouvrir en allant chercher le lot.

| Cas | Résultat attendu |
| --- | ---------------- |
| Lot | Titre, quantité, conservation, « À consommer jusqu'au mer. 4 nov. » |
| Collecte à venir | Code en grand (« 482 913 ») et « Montrez ce code au fournisseur » |
| Où et quand | Heure de passage réservée, créneau du fournisseur (« entre 14:00 et 16:00 »), fournisseur et adresse |
| Itinéraire | Lien Google Maps vers la position du fournisseur, dans un nouvel onglet |
| Téléphone | Lien `tel:` |
| Retour | « Mes collectes » mène à `/association` |
| Collecte terminée | « Collectée le … », ni code ni itinéraire |

### `HistoryPage` — `src/features/association/history-page.tsx`

| Cas | Résultat attendu |
| --- | ---------------- |
| Liste | Réservations collectées seulement, groupées par mois (« Novembre 2026 »), la plus récente d'abord |
| Contenu | Lot, quantité, fournisseur, date de collecte |
| Bilan | Nombre de collectes et total par unité (« 20 portions », « 5,5 kg ») ; pas d'unité à zéro |
| Aucune | « Aucune collecte terminée pour l'instant. » |
| Retour | « Mon espace » mène à `/association` |

### `createLot`, `getLot` et `listMyLots` — `src/features/lots/lots-api.ts`

| Cas | Résultat attendu |
| --- | ---------------- |
| `createLot(lot)` | `POST /lots` avec le token et le lot en JSON, renvoie le lot créé |
| `getLot(41)` | `GET /lots/41`, avec ce qu'il reste du lot |
| `listMyLots()` | `GET /me/lots` |
| `listMyLots({ per_page: 100 })` | `GET /me/lots?per_page=100` |

### `lotSchema` — `src/features/lots/lot-schema.ts`

Règles de `LotCreate` dans le contrat et critères de l'US-02. L'horloge est figée au 2 novembre 2026, 10:00 à Lyon.

| Cas | Résultat attendu |
| --- | ---------------- |
| Formulaire valide | Corps de `POST /lots` : quantité en nombre, créneau en UTC (14:00 à Lyon → `13:00:00.000Z` en novembre) |
| Quantité « 3,5 » | `3.5` : la virgule est acceptée |
| Formulaire vide | Une erreur par champ obligatoire (titre, catégorie, quantité, unité, conservation, DLC, début et fin du créneau) |
| Valeurs par défaut | Lot divisible, aucun allergène |
| Titre de plus de 120 caractères | « Le titre doit contenir au plus 120 caractères. » |
| Quantité `0`, `-2`, `0,0` | « La quantité doit être supérieure à 0. » |
| Quantité « trente » | « Saisissez un nombre, par exemple 12 ou 3,5. » |
| Plus de 3 décimales, 10 chiffres avant la virgule | Refusées : l'API garde les quantités en `NUMERIC(12, 3)` |
| DLC passée | « La date limite de consommation est déjà passée. » ; aujourd'hui est accepté |
| Fin du créneau égale ou avant le début | « La fin du créneau doit être après son début. » |
| Fin du créneau après le jour de la DLC | Refusée ; 23:30 le jour de la DLC est accepté |
| Fin du créneau déjà passée | « La fin du créneau est déjà passée. » |

### Loaders de l'espace fournisseur — `src/features/supplier/supplier-loader.ts`

Même organisation que l'espace association : `routes/supplier/route.tsx` vérifie la session et le fournisseur avant les pages.

| Cas | Résultat attendu |
| --- | ---------------- |
| `loadSupplierAccount`, responsable d'un fournisseur | `GET /me`, renvoie le prénom et le fournisseur |
| `loadSupplierAccount`, compte sans fournisseur | Redirection vers `/` |
| Session expirée | « Votre session a expiré. Reconnectez-vous. », redirection vers `/login?role=supplier` |
| `loadSupplierLots` | `GET /me/lots?per_page=100`, renvoie les lots |
| `loadSupplierLot(41)` | `GET /lots/41` et `GET /lots/41/reservations`, en parallèle |

### `SupplierHome` — `src/features/supplier/supplier-home.tsx`

Accueil de l'espace fournisseur (`/supplier`).

| Cas | Résultat attendu |
| --- | ---------------- |
| Titre | « Mes lots », sous le nom du fournisseur et sa ville |
| « Publier un lot » | Mène à `/supplier/lots/new` |
| Liste « Mes lots » | Dans l'ordre de l'API (le plus récent d'abord), avec statut, quantité, créneau, DLC et conservation |
| Lot disponible en partie réservé | « 30 portions · reste 18 portions » |
| Lot réservé ou expiré | Statut « Réservé » ou « Expiré », sans quantité restante |
| « Voir les réservations » | Mène à la page du lot (`/supplier/lots/41`) ; « Voir le lot » quand rien n'en est réservé |
| Aucun lot | « Aucun lot publié pour l'instant. » et un lien « Publier votre premier lot » |

### `PublishLotPage` — `src/features/supplier/publish-lot-page.tsx`

Page `/supplier/lots/new` et son formulaire en deux étapes (`src/features/lots/lot-form.tsx`) : les denrées, puis la collecte. Les champs de date se remplissent avec `fireEvent.change` : un sélecteur de date natif ne se tape pas touche par touche.

| Cas | Résultat attendu |
| --- | ---------------- |
| Formulaire rempli | `POST /lots` avec `lotCreate`, message « « Hachis parmentier » est publié. », retour à `/supplier` |
| « Lot divisible » décoché | `divisible: false` envoyé ; la case est cochée par défaut |
| « Suivant » avec les denrées incomplètes | Une erreur sous chaque champ obligatoire de l'étape (titre, catégorie, quantité, unité, conservation), on reste sur « Les denrées » |
| Arrivée sur « La collecte » | Aucune erreur affichée avant « Publier le lot » |
| Collecte vide | Une erreur sous la DLC, le début et la fin du créneau, aucune requête |
| « Les denrées » depuis la collecte | Retour à l'étape 1, valeurs conservées |
| 422 | Liste des champs refusés avec leur libellé (« Fin du créneau : … ») |
| Serveur injoignable | Message de `NetworkError` |
| Session expirée | Message de session expirée, redirection vers `/login?role=supplier` |

### `listLotReservations` et `confirmReservation` — `src/features/supplier/supplier-api.ts`

| Cas | Résultat attendu |
| --- | ---------------- |
| `listLotReservations(41)` | `GET /lots/41/reservations` |
| `confirmReservation(3, { pickup_code: "482913" })` | `POST /reservations/3/confirm` avec ce corps |

### `pickupConfirmationSchema` — `src/features/supplier/pickup-confirmation-schema.ts`

| Cas | Résultat attendu |
| --- | ---------------- |
| « 482913 » | `{ pickup_code: "482913" }` |
| « 482 913 », comme l'association le voit | Espaces retirées : `"482913"` |
| Vide | « Saisissez le code de collecte. » |
| « 48291 », « 4829134 », « 48291a » | « Le code compte 6 chiffres. » |

### `SupplierLotPage` — `src/features/supplier/supplier-lot-page.tsx`

Page d'un lot du fournisseur (`/supplier/lots/$lotId`), où il confirme les remises (US-05). Horloge figée au mardi 3 novembre 2026, 14:20 à Lyon, pendant le créneau.

| Cas | Résultat attendu |
| --- | ---------------- |
| En-tête | Titre, créneau, « Réservé : 12 sur 30 portions », 2 à remettre, 1 remis, retour vers « Mes lots » |
| Listes | « À remettre » par heure de passage (14:30, puis 15:15), avec la quantité et le téléphone de l'association ; « Remis » avec l'heure de la remise, sans bouton |
| Bon code (« 482 913 ») | `POST /reservations/3/confirm` avec `{ pickup_code: "482913" }`, message « Remise confirmée : 8 portions pour Restos du Cœur Lyon 2. » |
| « Confirmer la remise » | Le champ du code reçoit le focus |
| Code vide, puis « 4829 » | « Saisissez le code de collecte. », puis « Le code compte 6 chiffres. », aucune requête |
| 422 (code incorrect) | « Code incorrect. Vérifiez-le avec l'association… », le code reste dans le champ |
| 429 (5 codes incorrects) | « Trop de codes incorrects : la remise est bloquée pendant 15 minutes au plus… » |
| 409 (déjà remis) | Le message du serveur, puis la page recharge les réservations |
| « Annuler » | Le champ se ferme, le bouton revient |
| Aucune réservation | « Aucune réservation pour l'instant. » ; lot expiré : « Ce lot n'a pas été réservé à temps. » |

### API admin — `src/features/admin/admin-api.ts`

| Cas | Résultat attendu |
| --- | ---------------- |
| `listPendingRegistrationRequests()` | `GET /admin/registration-requests?per_page=100` avec le token |
| `approveRegistrationRequest(31)` | `POST /admin/registration-requests/31/approve`, sans corps |
| `rejectRegistrationRequest(31)` | `POST /admin/registration-requests/31/reject` |

### Back-office simulé (MOCKED) — `src/features/admin/back-office-mock.ts`

Les routes US-08 du contrat complet ne sont pas servies par l'API : `createMockBackOffice(now)` les simule en mémoire. Chaque test crée sa propre instance.

| Cas | Résultat attendu |
| --- | ---------------- |
| Organisations | 9, triées par nom |
| Filtre par type, par statut | Seulement celles-là |
| Recherche « epicerie », « W751000022 », « 75019 » | Par nom (sans accents ni majuscules), n° RNA ou code postal |
| Recherche d'un seul caractère | Ignorée, comme dans le contrat |
| `getOrganization` | Avec ses membres ; 404 si elle n'existe pas |
| Suspension | Statut et motif enregistrés, lots disponibles retirés, réservations à venir annulées, lots collectés intacts ; 409 si déjà suspendue |
| Réactivation | Statut `active`, motif effacé ; 409 si déjà active |
| Instances | Indépendantes : une suspension dans l'une ne change pas l'autre |
| Lots par statut, retrait d'un lot | Le lot passe `withdrawn` et ses réservations à venir sont annulées ; 409 pour un lot collecté |
| Réservations par statut | Seulement celles-là |

### Loaders du back-office — `src/features/admin/admin-loader.ts`

| Cas | Résultat attendu |
| --- | ---------------- |
| `loadAdminAccount`, admin | Prénom, nom et e-mail |
| `loadAdminAccount`, autre compte | Redirection vers `/` |
| Session expirée | Message de session expirée, redirection vers `/login` sans `role` |
| `loadPendingRequests` | `GET /admin/registration-requests?per_page=100` |
| `requestsSearchSchema` | Garde le type, la recherche, l'ordre et la demande ouverte ; ignore les valeurs inconnues |

### `AdminLayout` — `src/features/admin/admin-layout.tsx`

| Cas | Résultat attendu |
| --- | ---------------- |
| Navigation « Back-office » | Vue d'ensemble, Demandes d'inscription avec le nombre en attente |
| Organisations, Lots, Réservations | Marquées « MOCKED », pas les demandes |
| Compte | Nom de l'admin ; « Se déconnecter » ramène à `/` et oublie les tokens |

### `OverviewPage` — `src/features/admin/overview-page.tsx`

Horloge figée au 2 décembre 2026, 10:00 à Paris.

| Cas | Résultat attendu |
| --- | ---------------- |
| Inscriptions | Demandes en attente, fournisseurs, associations, plus ancienne (« il y a 2 jours ») |
| À traiter en priorité | Les plus anciennes d'abord, chacune ouvre son détail (`?request=31`) |
| Aucune demande | « Aucune demande en attente. Tout est à jour. » |
| Activité de la plateforme | Marquée « MOCKED », avec ses chiffres |

### `RegistrationRequestsPage` — `src/features/admin/registration-requests-page.tsx`

| Cas | Résultat attendu |
| --- | ---------------- |
| Liste | Les plus anciennes d'abord, avec le type, la ville, le responsable et l'ancienneté |
| Filtres | « Toutes 3 », « Fournisseurs 2 », « Associations 1 » ; un seul type une fois filtré |
| Recherche | Dans le nom, l'e-mail, le SIRET ou n° RNA et l'adresse, sans accents ni majuscules ; la saisie met l'adresse à jour |
| « Plus récentes d'abord » | Ordre inversé |
| Aucun résultat, aucune demande | Message adapté |
| Aucune demande ouverte | « Sélectionnez une demande pour voir le détail. » |
| Demande ouverte | SIRET groupé, lien vers l'Annuaire des entreprises (fiche de l'établissement, ou recherche pour un n° RNA), adresse avec lien vers la carte, e-mail et téléphone cliquables |
| Accepter, puis confirmer | `POST …/31/approve`, message « Demande acceptée : … », la demande suivante s'ouvre |
| Refuser, puis confirmer | `POST …/31/reject`, message « Demande refusée : … » |
| Annuler | Aucune requête |
| 409 (déjà traitée) | Message du serveur, fenêtre fermée, liste rechargée |
| Serveur injoignable | L'erreur s'affiche dans la fenêtre, qui reste ouverte |

### Pages simulées (MOCKED) — `organizations-page.tsx`, `organization-page.tsx`, `lots-page.tsx`, `reservations-page.tsx`

Les données viennent de `createMockBackOffice` ; les actions espionnent `backOffice` (`vi.spyOn`).

| Cas | Résultat attendu |
| --- | ---------------- |
| Chaque page | Bandeau « Données simulées » et badge « MOCKED » |
| Organisations | Type et statut de chacune, lien vers sa fiche ; filtre de statut qui garde le type ; message si aucun résultat |
| Fiche d'une organisation | Membres avec leur rôle ; motif d'une suspension |
| Suspendre | Motif obligatoire (3 caractères au moins), puis `suspendOrganization(101, motif)` et message « (MOCKED) » |
| Réactiver | `reactivateOrganization(105)` après confirmation |
| Lots | Fournisseur, statut et quantité restante ; filtre par statut ; « Retirer » avec motif, absent pour un lot collecté |
| Réservations | Lot, association, fournisseur, quantité et statut ; filtre par statut |

### `SpaceLayout` — `src/components/space-layout.tsx`

| Cas | Résultat attendu |
| --- | ---------------- |
| Affichage | La page de l'espace sous l'en-tête |
| « Se déconnecter » | Tokens oubliés, retour à `/` |

### Formats — `src/lib/format.ts`

| Cas | Résultat attendu |
| --- | ---------------- |
| Distance de moins d'1 km | En mètres (« 350 m ») |
| Autre distance | En km, une décimale (« 4,3 km ») |
| Quantité | Unité en français (« 12 portions », « 3,5 kg », « 24 pièces ») ; singulier pour 1 |
| Date et heure | Heure de Lyon, quel que soit le fuseau de l'appareil (« mar. 3 nov. à 15:15 », heure d'été comprise) |
| Plage de passage | « mar. 3 nov., entre 14:00 et 16:00 » ; une seule heure si début = fin ; les deux jours si elle passe minuit |
| Date seule (DLC) | « mer. 4 nov. », sans décalage de fuseau |
| Mois | « Novembre 2026 », à l'heure de Lyon (le 31 octobre à 23:30 UTC est déjà en novembre) |
| Code de collecte | Deux groupes de trois chiffres (« 482 913 ») |
| Proximité d'un horaire | « aujourd'hui à 14:00 », « demain à 14:00 », sinon le jour ; selon le jour à Lyon (23:30 UTC est déjà demain) |
| Proximité d'une DLC | « aujourd'hui », « demain », sinon le jour |

### Distance et itinéraire — `src/lib/geo.ts`

| Cas | Résultat attendu |
| --- | ---------------- |
| `distanceKm` d'un lieu à lui-même | 0 |
| `distanceKm` de Paris à Lyon | 391,5 km à vol d'oiseau, dans les deux sens |
| `directionsUrl` | Lien d'itinéraire Google Maps vers le lieu |
| Ancienneté | « à l'instant », « il y a 30 minutes », « il y a 3 heures », « hier », « il y a 2 jours » |
| SIRET | Groupé en SIREN puis NIC (« 267 500 312 00017 ») ; un n° RNA tel quel |

### Heure de Lyon — `src/lib/local-time.ts`

Les dates tapées dans le formulaire sont lues à l'heure de Lyon, comme elles sont affichées.

| Cas | Résultat attendu |
| --- | ---------------- |
| `localToday()` à 23:30 UTC le 8 décembre | `2026-12-09` : il est déjà 00:30 à Lyon |
| `localDate(instant)` | Le jour de cet instant à Lyon |
| `daysFromToday(date)` | 0 aujourd'hui, 1 demain, -1 hier, à partir du jour à Lyon |
| `localDateTimeToIso("2026-12-08T14:00")` | `2026-12-08T13:00:00.000Z` (heure d'hiver) |
| `localDateTimeToIso("2026-07-01T14:00")` | `2026-07-01T12:00:00.000Z` (heure d'été) |
| Juste après le passage à l'heure d'été (29 mars 2026, 03:30) | `01:30:00.000Z` : le décalage de l'heure d'été est appliqué |

### `Hud` — `src/components/landing/hud.tsx`

| Cas | Résultat attendu |
| --- | ---------------- |
| Bouton « Rejoindre » | Mène à `/register` |
| Connecté | « Se déconnecter » remplace « Rejoindre » |
| « Se déconnecter » | `POST /auth/logout`, tokens oubliés, « Rejoindre » revient |
| Déconnexion refusée par l'API (token expiré) | La session locale se termine quand même |
| Double toucher sur « Se déconnecter » | Une seule requête |

### `Loader` — `src/components/loader.tsx`

| Cas | Résultat attendu |
| --- | ---------------- |
| Affichage | Élément `role="status"` nommé « Loading… », annoncé par les lecteurs d'écran |

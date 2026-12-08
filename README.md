# Gaspirator

[![CI](https://github.com/Nathanmar/gaspirator/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/Nathanmar/gaspirator/actions/workflows/ci.yml)

A Too Good To Go for donations: food **suppliers** (canteens, hospitals, supermarkets…) publish their surplus as lots, and **charities** book them and come to collect them.

Links: [GitHub Project](https://github.com/users/Nathanmar/projects/3) · [Notion](https://app.notion.com/p/Projet-409243b4cee0809bb06ee2814d7a2789)

## Stack

| Part                | Tech                                                                      | Path          |
| ------------------- | ------------------------------------------------------------------------- | ------------- |
| Web front end       | TanStack Router + Vite, Tailwind, daisyUI, Zustand, TanStack Form, GSAP   | `apps/web`    |
| Mobile app          | Expo (React Native), Expo Router                                          | `apps/mobile` |
| Back end            | Python FastAPI, Pydantic, JWT auth, Ruff, pytest, uv                      | `apps/server` |
| Database            | PostgreSQL 18                                                             | —             |
| Shared env / config | TypeScript packages                                                       | `packages/*`  |
| Tooling             | pnpm workspaces, Turborepo, Docker Compose, Dev Container, GitHub Actions | `.`           |

The project was generated with Better Fullstack; `bts.jsonc` describes the stack.

## Getting started

Requires [Docker](https://docs.docker.com/get-started/get-docker/) 27 or later, with Docker Compose v2 or later (tested with Docker 27.3.1 and Compose 5.6.1).

```sh
./scripts/start.sh
```

| What                         | Address                                                         |
| ---------------------------- | --------------------------------------------------------------- |
| Web app                      | `http://localhost:5173`                                         |
| API contract (Redoc)         | [`http://localhost:8081`](http://localhost:8081), built from [`openapi.yaml`](openapi.yaml) |
| API                          | `http://localhost:8000`, Swagger UI generated from the code at [`/docs`](http://localhost:8000/docs) |
| Prism (validation proxy)     | `http://localhost:4010`                                         |
| Mailpit (e-mails caught)     | `http://localhost:8025`, SMTP on `localhost:1025`               |
| PostgreSQL                   | `localhost:5432` (user `postgres`, password `postgres`, database `gaspirator`) |

The web app talks to the API through the Prism validation proxy (`VITE_API_URL` in `apps/web/.env`), which checks every exchange against `openapi.yaml`; contract violations are reported in the `sl-violations` response header. Mailpit catches every e-mail sent by the API and never delivers it to the real address.

A registration request sent without address gets the address of its SIRET or RNA number from the Sirene base, through the [API Recherche d'entreprises](https://recherche-entreprises.api.gouv.fr) (free, no key; associations with an RNA number only are not in it and must give their address). The address is then geocoded with the [Géoplateforme](https://data.geopf.fr/geocodage) of the IGN (free, no key). The API needs outbound internet access; override the services with `COMPANY_REGISTRY_URL`, `GEOCODING_URL` and `COMPANY_REGISTRY_TIMEOUT_SECONDS` (default 10 s), `GEOCODING_TIMEOUT_SECONDS` (default 5 s). The tests use fakes and never call them.

### Development data

The API fills an empty database with 10 suppliers and 5 associations around Paris, 30 lots (available, partly reserved, reserved, collected, expired) with their reservations, and 2 pending registration requests. It runs once: as soon as the seed admin exists, it is skipped. Lot dates are relative to the day of the seed; to start over, drop the volume with `docker compose down -v`.

Every account uses the password `gaspirator-dev`: `admin@example.org` (admin), the managers of the suppliers (e.g. `cantine.voltaire@example.org`) and of the associations (e.g. `solidarite.paris-est@example.org`); the full list is in `apps/server/src/app/seed.py`. The production image never seeds: `SEED_DEV_DATA` is false by default.

### Back-office

A new account stays `pending` until an admin approves it. Log in at `http://localhost:5173/login` with `admin@example.org` (password `gaspirator-dev`) to open the back-office (`/admin`):

- **Demandes d'inscription**: the pending requests, with what is needed to check each organization (SIRET or RNA number on the Annuaire des entreprises, address on a map). Accepting one creates the supplier or the association and activates the account; rejecting it closes the request. Either way, the applicant gets an e-mail (see it in Mailpit).
- **Organisations**, **Lots**, **Réservations**: marked **MOCKED**. Their routes are only in the full contract (`openapi.yml` on `feat/contract`, US-08) and the API does not serve them yet, so these pages show simulated data shaped like that contract (`apps/web/src/features/admin/back-office-mock.ts`).

Requests sent before the address lookup may have no position and cannot be approved: send them again.

## Tests and lint

Requires Node.js 24, [pnpm](https://pnpm.io) 10.19.0 and [uv](https://docs.astral.sh/uv/) 0.9.17 or later (the version of the server image) on the machine.

```sh
pnpm install
pnpm setup:server
```

| Command             | What it does        |
| ------------------- | ------------------- |
| `pnpm test`         | Web tests (Vitest)  |
| `pnpm test:server`  | API tests (pytest)  |
| `pnpm lint`         | Lint the web app (Biome) |
| `pnpm check:server` | Lint the API (Ruff) |

### The contract is enforced

Every request of the API tests goes through the Prism validation proxy, which checks it against `openapi.yaml`: any contract violation fails the `Test back / Server tests & contract (Python)` job. `main` requires that check, with `Lint` and `Test front`, before a pull request can be merged.

The front is held to the same contract: `pnpm check-types` generates TypeScript types from `openapi.yaml` (`openapi-typescript`) and fails if a type of the front no longer matches its schema (`apps/web/src/lib/contract-checks.ts`), which fails `Test front`. A front reading a field the contract does not have is caught there.

Proof: [#84](https://github.com/Nathanmar/gaspirator/pull/84) renamed `available_lots_count` to `lots_count` in the API without touching the contract. Prism reported the missing required property, 12 API tests failed and the merge was blocked. The pull request was closed without being merged.

![Pull request #84: required checks failing, merging blocked](docs/images/contract-proof.png)

## Versioning

Releases follow [Semantic Versioning](https://semver.org). When `develop` is merged into `main`, [git-cliff](https://git-cliff.org) (`cliff.toml`) computes the next version from the [Conventional Commits](https://www.conventionalcommits.org) since the last release:

| Commits since the last release          | Bump  | Example           |
| --------------------------------------- | ----- | ----------------- |
| `feat!:` or a `BREAKING CHANGE:` footer | major | `1.4.2` → `2.0.0` |
| `feat:`                                 | minor | `1.4.2` → `1.5.0` |
| `fix:` and the other types              | patch | `1.4.2` → `1.4.3` |

The first release is `v0.1.0`. Each release creates the `vX.Y.Z` tag, a GitHub Release with the changelog, and the Docker images `X.Y.Z`, `X.Y`, `sha-<commit>` and `latest` on GHCR. Preview the changelog with `pnpm changelog`; the commit rules are in [CONTRIBUTING.md](CONTRIBUTING.md#committing-changes).

Published images (every push on `main`, details in [docs/ci.md](docs/ci.md)):

| Image  | Package                                                                                                 | Pull                                                  |
| ------ | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Server | [ghcr.io/nathanmar/gaspirator-server](https://github.com/Nathanmar/gaspirator/pkgs/container/gaspirator-server) | `docker pull ghcr.io/nathanmar/gaspirator-server:latest` |
| Web    | [ghcr.io/nathanmar/gaspirator-web](https://github.com/Nathanmar/gaspirator/pkgs/container/gaspirator-web)       | `docker pull ghcr.io/nathanmar/gaspirator-web:latest`    |

## Backlog (MoSCoW)

| Issue                                                    | User story                                   | Priority | Client                   |
| -------------------------------------------------------- | -------------------------------------------- | -------- | ------------------------ |
| [#1](https://github.com/Nathanmar/gaspirator/issues/1)   | Sign up and log in via a request             | Must     | web, mobile, back-office |
| [#2](https://github.com/Nathanmar/gaspirator/issues/2)   | Publish a donation                           | Must     | web                      |
| [#3](https://github.com/Nathanmar/gaspirator/issues/3)   | Search for suppliers near me                 | Must     | mobile                   |
| [#4](https://github.com/Nathanmar/gaspirator/issues/4)   | Reserve a donation                           | Must     | mobile                   |
| [#5](https://github.com/Nathanmar/gaspirator/issues/5)   | Confirm receipt of a donation                | Must     | web                      |
| [#6](https://github.com/Nathanmar/gaspirator/issues/6)   | Manage my profile                            | Should   | web, mobile              |
| [#7](https://github.com/Nathanmar/gaspirator/issues/7)   | Manage roles and permissions (RBAC)          | Should   | web, mobile, back-office |
| [#8](https://github.com/Nathanmar/gaspirator/issues/8)   | Manage suppliers and charities (back office) | Should   | back-office              |
| [#9](https://github.com/Nathanmar/gaspirator/issues/9)   | View donation and reservation history        | Should   | web, mobile              |
| [#10](https://github.com/Nathanmar/gaspirator/issues/10) | Cancel a reservation                         | Should   | mobile                   |
| [#11](https://github.com/Nathanmar/gaspirator/issues/11) | Messaging                                    | Could    | web, mobile              |
| [#12](https://github.com/Nathanmar/gaspirator/issues/12) | Filter donations                             | Could    | mobile                   |
| [#13](https://github.com/Nathanmar/gaspirator/issues/13) | Export a donation summary                    | Could    | web                      |
| /                                                        | Internationalization                         | Won't    | /                        |
| /                                                        | Payment                                      | Won't    | /                        |
| /                                                        | Non-food products                            | Won't    | /                        |

## Dependency map

Each endpoint is listed next to the screens that call it. An endpoint can serve several screens, and a screen can call several endpoints. Back-office (BO) screens are part of the web front end.

| Endpoint                                         | Screens                                                                                | US           |
| ------------------------------------------------ | -------------------------------------------------------------------------------------- | ------------ |
| `POST /registration-requests`                    | Web · Registration request<br>Mobile · Registration request                            | US-01        |
| `GET /admin/registration-requests`               | BO · Registration requests                                                             | US-01        |
| `POST /admin/registration-requests/{id}/approve` | BO · Registration requests                                                             | US-01        |
| `POST /admin/registration-requests/{id}/reject`  | BO · Registration requests                                                             | US-01        |
| `POST /auth/login`                               | Web · Login<br>Mobile · Login                                                          | US-01        |
| `POST /auth/refresh`                             | _No screen_ (see below)                                                                | US-01        |
| `POST /auth/logout`                              | Web · Profile<br>Mobile · Profile                                                      | US-01        |
| `GET /me`                                        | Web · Login<br>Web · Profile<br>Mobile · Startup<br>Mobile · Login<br>Mobile · Profile | US-01, US-06 |
| `POST /donations`                                | Web · Publish a donation                                                               | US-02        |
| `GET /suppliers`                                 | Mobile · Supplier search                                                               | US-03, US-12 |
| `GET /suppliers/{id}`                            | Mobile · Supplier page                                                                 | US-03        |
| `GET /suppliers/{id}/donations`                  | Mobile · Supplier page                                                                 | US-03, US-12 |
| `GET /donations/{id}`                            | Mobile · Donation page<br>Web · Donation details                                       | US-03, US-04 |
| `POST /donations/{id}/reservations`              | Mobile · Reserve a donation                                                            | US-04        |
| `GET /me/reservations`                           | Mobile · My reservations<br>Mobile · History                                           | US-04, US-09 |
| `GET /reservations/{id}`                         | Mobile · Pickup code                                                                   | US-04        |
| `GET /me/donations`                              | Web · My donations<br>Web · History                                                    | US-04, US-09 |
| `GET /donations/{id}/reservations`               | Web · Donation details<br>Web · History                                                | US-04, US-09 |
| `POST /reservations/{id}/confirm`                | Web · Pickup code entry                                                                | US-05        |
| `PATCH /me`                                      | Web · Profile<br>Mobile · Profile                                                      | US-06        |
| `PUT /me/password`                               | Web · Profile<br>Mobile · Profile                                                      | US-06        |
| `GET /me/organization`                           | Web · Profile<br>Mobile · Profile                                                      | US-06        |
| `PATCH /me/organization`                         | Web · Profile<br>Mobile · Profile                                                      | US-06        |
| `GET /me/organization/members`                   | Web · Members<br>Mobile · Members                                                      | US-07        |
| `POST /me/organization/invitations`              | Web · Members<br>Mobile · Members                                                      | US-07        |
| `POST /invitations/{token}/accept`               | Web · Accept an invitation<br>Mobile · Accept an invitation                            | US-07        |
| `PATCH /me/organization/members/{userId}`        | Web · Members<br>Mobile · Members                                                      | US-07        |
| `DELETE /me/organization/members/{userId}`       | Web · Members<br>Mobile · Members                                                      | US-07        |
| `GET /admin/organizations`                       | BO · Organizations                                                                     | US-08        |
| `GET /admin/organizations/{id}`                  | BO · Organization page                                                                 | US-08        |
| `PATCH /admin/organizations/{id}`                | BO · Organization page                                                                 | US-08        |
| `POST /admin/organizations/{id}/suspend`         | BO · Organization page                                                                 | US-08        |
| `POST /admin/organizations/{id}/reactivate`      | BO · Organization page                                                                 | US-08        |
| `GET /admin/donations`                           | BO · Donations                                                                         | US-08        |
| `POST /admin/donations/{id}/withdraw`            | BO · Donations                                                                         | US-08        |
| `GET /admin/reservations`                        | BO · Reservations                                                                      | US-08        |
| `POST /reservations/{id}/cancel`                 | Mobile · My reservations                                                               | US-10        |
| `GET /reservations/{id}/messages`                | Web · Messaging<br>Mobile · Messaging                                                  | US-11        |
| `POST /reservations/{id}/messages`               | Web · Messaging<br>Mobile · Messaging                                                  | US-11        |
| `GET /reservations/{id}/messages/stream`         | Web · Messaging<br>Mobile · Messaging                                                  | US-11        |
| `POST /me/exports`                               | Web · Export                                                                           | US-13        |
| `GET /me/exports/{id}`                           | Web · Export                                                                           | US-13        |
| `GET /me/exports/{id}/file`                      | Web · Export                                                                           | US-13        |

#### Endpoint without a screen

- **`POST /auth/refresh`**: no screen calls it directly. When the access token expires, the web and mobile HTTP clients call this endpoint automatically, then replay the request that failed. The user sees nothing.

#### Screens without an endpoint

- **Web · Request sent** and **Mobile · Request sent**: confirmation page shown after the registration request is submitted. It reuses the response from `POST /registration-requests`. The organization doesn't have an account yet, so there is nothing else to load.
- **Mobile · Filters** (US-12): the screen only builds the search parameters, then the "Supplier search" screen calls `GET /suppliers` again with those parameters. The available options (categories, allergens, supplier types) are fixed lists defined in the contract, not data to load.

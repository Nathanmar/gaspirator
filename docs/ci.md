# CI

Deux pipelines d'entrée, qui appellent des templates réutilisables :

| Pipeline | Déclenchement | Rôle |
|----------|---------------|------|
| [`ci.yml`](../.github/workflows/ci.yml) | `push` et `pull_request` sur `develop` | Vérifier chaque PR, seulement sur les parties modifiées |
| [`release.yml`](../.github/workflows/release.yml) | `pull_request` et `push` sur `main` | PR de release : tout revérifier. Merge : publier les images et la release |

Templates (`workflow_call`) : [`webci.yml`](../.github/workflows/webci.yml), [`serverci.yml`](../.github/workflows/serverci.yml), [`imageci.yml`](../.github/workflows/imageci.yml), [`codeql.yml`](../.github/workflows/codeql.yml).

« Bloquant » veut dire ici : le job finit en rouge. Empêcher le merge dépend en plus des required checks réglés dans la protection de branche sur GitHub.

## `ci.yml` (PR et push sur `develop`)

Le job `changes` (`dorny/paths-filter`) regarde les fichiers modifiés et ne lance que ce qui est concerné. Un job sauté compte comme réussi.

| Filtre | Fichiers |
|--------|----------|
| `web` | `apps/web/**`, `packages/**`, `openapi.yaml`, fichiers racine du workspace JS (`package.json`, `pnpm-lock.yaml`, `turbo.json`, `biome.json`…), `.github/workflows/**` |
| `server` | `apps/server/**`, `openapi.yaml`, `.github/workflows/**` |
| `workflows` | `.github/workflows/**` |

| Job | Lancé si | Ce qu'il fait | Bloquant |
|-----|----------|---------------|----------|
| Web › `Lint, Type Check & Build` | `web` | `pnpm install --frozen-lockfile`, Biome sur les fichiers modifiés depuis `origin/develop`, `check-types`, `pnpm test` (Vitest), `build` | Oui |
| Web › `CVE audit (web / TanStack)` | `web` | `pnpm audit --audit-level high` sur tout `pnpm-lock.yaml` | Oui, dès une CVE high ou critical |
| Server › `Server lint & tests (Python)` | `server` | `uv sync --frozen`, Ruff, `alembic upgrade head` + `alembic check` (migrations à jour avec les modèles), pytest sur un Postgres 18 (avec le proxy Prism, d'où Node 24) | Oui |
| Server › `CVE audit (server / Python)` | `server` | `pip-audit` sur les dépendances de prod (`uv export --no-dev`), puis [`pip_audit_gate.py`](../.github/scripts/pip_audit_gate.py) lit la sévérité GHSA sur OSV | Oui, dès une CVE high ou critical (sévérité introuvable = critical) |
| `Image web` / `Image server` | `web` / `server` | Build Docker (cache GHA), scan Trivy du tarball, rapport dans le résumé du job. Aucun push | Oui, dès une CVE high ou critical **qui a un correctif** (`ignore-unfixed`) |
| `CodeQL JS/TS` / `Python` / `Actions` | `web` / `server` / `workflows` | Analyse statique, résultats dans l'onglet Security | Non : le job reste vert même avec des alertes |
| `Dependency review` | Toute PR | Signale les dépendances ajoutées ou modifiées avec des CVE connues | Non (`continue-on-error: true`) |

À savoir :

- **Biome** ne vérifie que les fichiers modifiés depuis `origin/develop`. Sur un push direct sur `develop`, il n'y a donc presque rien à vérifier.
- **`apps/mobile` n'est vérifié par aucun job** : le filtre `mobile` existe mais aucun job ne l'utilise, et une PR qui ne touche que le mobile ne lance rien.

## `release.yml` (PR et merge sur `main`)

PR `develop` → `main` : tout tourne, sans filtre de chemins.

| Job | Ce qu'il fait | Bloquant |
|-----|---------------|----------|
| `Web` | Comme ci-dessus, sans Biome (`skipBiome`) | Oui |
| `Server` | Comme ci-dessus | Oui |
| `Image web` / `Image server` | Build + scan Trivy, sans push | Oui |
| `CodeQL` | Les trois langages | Non |

Merge sur `main` (push) :

1. `Next version` : git-cliff calcule la version suivante à partir des Conventional Commits. Aucun commit publiable depuis la dernière release : version vide, rien n'est publié.
2. `Image web` / `Image server` : rebuild, scan Trivy, puis push sur GHCR (`X.Y.Z`, `X.Y`, `sha-<commit>`, `latest`) seulement si le scan passe.
3. `GitHub Release` : tag `vX.Y.Z` et release avec le changelog. Tourne en dernier, pour qu'une release n'existe jamais sans ses images.
4. `CodeQL` : non bloquant.

## Ignorer une CVE

- Web : `auditConfig.ignoreGhsas` dans `pnpm-workspace.yaml`.
- Python : `--ignore-vuln <ID>` sur la commande `pip-audit` de `serverci.yml`.
- Images : mettre à jour l'image de base ou le paquet (`apk`/`apt upgrade` dans les Dockerfiles).

## Pinning de Trivy

`aquasecurity/trivy-action` est épinglé en `0.35.0` et Trivy en `v0.76.2` (release immuable). En mars 2026, une attaque supply chain (CVE-2026-33634) a réécrit presque tous les tags de `trivy-action` et publié un binaire Trivy `v0.69.4` malveillant. `0.35.0` est le seul tag qui n'a pas été touché. Ne pas passer sur un tag flottant sans avoir vérifié avant ; pour aller plus loin, épingler sur un SHA de commit.

## Lancer les vérifications en local

```bash
pnpm install --frozen-lockfile && pnpm exec biome ci && pnpm run check-types && pnpm test && pnpm run build
```

```bash
pnpm audit --audit-level high
```

```bash
cd apps/server && uv sync --frozen --extra dev && uv run --frozen ruff check . && uv run --frozen pytest
```

```bash
cd apps/server && uv export --frozen --no-dev --no-hashes --no-emit-project -o /tmp/req.txt && uvx pip-audit -r /tmp/req.txt --no-deps --disable-pip
```

```bash
docker compose build && for i in frontend backend; do trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 gaspirator-$i; done
```

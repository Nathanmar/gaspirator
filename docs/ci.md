# CI

Deux pipelines d'entrée, qui appellent des templates réutilisables :

| Pipeline | Déclenchement | Rôle |
|----------|---------------|------|
| [`ci.yml`](../.github/workflows/ci.yml) | `push` et `pull_request` sur `develop` | Vérifier chaque PR, seulement sur les parties modifiées |
| [`release.yml`](../.github/workflows/release.yml) | `pull_request` et `push` sur `main` | PR de release : tout revérifier. Merge : publier les images et la release |

Templates (`workflow_call`) : [`lintci.yml`](../.github/workflows/lintci.yml), [`webci.yml`](../.github/workflows/webci.yml), [`serverci.yml`](../.github/workflows/serverci.yml), [`imageci.yml`](../.github/workflows/imageci.yml), [`codeql.yml`](../.github/workflows/codeql.yml).

## Chaîne des jobs

Les deux pipelines enchaînent les mêmes jobs avec `needs` :

```
lint ──┬── test-front ──┬── build-web
       └── test-back  ──┴── build-server
```

| Job | Template | Ce qu'il fait |
|-----|----------|---------------|
| `Lint` | `lintci.yml` | Contrat (`redocly lint openapi.yaml`, règles dans [`redocly.yaml`](../redocly.yaml)), Biome (web), Ruff (server) |
| `Test front` | `webci.yml` | `check-types`, Vitest, build Vite ; audit CVE `pnpm audit` |
| `Test back` | `serverci.yml` | `alembic check` et pytest sur Postgres ; audit CVE `pip-audit`. **Contient le test de contrat** : chaque requête des tests passe par le proxy Prism, qui la valide avec sa réponse contre `openapi.yaml` (voir [decisions.md](decisions.md)) |
| `Build web` / `Build server` | `imageci.yml` | Build de l'image Docker, scan Trivy, push GHCR seulement au merge sur `main` |

Il n'y a pas de job `contract` séparé : le test de contrat tourne dans `Test back`, donc les builds attendent `[test-front, test-back]`. Un test sauté (partie non modifiée) ne bloque pas le build, un test en échec si. CodeQL et `Dependency review` restent en dehors de la chaîne.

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
| `Lint` | Toujours | Redocly sur `openapi.yaml`, Biome sur les fichiers modifiés depuis `origin/develop`, Ruff | Oui, et rien d'autre de la chaîne ne tourne |
| Test front › `Type Check, Tests & Build` | `web` | `pnpm install --frozen-lockfile`, `check-types` (régénère les types du contrat depuis `openapi.yaml` et vérifie que ceux du front y correspondent, voir `apps/web/src/lib/contract-checks.ts`), `pnpm test` (Vitest), `build` | Oui |
| Test front › `CVE audit (web / TanStack)` | `web` | `pnpm audit --audit-level high` sur tout `pnpm-lock.yaml` | Oui, dès une CVE high ou critical |
| Test back › `Server tests & contract (Python)` | `server` | `uv sync --frozen`, `alembic upgrade head` + `alembic check` (migrations à jour avec les modèles), pytest sur un Postgres 18 (avec le proxy Prism, d'où Node 24) | Oui |
| Test back › `CVE audit (server / Python)` | `server` | `pip-audit` sur les dépendances de prod (`uv export --no-dev`), puis [`pip_audit_gate.py`](../.github/scripts/pip_audit_gate.py) lit la sévérité GHSA sur OSV | Oui, dès une CVE high ou critical (sévérité introuvable = critical) |
| `Build web` / `Build server` | `web` / `server`, après les tests | Build Docker (cache GHA), scan Trivy du tarball, rapport dans le résumé du job. Aucun push | Oui, dès une CVE high ou critical **qui a un correctif** (`ignore-unfixed`) |
| `CodeQL JS/TS` / `Python` / `Actions` | `web` / `server` / `workflows` | Analyse statique, résultats dans l'onglet Security | Non : le job reste vert même avec des alertes |
| `Dependency review` | Toute PR | Signale les dépendances ajoutées ou modifiées avec des CVE connues | Non (`continue-on-error: true`) |

À savoir :

- **Biome** ne vérifie que les fichiers modifiés depuis `origin/develop`. Sur un push direct sur `develop`, il n'y a donc presque rien à vérifier.
- **`apps/mobile` n'est vérifié par aucun job** : le filtre `mobile` existe mais aucun job ne l'utilise, et une PR qui ne touche que le mobile ne lance rien.

## `release.yml` (PR et merge sur `main`)

PR `develop` → `main` : toute la chaîne tourne, sans filtre de chemins.

| Job | Ce qu'il fait | Bloquant |
|-----|---------------|----------|
| `Lint` | Comme ci-dessus, sans Biome (`skipBiome`) | Oui |
| `Test front` / `Test back` | Comme ci-dessus | Oui |
| `Build web` / `Build server` | Build + scan Trivy, sans push | Oui |
| `CodeQL` | Les trois langages | Non |

Merge sur `main` (push) :

1. `Next version` : git-cliff calcule la version suivante à partir des Conventional Commits. Aucun commit publiable depuis la dernière release : version vide, rien n'est publié.
2. `Build web` / `Build server` : rebuild, scan Trivy, puis push sur GHCR (`X.Y.Z`, `X.Y`, `sha-<commit>`, `latest`) seulement si le scan passe.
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
npx @redocly/cli@2.87.0 lint openapi.yaml
```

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

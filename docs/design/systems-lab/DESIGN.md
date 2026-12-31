# Systems Lab — Design & Architecture

Systems Lab (`/lab/`) is a static suite of Drupal 11 simulation games for the **Acquia Certified Developer** exam. Instead of trivia wrappers, each lab models a real Drupal 11 subsystem with a deterministic rule engine so the player practices the underlying engineering skill directly.

## Core Loop

Every level follows a five-step scientific workflow:

1. **Brief** — Action-oriented engineering objective and environment constraints.
2. **Build** — Configure the real Drupal artifacts (cache metadata, access hooks, Twig filenames, entity schemas, deploy steps, DI wiring, Views joins, security defenses, storage layers). Click-to-place and keyboard controls are first-class alongside drag-and-drop.
3. **Predict** — Commit a hypothesis about what your own build will do before running the simulation.
4. **Run** — Execute the rule engine against realistic traffic, edits, attack payloads, or deploy steps. Failures show real consequences (stale blocks, leaked data, broken deploys) and require a diagnosis before retrying, blocking brute-force guessing.
5. **Debrief** — Side-by-side comparison against the reference setup, the verified Drupal 11 rule, an explicit note on where the simulation simplifies Drupal, and an unseen exam-style question tied to spaced mastery.

## Visual System

- **Flat dark schematic** on `#08121f` with subtle 20px dot grid, `Sora` UI typography and `IBM Plex Mono` for real Drupal identifiers.
- **Outcome colors** (green `#4fd69a`, amber `#f5b942`, red `#ff7a88`) are reserved strictly for simulation outcomes and always paired with an icon and a word.
- **Metadata shapes** distinguish concepts without relying on color alone: cache tags (left-rounded tag pill), contexts (full capsule), max-age (crisp square badge).
- Reference gallery: [`systems-lab-visuals.html`](systems-lab-visuals.html) and [`mockups/`](mockups/).

## Games & Exam Blueprint Coverage

| Lab | Blueprint Domain | Core Mechanic |
| --- | --- | --- |
| Cache Lab | Back End (35%) | Cache tags, contexts, max-age, bubbling, invalidation & hit-rate simulation |
| Access Gate | Back End (35%) | Permissions + `hook_entity_access` `orIf`/`andIf` matrix (`forbidden > allowed > neutral`) |
| Template Target | Front End (25%) | Drupal 11 core Twig theme suggestion specificity matching |
| Model Works | Site Building (30%) | Bundles, field types, references, cardinality & Phase 2 change requests |
| Release Train | Back End (35%) | `drush deploy` ordering (`updatedb → config:import → cache:rebuild → deploy:hook`) & failure diagnosis |
| On-Call | Mixed / Back End | Incident triage where Xdebug reveals clues and `drush cr` only masks missing tags |
| Views Query Bench | Site Building (30%) | Relationships, contextual filters, distinct/aggregation & join behavior |
| Service Wire | Back End (35%) | DI container wiring, `autowire`, event subscriber priorities & Drupal 11 `#[Hook]` ordering |
| Security Shield | Front End / Back End | Live XSS, SQLi, and CSRF payload harness against Twig/Render/DB/Route defenses |
| Storage Router | Fundamentals (10%) / Site Building | Config vs State vs Content vs TempStore vs Cache across multi-env deploys & Recipes |

## Verified Drupal 11 Rules

- **`drush deploy` order** ([Drush Deploy Docs](https://www.drush.org/latest/deploycommand/)): `updatedb` (`hook_update_N` then `hook_post_update_NAME`) → `config:import` → `cache:rebuild` → `deploy:hook` (`hook_deploy_NAME`).
- **Twig suggestion order** ([Drupal.org Twig Naming](https://www.drupal.org/docs/develop/theming-drupal/twig-in-drupal/twig-template-naming-conventions)): underscores in machine names become hyphens; internal paths (not aliases) drive `page--*` suggestions; node specificity runs `node--id--view-mode` → `node--id` → `node--type--view-mode` → `node--type` → `node--view-mode` → `node`.
- **`AccessResult` algebra** ([api.drupal.org 11.x](https://api.drupal.org/api/drupal/core%21lib%21Drupal%21Core%21Access%21AccessResult.php/function/AccessResult%3A%3AorIf/11.x)): `orIf()` follows `forbidden > allowed > neutral`; `andIf()` requires all `allowed` and propagates `forbidden`.
- **Cacheability bubbling** ([Drupal.org Render Cacheability](https://www.drupal.org/docs/drupal-apis/render-api/cacheability-of-render-arrays)): tags and contexts union upward; `max-age` bubbles as the minimum (treating `-1` as permanent/infinity and `0` as uncacheable).

## Mastery & Data-Driven Levels

- `lab/lab-mastery.js` reuses the 1/3/7-day spaced repetition and XP model from `games/mastery.js` under its own namespaced `localStorage` key (`acquia-systems-lab-mastery`) so existing Arcade progress and Quiz readiness are never altered.
- All levels live as plain JS data modules under `lab/data/` (`levels-core.js` and `levels-extra.js`) so new scenarios can be added without modifying engine code.

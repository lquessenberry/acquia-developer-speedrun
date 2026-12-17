# Acquia Certified Developer Speedrun Study Guide

Progressive project-based preparation for the **Acquia Certified Developer** exam (Drupal 10/11).

Build a real **Community Events Portal** with Drupal 11 + DDEV while practicing the exact scenario-style skills the exam tests.

**[Open the interactive slideshow](https://lquessenberry.github.io/acquia-developer-speedrun/slides/)** — keyboard navigation, domain quizzes, copyable DDEV commands, and a checklist that saves in your browser.

**[Open the practice quiz](https://lquessenberry.github.io/acquia-developer-speedrun/quiz/)** — 217 questions from free public mocks, blueprint 60-question sets, study or exam mode.

## Exam Domains
- Fundamentals (HTML/CSS, JS, Git) — 10%
- Site Building — 30%
- Theming — 25%
- Backend Coding — 35%

## How to use this guide
Each section includes:
- The exam scenario you’re practicing
- Exact DDEV / Drush commands
- What you should see in the UI
- A quick self-check

### Quick start
```bash
mkdir community-events && cd community-events
ddev config --project-type=drupal11 --docroot=web --php-version=8.3
ddev start
ddev composer create-project drupal/recommended-project:^11
ddev composer require drush/drush
ddev drush site:install --account-name=admin --account-pass=admin -y
ddev launch $(ddev drush uli)
```

Then follow the phases:
1. **Site Building** — Content types, fields, taxonomy, Views, config management
2. **Theming** — Custom theme, Twig overrides, preprocess, libraries
3. **Backend** — Custom module, Block plugin with DI, services, tests

## Speedrun checklist
- [ ] Clean Drupal 11 install with DDEV
- [ ] Event content type + fields + display modes
- [ ] Taxonomy + Views page/block
- [ ] Config export/import (`drush cex` / `cim`)
- [ ] Custom theme + Twig node override
- [ ] Preprocess + libraries.yml
- [ ] Custom module with Block plugin (DI)
- [ ] Service extraction + simple test

When you can rebuild the custom block + Twig override from memory in under 30 minutes, schedule the exam.

## Official resources
- [Acquia Certified Drupal Developer study guide](https://docs.acquia.com/acquia-academy/acquia-certified-drupal-developer)
- [Drupal Certification Track](https://www.acquia.com/support/training-certification/acquia-certification/drupal-certification-track)

Good luck on the speedrun!

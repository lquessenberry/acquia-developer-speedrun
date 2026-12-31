# Acquia Certified Developer Speedrun Study Guide

Progressive project-based preparation for the **Acquia Certified Developer** exam (Drupal 10/11).

Build a real **Community Events Portal** with Drupal 11 + DDEV while practicing the exact scenario-style skills the exam tests.

**[Open the Systems Lab](https://lquessenberry.github.io/acquia-developer-speedrun/lab/)** — 10 playable Drupal 11 simulation labs (46 levels) with real rule engines for caching, access, Twig suggestions, content modeling, `drush deploy`, on-call triage, Views, DI/hooks, security, and storage.

**[Open the study arcade](https://lquessenberry.github.io/acquia-developer-speedrun/games/)** — Jeopardy, Wheel of Fortune, Hangman, Trivial Pursuit, and an Anticipation-style board, all using the same question bank.

**[Open the interactive slideshow](https://lquessenberry.github.io/acquia-developer-speedrun/slides/)** — keyboard navigation, domain quizzes, copyable DDEV commands, and a checklist that saves in your browser.

**[Open the practice quiz](https://lquessenberry.github.io/acquia-developer-speedrun/quiz/)** — 483 questions from free public mocks, original Drupal 11 deltas, and hard drills, timed blueprint exams, Twig, PHP and Drupal 11 syntax-trap drills, and study or exam mode.

**[Open the syntax-trap cheat sheets](https://lquessenberry.github.io/acquia-developer-speedrun/cheat-sheets/)** — side-by-side Twig and PHP look-alikes and a Drupal 11 quick reference.

## Practice quiz

The quiz has 483 questions: 60 beginner, 224 intermediate and 199 expert.

| Mode | Questions | Behavior |
| --- | --- | --- |
| Blueprint mock | 60 | Weighted by exam domain; 90 minutes, exam mode |
| Hard Blueprint Mock | 60 | Weighted by exam domain; intermediate and expert only; 90 minutes |
| Twig + PHP Gauntlet | 60 | Intermediate and expert front-end and back-end questions; 90 minutes |
| Twig Syntax Traps | 30 | Look-alike Twig choices |
| PHP & Backend Traps | 33 | Look-alike PHP and Drupal API choices |
| Drupal 11 Deltas | 18 | Hard-drill changes and features in Drupal 11 |
| Original Drupal 11 deltas | 60 | Original D11-only mock (PHP 8.3, Symfony 7, recipes, SDC, attributes, OO hooks); study or 90-minute exam |
| Hard Mode Speed Run / Boss Rush | 30 | 45 seconds per question, streak tracking, no going back |
| Wassim beginner, intermediate, expert | 60 each | The original mock exams |
| Custom set | Your choice | Filter by level and domain, including **Hard drills only** (81 questions) |

Exam mode hides question details and feedback until you submit. Flag questions, review answered and unanswered ones, then get your result against the 65% pass mark with a breakdown by domain.

### Question sources

- [Wassim Ben Sassi Mock Exams](https://wassimbensassi.com/mock-exam/): 180 questions.
- [OpenExamPrep](https://open-exam-prep.com/exams/technology/acquia): 37 free sample questions.
- [jimz0rRW/drupal-11-mock-exams](https://github.com/jimz0rRW/drupal-11-mock-exams): 125 questions (71 front end, 54 developer and back end), used under the [MIT License](quiz/LICENSE-jimz0rRW-drupal-11-mock-exams.txt). Some questions and answer options were adapted, and option order was shuffled.
- Original Drupal 11 deltas: 60 questions (`int-165`–`int-224`, tag `drupal11-delta`).
- Original hard drills: 81 questions.

Independent preparation material; not affiliated with Acquia.

To run the site locally:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/games/ for the arcade, or http://localhost:8000/quiz/ for the classic quiz.


## Systems Lab

Ten playable Drupal 11 simulation games (`/lab/`, 46 data-driven levels) where every level runs **Brief → Build → Predict → Run → Debrief**, blocks brute-force retries with failure diagnosis, and ends with an unseen exam-style check using its own namespaced mastery store (`acquia-systems-lab-mastery`):

| Lab | Domain | Levels | What you simulate |
| --- | --- | --- | --- |
| Cache Lab | Back End (35%) | 5 | Cache tags, contexts, max-age, bubbling, invalidation, hit rate |
| Access Gate | Back End (35%) | 5 | Permissions + `hook_entity_access` `orIf`/`andIf` (`forbidden > allowed > neutral`) |
| Template Target | Front End (25%) | 5 | Drupal 11 core Twig theme suggestion specificity matching |
| Model Works | Site Building (30%) | 5 | Bundles, entity references, Media, Taxonomy, View Modes & cardinality |
| Release Train | Back End (35%) | 5 | `drush deploy` order (`updatedb → config:import → cache:rebuild → deploy:hook`) & failure logs |
| On-Call | Mixed / Back End | 5 | Production incident triage where Xdebug reveals clues & `drush cr` only masks missing tags |
| Views Query Bench | Site Building (30%) | 4 | Relationships (LEFT vs INNER JOIN), contextual filters & Distinct deduplication |
| Service Wire | Back End (35%) | 4 | `*.services.yml` DI, `autowire`, EventSubscriber priorities & Drupal 11 `#[Hook]` ordering |
| Security Shield | Front End / Back End | 4 | Live XSS, SQLi & CSRF payload harness against Twig, Database API, `t()`, and `_csrf_token` |
| Storage Router | Fundamentals (10%) / Site Building | 4 | Config vs State vs Content vs TempStore vs Cache, Recipes, Git & CSS specificity |

Design gallery, mockups, and architecture notes live in [`docs/design/systems-lab/`](docs/design/systems-lab/DESIGN.md). Run the automated engine test suite with `node lab/test-engines.mjs`.

## Study arcade

Five living-room trivia games on the exam bank (unofficial homages, not affiliated with those shows):

| Game | How it uses the bank |
| --- | --- |
| Jeopardy | 4 domain categories × $200–$1000, then a Final wager |
| Wheel of Fortune | Short correct answers as puzzles; spin, consonants, $250 vowels |
| Hangman | Same phrase pool; six misses; the exam question is the clue |
| Trivial Pursuit | 24-space board, four domain wedges, championship clue |
| Anticipation | Spinner + colored track; the answer draws itself while you interrupt with A–D |

### Mastery (spacing, readiness, XP)

Cabinets only help if they get you to recall. The hub tracks that:

- **Due today** brings items back after one day, then three days, then a week. An immediate rematch does not count as remembering it later.
- **Readiness** stays hidden until 20 first unaided attempts and about 8% of the bank. It weights those first unseen attempts, delayed recall, and coverage. Letter-by-letter or other aided solves do not fill that first-attempt slot.
- **XP and domain ranks** pay for first unaided hits (15), delayed recall (25), and recovering an old miss (40). Early rematches are 2 XP. Aided solves are 3 XP and do not advance the interval.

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

#!/usr/bin/env node
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

const coreEngines = require("./engines/core-engines.js");
const extraEngines = require("./engines/extra-engines.js");
const coreA = require("./data/levels-core-a.js");
const coreB = require("./data/levels-core-b.js");
const extra = require("./data/levels-extra.js");

const engines = Object.assign({}, coreEngines, extraEngines);
const allLevels = [...coreA, ...coreB, ...extra];

let failures = 0;
let passedRefs = 0;
let passedWrongs = 0;
const byGame = {};

for (const lv of allLevels) {
  byGame[lv.game] = (byGame[lv.game] || 0) + 1;
  const fn = engines[lv.game];
  if (typeof fn !== "function") {
    console.error(`[FAIL] Missing engine for ${lv.id} (${lv.game})`);
    failures++;
    continue;
  }

  // 1. Reference solution must PASS
  const refRes = fn(lv, lv.referenceSolution);
  if (!refRes.passed || refRes.outcome !== "PASS") {
    console.error(`[FAIL] ${lv.id} referenceSolution did NOT pass: outcome=${refRes.outcome} summary="${refRes.summary}"`);
    failures++;
  } else {
    passedRefs++;
  }

  // 2. Every wrongSetup must FAIL with expected outcome
  if (!lv.wrongSetups || lv.wrongSetups.length === 0) {
    console.error(`[FAIL] ${lv.id} has no wrongSetups`);
    failures++;
  } else {
    for (const ws of lv.wrongSetups) {
      const wr = fn(lv, ws.state);
      if (wr.passed) {
        console.error(`[FAIL] ${lv.id} wrongSetup "${ws.name}" unexpectedly PASSED!`);
        failures++;
      } else if (ws.expectOutcome && wr.outcome !== ws.expectOutcome) {
        console.error(`[FAIL] ${lv.id} wrongSetup "${ws.name}" got outcome=${wr.outcome}, expected ${ws.expectOutcome}`);
        failures++;
      } else {
        passedWrongs++;
      }
    }
  }

  // 3. Validate debrief examQuestion & predictions
  const q = lv.debrief?.examQuestion;
  if (!q || !q.prompt || !Array.isArray(q.choices) || q.choices.length < 4 || typeof q.answer !== "number") {
    console.error(`[FAIL] ${lv.id} invalid debrief examQuestion`);
    failures++;
  }
  if (!Array.isArray(lv.predictions) || lv.predictions.length < 2) {
    console.error(`[FAIL] ${lv.id} missing predictions`);
    failures++;
  }
  if (!Array.isArray(lv.failureDiagnoses) || lv.failureDiagnoses.length < 1) {
    console.error(`[FAIL] ${lv.id} missing failureDiagnoses`);
    failures++;
  }
}

console.log("=== Systems Lab Engine Verification ===");
console.log(`Total games: ${Object.keys(byGame).length}`);
console.log(`Total levels: ${allLevels.length}`);
for (const [g, count] of Object.entries(byGame)) {
  console.log(`  - ${g}: ${count} levels`);
}
console.log(`Reference solutions passed: ${passedRefs}/${allLevels.length}`);
console.log(`Wrong setups failed as expected: ${passedWrongs}`);

if (failures > 0) {
  console.error(`\nFAILED with ${failures} error(s).`);
  process.exit(1);
}
console.log("\nALL ENGINE TESTS PASSED.");

/* Deterministic Drupal 11 simulation engines — Extra 4 Blueprint-Gap Games */
(function (root) {
  /* =========================================================================
   * 7. VIEWS QUERY BENCH
   * Simulates base table + relationships (LEFT vs INNER) + filters + distinct.
   * ========================================================================= */
  function evalViewsBench(level, state) {
    const cfg = state.views || {};
    const rows = level.dataset || [];
    const relMode = cfg.relationship || "none";
    const requiredRel = !!cfg.requireRelationship;
    const filterVal = cfg.filter || "none";
    const distinct = !!cfg.distinct;
    const contextual = cfg.contextual || "none";

    // Simulate joins
    let working = [];
    for (const r of rows) {
      if (relMode === "none") {
        working.push(Object.assign({}, r, { joined: null }));
      } else {
        const linked = r.links && r.links[relMode] ? r.links[relMode] : [];
        if (linked.length === 0) {
          if (!requiredRel) {
            working.push(Object.assign({}, r, { joined: null }));
          }
        } else {
          for (const item of linked) {
            working.push(Object.assign({}, r, { joined: item }));
          }
        }
      }
    }

    // Apply contextual filter
    if (contextual !== "none" && level.urlArg) {
      working = working.filter(r => {
        if (contextual === "author_uid") return String(r.uid) === String(level.urlArg);
        if (contextual === "term_id") return r.joined && String(r.joined.tid) === String(level.urlArg);
        if (contextual === "node_id") return String(r.nid) === String(level.urlArg);
        return true;
      });
    }

    // Apply standard filter
    if (filterVal !== "none") {
      working = working.filter(r => {
        if (filterVal === "published") return r.status === 1;
        if (filterVal === "author_active") return r.joined && r.joined.active === true;
        if (filterVal === "featured") return r.featured === true;
        if (filterVal === "event_type") return r.type === "event";
        return true;
      });
    }

    // Deduplicate if distinct/aggregation enabled
    if (distinct) {
      const seen = new Set();
      working = working.filter(r => {
        if (seen.has(r.nid)) return false;
        seen.add(r.nid);
        return true;
      });
    }

    const resultIds = working.map(r => r.nid);
    const expectedIds = level.expectedNids || [];
    const hasDupes = resultIds.length !== new Set(resultIds).size;
    const exact = JSON.stringify(resultIds) === JSON.stringify(expectedIds);

    const events = [];
    let outcome = "PASS";
    let outcomeBadge = { tone: "ok", icon: "check", label: "PASS · Query Exact" };
    let summary = `View returned the exact ${expectedIds.length} expected row(s) with no duplicates.`;

    if (hasDupes) {
      outcome = "DUPLICATES";
      outcomeBadge = { tone: "warn", icon: "alert", label: `DUPLICATES · ${resultIds.length} Rows` };
      summary = "A 1-to-many relationship multiplied rows in the SQL result. Enable Distinct or Aggregation.";
      events.push({ label: "Duplicate entities", detail: `Returned IDs: [${resultIds.join(", ")}] instead of [${expectedIds.join(", ")}].`, tone: "warn" });
    } else if (!exact) {
      const missing = expectedIds.filter(id => !resultIds.includes(id));
      const extra = resultIds.filter(id => !expectedIds.includes(id));
      outcome = missing.length ? "MISSING_ROWS" : "EXTRA_ROWS";
      outcomeBadge = { tone: "bad", icon: "x", label: missing.length ? `DROPPED · ${missing.length} Missing` : `UNFILTERED · ${extra.length} Extra` };
      summary = missing.length
        ? `${missing.length} expected row(s) were dropped (check Required relationship = INNER JOIN or filter).
`
        : `${extra.length} unintended row(s) leaked into the View output.`;
      events.push({ label: "Result mismatch", detail: `Got [${resultIds.join(", ")}], expected [${expectedIds.join(", ")}].`, tone: "bad" });
    } else {
      events.push({ label: "SQL & rows verified", detail: `Returned [${resultIds.join(", ")}].`, tone: "ok" });
    }

    return {
      passed: outcome === "PASS",
      outcome,
      outcomeBadge,
      summary,
      events,
      metrics: { "Rows": resultIds.length, "Expected": expectedIds.length, "Join": requiredRel ? "INNER" : "LEFT" },
      details: { rows: working }
    };
  }

  /* =========================================================================
   * 8. SERVICE WIRE
   * DI container wiring, autowire, event subscriber priorities (higher runs first!),
   * and Drupal 11 #[Hook] ordering.
   * ========================================================================= */
  function evalServiceWire(level, state) {
    const picks = state.slots || {};
    const checks = level.checks || [];
    const events = [];
    let fails = 0;
    let outcome = "PASS";

    for (const chk of checks) {
      const actual = picks[chk.slotId];
      const ok = Array.isArray(chk.accept) ? chk.accept.includes(actual) : actual === chk.accept;
      if (!ok) {
        fails++;
        if (outcome === "PASS") outcome = chk.failOutcome || "DI_ERROR";
        events.push({
          label: chk.failLabel || `Container error: ${chk.slotId}`,
          detail: (chk.failReasons && chk.failReasons[actual]) || chk.defaultFail,
          tone: chk.tone || "bad"
        });
      } else {
        events.push({
          label: chk.passLabel || `${chk.slotId} wired`,
          detail: chk.passDetail || `Resolved: ${actual}`,
          tone: "ok"
        });
      }
    }

    const badgeMap = {
      PASS: { tone: "ok", icon: "check", label: "PASS · Container Compiled" },
      PRIORITY_BUG: { tone: "warn", icon: "alert", label: "ORDER · Inverted Priority" },
      CIRCULAR: { tone: "bad", icon: "x", label: "CRASH · Circular Dependency" },
      DI_ERROR: { tone: "bad", icon: "x", label: "FAIL · Service Resolution" }
    };

    return {
      passed: outcome === "PASS",
      outcome,
      outcomeBadge: badgeMap[outcome] || badgeMap.DI_ERROR,
      summary: outcome === "PASS"
        ? "Service container compiled cleanly and listeners executed in the exact intended order."
        : (events.find(e => e.tone !== "ok")?.detail || "Service container validation failed."),
      events,
      metrics: { "Checks": `${checks.length - fails}/${checks.length}`, "Container": outcome === "PASS" ? "Valid" : "Failed" },
      details: { picks }
    };
  }

  /* =========================================================================
   * 9. SECURITY SHIELD
   * Fires live simulated XSS, SQLi, and CSRF payloads against player's defense.
   * ========================================================================= */
  function evalSecurityShield(level, state) {
    const defenseId = state.defenseId || "";
    const opt = (level.defenses || []).find(d => d.id === defenseId);
    if (!opt) {
      return {
        passed: false,
        outcome: "VULNERABLE",
        outcomeBadge: { tone: "bad", icon: "x", label: "UNPATCHED · Choose Defense" },
        summary: "Select a code defense before running the security payload suite.",
        events: [],
        metrics: { "Payloads blocked": "0/2" },
        details: { payloads: [] }
      };
    }

    const events = (opt.payloadResults || []).map(p => ({
      label: `${p.name}: ${p.status}`,
      detail: p.detail,
      tone: p.tone
    }));

    const outcome = opt.outcome;
    const badgeMap = {
      PASS: { tone: "ok", icon: "check", label: "PASS · Attack Neutralized" },
      XSS: { tone: "bad", icon: "x", label: "EXPLOITED · XSS Executed" },
      SQLI: { tone: "bad", icon: "x", label: "EXPLOITED · SQL Injection" },
      CSRF: { tone: "bad", icon: "x", label: "EXPLOITED · CSRF Forged" },
      BROKEN_OUTPUT: { tone: "warn", icon: "alert", label: "BROKEN · Legit Output Mangled" }
    };

    return {
      passed: outcome === "PASS",
      outcome,
      outcomeBadge: badgeMap[outcome] || { tone: "bad", icon: "x", label: "FAIL · Vulnerable" },
      summary: opt.summary,
      events,
      metrics: { "Result": outcome, "Safe": outcome === "PASS" ? "Yes" : "No" },
      details: { opt }
    };
  }

  /* =========================================================================
   * 10. STORAGE ROUTER
   * Simulates drush config:import, drush cr, and Dev -> Prod deployment across
   * Config, State, Content, TempStore, Cache, and Drupal 11 Recipes.
   * ========================================================================= */
  function evalStorageRouter(level, state) {
    const assignments = state.assignments || {};
    const items = level.items || [];
    const events = [];
    let fails = 0;
    let firstFailOutcome = "PASS";

    for (const it of items) {
      const chosen = assignments[it.id];
      if (chosen === it.correct) {
        events.push({
          label: `${it.label} → ${chosen}`,
          detail: it.passDetail,
          tone: "ok"
        });
      } else {
        fails++;
        const reasonObj = (it.wrongConsequences && it.wrongConsequences[chosen]) || {
          outcome: "MISROUTED",
          detail: it.defaultFail || `Storing "${it.label}" in ${chosen || "(unassigned)"} breaks during deploy or cache clear.`
        };
        if (firstFailOutcome === "PASS") firstFailOutcome = reasonObj.outcome;
        events.push({
          label: `FAIL: ${it.label} in ${chosen || "(unassigned)"}`,
          detail: reasonObj.detail,
          tone: reasonObj.tone || "bad"
        });
      }
    }

    const badgeMap = {
      PASS: { tone: "ok", icon: "check", label: "PASS · Deploy-Safe Storage" },
      WIPED: { tone: "bad", icon: "x", label: "DATA LOSS · Wiped on Deploy/CR" },
      OVERWRITTEN: { tone: "warn", icon: "alert", label: "DRIFT · Prod Overwritten" },
      LEAKED: { tone: "bad", icon: "x", label: "LEAK · Cross-User / Git Secret" },
      MISROUTED: { tone: "bad", icon: "x", label: `FAIL · ${fails} Misrouted` }
    };

    return {
      passed: fails === 0,
      outcome: fails === 0 ? "PASS" : firstFailOutcome,
      outcomeBadge: badgeMap[fails === 0 ? "PASS" : firstFailOutcome] || badgeMap.MISROUTED,
      summary: fails === 0
        ? "All items survived Dev → Prod config import and cache rebuilds intact."
        : `${fails} item(s) failed under simulated deploy / cache-rebuild conditions.`,
      events,
      metrics: { "Correct": `${items.length - fails}/${items.length}` },
      details: { assignments }
    };
  }

  const ExtraEngines = {
    "views-bench": evalViewsBench,
    "service-wire": evalServiceWire,
    "security-shield": evalSecurityShield,
    "storage-router": evalStorageRouter
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = ExtraEngines;
  }
  root.LabExtraEngines = ExtraEngines;
})(typeof window !== "undefined" ? window : globalThis);

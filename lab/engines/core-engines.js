/* Deterministic Drupal 11 simulation engines — Core 6 Systems Lab games */
(function (root) {
  function normArr(arr) {
    return Array.from(new Set((arr || []).map(String))).sort();
  }

  /* =========================================================================
   * 1. CACHE LAB
   * Real cache key composition from contexts, tag invalidation, max-age TTL
   * (-1 = permanent, 0 = uncacheable), child-to-parent bubbling, and hit rate.
   * ========================================================================= */
  function evalCacheLab(level, state) {
    const blocks = level.blocks || [];
    const cfg = state.blocks || {};
    const timeline = level.timeline || [];
    const cacheStore = new Map(); // blockId::key -> { version, createdAt, maxAge, tags }
    const versions = Object.assign({}, level.initialVersions || {});
    let currentTime = 0;
    let totalLookups = 0;
    let cacheHits = 0;
    const events = [];
    const blockStatus = {};
    blocks.forEach(b => { blockStatus[b.id] = "good"; });

    let sawLeak = false;
    let sawStale = false;
    let sawUncacheablePenalty = false;

    function effectiveMeta(block) {
      const user = cfg[block.id] || { tags: [], contexts: [], maxAge: -1 };
      let tags = normArr([...(block.fixedTags || []), ...(user.tags || [])]);
      let contexts = normArr([...(block.fixedContexts || []), ...(user.contexts || [])]);
      let maxAge = user.maxAge !== undefined ? Number(user.maxAge) : -1;
      if (block.fixedMaxAge !== undefined) {
        maxAge = mergeMaxAge(maxAge, Number(block.fixedMaxAge));
      }
      // Bubble child blocks upward into parent if specified
      if (block.children && block.children.length) {
        for (const childId of block.children) {
          const child = blocks.find(b => b.id === childId);
          if (!child) continue;
          const cm = effectiveMeta(child);
          tags = normArr([...tags, ...cm.tags]);
          contexts = normArr([...contexts, ...cm.contexts]);
          maxAge = mergeMaxAge(maxAge, cm.maxAge);
        }
      }
      return { tags, contexts, maxAge };
    }

    function mergeMaxAge(a, b) {
      if (a === 0 || b === 0) return 0;
      if (a === -1) return b;
      if (b === -1) return a;
      return Math.min(a, b);
    }

    function buildKey(blockId, contexts, req) {
      const parts = contexts.map(c => {
        if (c === "user") return "u:" + (req.user || "anon");
        if (c === "user.roles") return "r:" + (req.role || "anonymous");
        if (c === "user.permissions") return "p:" + (req.role || "anonymous");
        if (c === "url.path") return "path:" + (req.path || "/");
        if (c === "url.query_args") return "q:" + (req.query || "");
        if (c === "languages:language_interface") return "lang:" + (req.lang || "en");
        if (c === "route") return "route:" + (req.route || req.path || "/");
        return c + ":" + (req[c] || "");
      });
      return blockId + "|" + parts.join("|");
    }

    function expectedContent(block, req) {
      const vary = block.variesBy || [];
      const varyStr = vary.map(v => {
        if (v === "user") return req.user;
        if (v === "role") return req.role;
        if (v === "lang") return req.lang;
        if (v === "path") return req.path;
        if (v === "query") return req.query || "";
        return req[v] || "";
      }).join("/");
      const ver = (block.dependsOn || []).map(k => k + "=" + (versions[k] ?? 1)).join(",");
      return { varyStr, ver };
    }

    for (const ev of timeline) {
      if (ev.type === "tick") {
        currentTime += ev.seconds || 60;
        events.push({ label: `+${ev.seconds}s elapsed`, detail: ev.detail || "Clock advances.", tone: "ok" });
        continue;
      }
      if (ev.type === "edit") {
        if (ev.resource) versions[ev.resource] = (versions[ev.resource] ?? 1) + 1;
        const invalidatedTags = ev.invalidates || [];
        let cleared = 0;
        for (const [k, entry] of Array.from(cacheStore.entries())) {
          if (entry.tags.some(t => invalidatedTags.includes(t))) {
            cacheStore.delete(k);
            cleared++;
          }
        }
        events.push({
          label: ev.label || "Content updated",
          detail: `Invalidated tags [${invalidatedTags.join(", ")}] → cleared ${cleared} cache item(s).`,
          tone: "ok"
        });
        continue;
      }
      if (ev.type === "request") {
        const targetBlocks = ev.blocks ? blocks.filter(b => ev.blocks.includes(b.id)) : blocks;
        for (const block of targetBlocks) {
          const meta = effectiveMeta(block);
          const key = buildKey(block.id, meta.contexts, ev);
          const exp = expectedContent(block, ev);
          totalLookups++;

          let entry = cacheStore.get(key);
          if (entry) {
            const expired = entry.maxAge === 0 || (entry.maxAge > 0 && (currentTime - entry.createdAt) >= entry.maxAge);
            if (expired) {
              cacheStore.delete(key);
              entry = null;
            }
          }

          if (entry) {
            cacheHits++;
            if (entry.varyStr !== exp.varyStr) {
              sawLeak = true;
              blockStatus[block.id] = "leak";
              events.push({
                label: `LEAK on ${block.title} (${ev.label})`,
                detail: `Served variant "${entry.varyStr}" to "${exp.varyStr}" because cache context was missing.`,
                tone: "bad"
              });
            } else if (entry.ver !== exp.ver) {
              sawStale = true;
              if (blockStatus[block.id] !== "leak") blockStatus[block.id] = "stale";
              events.push({
                label: `STALE on ${block.title} (${ev.label})`,
                detail: `Served outdated data (${entry.ver}) instead of (${exp.ver}). Missing cache tag or TTL.`,
                tone: "warn"
              });
            } else {
              events.push({
                label: `HIT on ${block.title} (${ev.label})`,
                detail: `Fresh cached response served.`,
                tone: "ok"
              });
            }
          } else {
            if (meta.maxAge !== 0) {
              cacheStore.set(key, {
                varyStr: exp.varyStr,
                ver: exp.ver,
                createdAt: currentTime,
                maxAge: meta.maxAge,
                tags: meta.tags
              });
            }
            events.push({
              label: `MISS on ${block.title} (${ev.label})`,
              detail: meta.maxAge === 0 ? "Rendered uncached (max-age: 0)." : "Rendered fresh and stored in cache.",
              tone: "ok"
            });
          }
        }
      }
    }

    const hitRate = totalLookups ? Math.round((cacheHits / totalLookups) * 100) : 0;
    const minHitRate = level.minHitRate ?? 30;
    const lowHit = !sawLeak && !sawStale && hitRate < minHitRate;

    // Also check if user attached overly granular context when forbidden by level constraint
    let overGranular = false;
    if (!sawLeak && !sawStale && level.forbiddenOverGranular) {
      for (const rule of level.forbiddenOverGranular) {
        const user = cfg[rule.blockId] || { contexts: [], maxAge: -1 };
        if (rule.context && (user.contexts || []).includes(rule.context)) {
          overGranular = true;
          blockStatus[rule.blockId] = "stale";
          events.push({
            label: `Low efficiency on ${rule.blockId}`,
            detail: rule.reason,
            tone: "warn"
          });
        }
        if (rule.forbidZeroMaxAge && Number(user.maxAge) === 0) {
          sawUncacheablePenalty = true;
          blockStatus[rule.blockId] = "stale";
          events.push({
            label: `Disabled cache on ${rule.blockId}`,
            detail: rule.reason || "Setting max-age: 0 defeats caching instead of using proper tags/contexts.",
            tone: "warn"
          });
        }
      }
    }

    let outcome = "PASS";
    let outcomeBadge = { tone: "ok", icon: "check", label: "PASS · Fresh & Fast" };
    let summary = `All responses were fresh and isolated with a ${hitRate}% cache hit rate.`;

    if (sawLeak) {
      outcome = "LEAK";
      outcomeBadge = { tone: "bad", icon: "x", label: "LEAK · Wrong Variant Served" };
      summary = "A cached response leaked across users, roles, or languages because a required cache context was missing.";
    } else if (sawStale) {
      outcome = "STALE";
      outcomeBadge = { tone: "warn", icon: "alert", label: "STALE · Outdated Content" };
      summary = "Content remained stale after an update because the matching cache tag (or max-age) was missing.";
    } else if (lowHit || overGranular || sawUncacheablePenalty) {
      outcome = "LOW_HIT_RATE";
      outcomeBadge = { tone: "warn", icon: "alert", label: `LOW HIT RATE · ${hitRate}%` };
      summary = `Responses were accurate, but cache efficiency (${hitRate}%) fell below the ${minHitRate}% target due to overly granular contexts or max-age: 0.`;
    }

    return {
      passed: outcome === "PASS",
      outcome,
      outcomeBadge,
      summary,
      events,
      metrics: { "Hit rate": hitRate + "%", "Target": minHitRate + "%", "Lookups": totalLookups },
      details: { blockStatus, hitRate }
    };
  }

  /* =========================================================================
   * 2. ACCESS GATE
   * Drupal 11 AccessResult algebra:
   *   orIf:  forbidden > allowed > neutral
   *   andIf: forbidden > neutral > allowed
   * ========================================================================= */
  function combineOrIf(a, b) {
    if (a === "forbidden" || b === "forbidden") return "forbidden";
    if (a === "allowed" || b === "allowed") return "allowed";
    return "neutral";
  }
  function combineAndIf(a, b) {
    if (a === "forbidden" || b === "forbidden") return "forbidden";
    if (a === "allowed" && b === "allowed") return "allowed";
    return "neutral";
  }

  function evalAccessGate(level, state) {
    const selectedPerms = state.permissions || {}; // { roleId: [permIds] }
    const hookMode = state.hookMode || level.defaultHookMode || "neutral";
    const combineOp = state.combineOp || level.defaultCombineOp || "orIf";
    const cacheMeta = state.cacheMeta || "none";
    const users = level.users || [];
    const resources = level.resources || [];
    const matrix = [];
    const events = [];
    let leaks = 0;
    let broken = 0;

    for (const user of users) {
      const row = { user, cells: [] };
      const rolePerms = new Set(selectedPerms[user.role] || []);
      for (const res of resources) {
        // 1. Permission check result
        let permRes = "neutral";
        if (res.requiredPerm && rolePerms.has(res.requiredPerm)) {
          permRes = "allowed";
        } else if (res.ownPerm && res.owner === user.id && rolePerms.has(res.ownPerm)) {
          permRes = "allowed";
        } else if (res.adminPerm && rolePerms.has(res.adminPerm)) {
          permRes = "allowed";
        }

        // 2. Hook / custom access result
        let hookRes = "neutral";
        if (level.hookEvaluator) {
          hookRes = level.hookEvaluator(hookMode, user, res);
        } else {
          if (hookMode === "forbid-archived" && res.archived && !rolePerms.has("bypass node access")) {
            hookRes = "forbidden";
          } else if (hookMode === "forbid-archived-all" && res.archived) {
            hookRes = "forbidden";
          } else if (hookMode === "allow-owner" && res.owner === user.id) {
            hookRes = "allowed";
          } else if (hookMode === "forbid-anon" && user.role === "anonymous") {
            hookRes = "forbidden";
          } else if (hookMode === "allow-all") {
            hookRes = "allowed";
          } else if (hookMode === "forbid-locked-non-admin" && res.locked && user.role !== "admin") {
            hookRes = "forbidden";
          } else if (hookMode === "neutral-locked" && res.locked) {
            hookRes = "neutral";
          } else if (hookMode === "allow-department" && res.department && res.department === user.department) {
            hookRes = "allowed";
          } else if (hookMode === "forbid-other-department" && res.department && res.department !== user.department) {
            hookRes = "forbidden";
          }
        }

        const combined = combineOp === "andIf"
          ? combineAndIf(permRes, hookRes)
          : combineOrIf(permRes, hookRes);
        const granted = combined === "allowed";
        const expected = !!level.expected[user.id + "::" + res.id];
        const match = granted === expected;

        if (!match) {
          if (granted && !expected) {
            leaks++;
            events.push({
              label: `LEAK: ${user.name} accessed ${res.label}`,
              detail: `Perm=${permRes}, Hook=${hookRes} (${combineOp}) → ${combined}, expected DENIED.`,
              tone: "bad"
            });
          } else {
            broken++;
            events.push({
              label: `BLOCKED: ${user.name} denied ${res.label}`,
              detail: `Perm=${permRes}, Hook=${hookRes} (${combineOp}) → ${combined}, expected ALLOWED.`,
              tone: "warn"
            });
          }
        }

        row.cells.push({
          resource: res,
          permRes,
          hookRes,
          combined,
          granted,
          expected,
          match
        });
      }
      matrix.push(row);
    }

    const cacheRequired = level.requiredCacheMeta;
    const cacheBug = !leaks && !broken && cacheRequired && cacheMeta !== cacheRequired;
    if (cacheBug) {
      events.push({
        label: "Access cacheability bug",
        detail: `AccessResult is missing ${cacheRequired}; cached access decisions may leak across users.`,
        tone: "warn"
      });
    }

    let outcome = "PASS";
    let outcomeBadge = { tone: "ok", icon: "check", label: "PASS · Matrix Exact" };
    let summary = "Every user × resource cell matches the security policy and cacheability requirements.";
    if (leaks > 0) {
      outcome = "LEAK";
      outcomeBadge = { tone: "bad", icon: "x", label: `LEAK · ${leaks} Unauthorized` };
      summary = `${leaks} unauthorized access grant(s) detected. Remember: AccessResult::forbidden() always overrides allowed().`;
    } else if (broken > 0) {
      outcome = "BROKEN";
      outcomeBadge = { tone: "warn", icon: "alert", label: `DENIED · ${broken} Blocked` };
      summary = `${broken} legitimate user(s) were blocked. Check your permissions and ${combineOp}() combination.`;
    } else if (cacheBug) {
      outcome = "CACHE_BUG";
      outcomeBadge = { tone: "warn", icon: "alert", label: "WARN · Missing Cache Metadata" };
      summary = `Access matrix is right, but the AccessResult lacks ${cacheRequired} for safe caching.`;
    }

    return {
      passed: outcome === "PASS",
      outcome,
      outcomeBadge,
      summary,
      events: events.length ? events : [{ label: "All cells verified", detail: "Zero leaks, zero false denials.", tone: "ok" }],
      metrics: { "Leaks": leaks, "Blocked": broken, "Combine": combineOp + "()" },
      details: { matrix }
    };
  }

  /* =========================================================================
   * 3. TEMPLATE TARGET
   * Drupal 11 core Twig suggestion specificity matching.
   * ========================================================================= */
  function suggestionsForTarget(t) {
    const clean = s => String(s || "").replace(/_/g, "-");
    if (t.kind === "node") {
      const type = clean(t.bundle);
      const vm = clean(t.viewMode || "full");
      const id = String(t.nid);
      return [
        `node--${id}--${vm}.html.twig`,
        `node--${id}.html.twig`,
        `node--${type}--${vm}.html.twig`,
        `node--${type}.html.twig`,
        `node--${vm}.html.twig`,
        "node.html.twig"
      ];
    }
    if (t.kind === "block") {
      const id = clean(t.blockId);
      const plugin = clean(t.pluginId);
      const base = clean(t.basePluginId);
      const provider = clean(t.provider);
      const list = [];
      if (id) list.push(`block--${id}.html.twig`);
      if (plugin) list.push(`block--${plugin}.html.twig`);
      if (base && base !== plugin) list.push(`block--${base}.html.twig`);
      if (provider) list.push(`block--${provider}.html.twig`);
      list.push("block.html.twig");
      return list;
    }
    if (t.kind === "field") {
      const et = clean(t.entityType || "node");
      const fn = clean(t.fieldName);
      const b = clean(t.bundle);
      const ft = clean(t.fieldType);
      return [
        `field--${et}--${fn}--${b}.html.twig`,
        `field--${et}--${fn}.html.twig`,
        `field--${et}--${b}.html.twig`,
        `field--${fn}.html.twig`,
        `field--${ft}.html.twig`,
        "field.html.twig"
      ];
    }
    if (t.kind === "page") {
      // Drupal uses INTERNAL path, never alias!
      const list = [];
      if (t.isFront) list.push("page--front.html.twig");
      if (t.internalPath) {
        const segs = t.internalPath.replace(/^\//, "").split("/").filter(Boolean).map(clean);
        if (segs.length >= 2) {
          list.push(`page--${segs.join("--")}.html.twig`);
          if (/^\d+$/.test(segs[1])) {
            list.push(`page--${segs[0]}--%.html.twig`);
          }
        }
        if (segs.length >= 1) {
          list.push(`page--${segs[0]}.html.twig`);
        }
      }
      list.push("page.html.twig");
      return list;
    }
    if (t.kind === "taxonomy") {
      const vocab = clean(t.vocab);
      return [
        `taxonomy-term--${t.tid}.html.twig`,
        `taxonomy-term--${vocab}.html.twig`,
        "taxonomy-term.html.twig"
      ];
    }
    return ["html.html.twig"];
  }

  function evalTemplateTarget(level, state) {
    const chosen = String(state.template || "").trim();
    const existing = new Set(level.existingTemplates || []);
    const targets = level.targets || [];
    const results = [];
    const events = [];

    const hasUnderscoreTrap = chosen.includes("_");
    let missed = 0;
    let collateral = 0;
    let shadowed = 0;

    for (const t of targets) {
      const suggs = suggestionsForTarget(t);
      // Drupal picks the FIRST suggestion in most-specific-to-least order that exists in the theme.
      let winner = null;
      for (const s of suggs) {
        if (s === chosen || existing.has(s)) {
          winner = s;
          break;
        }
      }
      const hitByPlayer = winner === chosen;
      const inList = suggs.includes(chosen);
      const wasShadowed = inList && !hitByPlayer && winner !== null;

      let status = "ok";
      if (t.wantHit && hitByPlayer) {
        status = "ok";
      } else if (t.wantHit && !hitByPlayer) {
        missed++;
        if (wasShadowed) shadowed++;
        status = "warn";
        events.push({
          label: `MISSED: ${t.label}`,
          detail: wasShadowed
            ? `Shadowed by more specific existing template ${winner}.`
            : `"${chosen || "(empty)"}" is not in its suggestion list.`,
          tone: "warn"
        });
      } else if (!t.wantHit && hitByPlayer) {
        collateral++;
        status = "bad";
        events.push({
          label: `COLLATERAL HIT: ${t.label}`,
          detail: `"${chosen}" also matched this render, causing unintended styling.`,
          tone: "bad"
        });
      }
      results.push({ target: t, suggestions: suggs, winner, hitByPlayer, wasShadowed, status });
    }

    let outcome = "PASS";
    let outcomeBadge = { tone: "ok", icon: "check", label: "PASS · Exact Target Hit" };
    let summary = `"${chosen}" matched every intended render and zero collateral renders.`;

    if (hasUnderscoreTrap) {
      outcome = "INVALID_SYNTAX";
      outcomeBadge = { tone: "bad", icon: "x", label: "SYNTAX · Underscore in Name" };
      summary = "Drupal replaces underscores (_) with hyphens (-) in Twig template filenames. Underscores never match.";
    } else if (collateral > 0) {
      outcome = "COLLATERAL";
      outcomeBadge = { tone: "bad", icon: "x", label: `COLLATERAL · ${collateral} Extra Hit` };
      summary = `"${chosen}" is too broad and also overrode ${collateral} unintended render(s).`;
    } else if (missed > 0) {
      outcome = shadowed > 0 ? "SHADOWED" : "MISSED";
      outcomeBadge = { tone: "warn", icon: "alert", label: shadowed > 0 ? "SHADOWED · Lower Priority" : `MISSED · ${missed} Target(s)` };
      summary = shadowed > 0
        ? "An existing, more specific template in the theme took precedence over your suggestion."
        : `"${chosen || "(none)"}" missed ${missed} intended render target(s).`;
    }

    return {
      passed: outcome === "PASS",
      outcome,
      outcomeBadge,
      summary,
      events: events.length ? events : [{ label: "Exact specificity match", detail: `All ${targets.length} render targets behaved as specified.`, tone: "ok" }],
      metrics: { "Missed": missed, "Collateral": collateral, "Shadowed": shadowed },
      details: { results, chosen }
    };
  }

  /* =========================================================================
   * 4. MODEL WORKS
   * Content modeling: bundles, fields, references, cardinality, change requests.
   * ========================================================================= */
  function evalModelWorks(level, state) {
    const picks = state.slots || {};
    const checks = level.checks || [];
    const events = [];
    const slotResults = {};
    let fails = 0;
    let changeFails = 0;

    for (const chk of checks) {
      const actual = picks[chk.slotId];
      const ok = Array.isArray(chk.accept) ? chk.accept.includes(actual) : actual === chk.accept;
      slotResults[chk.slotId] = ok ? "ok" : (chk.phase === 2 ? "warn" : "bad");
      if (!ok) {
        fails++;
        if (chk.phase === 2) changeFails++;
        events.push({
          label: chk.failLabel || `Schema issue in ${chk.slotId}`,
          detail: chk.failReasons && chk.failReasons[actual] ? chk.failReasons[actual] : chk.defaultFail,
          tone: chk.phase === 2 ? "warn" : "bad"
        });
      } else {
        events.push({
          label: chk.passLabel || `${chk.slotId} verified`,
          detail: chk.passDetail || `Configured as ${actual}.`,
          tone: "ok"
        });
      }
    }

    let outcome = "PASS";
    let outcomeBadge = { tone: "ok", icon: "check", label: "PASS · Schema Sound" };
    let summary = "Entity model satisfies both the initial brief and change request without data-loss traps.";
    if (fails > 0 && changeFails === fails) {
      outcome = "CHANGE_FAIL";
      outcomeBadge = { tone: "warn", icon: "alert", label: "CHANGE REQ · Model Rigid" };
      summary = "Initial brief works, but the Phase 2 change request broke because of cardinality or storage choices.";
    } else if (fails > 0) {
      outcome = "SCHEMA_FAIL";
      outcomeBadge = { tone: "bad", icon: "x", label: `SCHEMA · ${fails} Constraint(s) Failed` };
      summary = `${fails} content-modeling requirement(s) failed validation.`;
    }

    return {
      passed: outcome === "PASS",
      outcome,
      outcomeBadge,
      summary,
      events,
      metrics: { "Checks passed": `${checks.length - fails}/${checks.length}` },
      details: { slotResults }
    };
  }

  /* =========================================================================
   * 5. RELEASE TRAIN
   * drush deploy order: updatedb -> config:import -> cache:rebuild -> deploy:hook
   * Plus failure diagnosis and drift/dependency traps.
   * ========================================================================= */
  function evalReleaseTrain(level, state) {
    const order = state.order || [];
    const expected = level.expectedOrder || [];
    const diagnosis = state.diagnosis || "";
    const stepResults = [];
    const events = [];
    let failedStep = null;

    // Check forbidden traps included
    for (const stepId of order) {
      if ((level.forbiddenSteps || []).includes(stepId)) {
        const meta = (level.steps || []).find(s => s.id === stepId);
        failedStep = stepId;
        stepResults.push({ id: stepId, tone: "bad", note: meta?.trapReason || "Destructive or wrong command for deploy." });
        events.push({
          label: `ABORTED at ${meta?.cmd || stepId}`,
          detail: meta?.trapReason || "This command corrupts the deployment.",
          tone: "bad"
        });
        break;
      }
    }

    if (!failedStep) {
      // Simulate ordering rules
      const idx = id => order.indexOf(id);
      for (const rule of (level.orderRules || [])) {
        const a = idx(rule.before);
        const b = idx(rule.after);
        if (a === -1 || b === -1) {
          failedStep = a === -1 ? rule.before : rule.after;
          events.push({
            label: `MISSING STEP: ${failedStep}`,
            detail: rule.missingReason || `Required step ${failedStep} was omitted from the release pipeline.`,
            tone: "bad"
          });
          break;
        }
        if (a > b) {
          failedStep = rule.after;
          events.push({
            label: `ORDER ERROR: ${rule.after} ran before ${rule.before}`,
            detail: rule.reason,
            tone: "bad"
          });
          break;
        }
      }

      if (!failedStep && expected.length && JSON.stringify(order) !== JSON.stringify(expected)) {
        failedStep = "sequence";
        events.push({
          label: "Pipeline sequence mismatch",
          detail: "The steps ran out of the canonical Drupal/Drush deploy order.",
          tone: "warn"
        });
      }

      order.forEach(stepId => {
        const isFail = stepId === failedStep;
        stepResults.push({
          id: stepId,
          tone: isFail ? "bad" : (failedStep ? "warn" : "ok"),
          note: isFail ? "Failed here" : (failedStep ? "Impacted" : "Succeeded")
        });
      });
    }

    const needDiag = !!level.expectedDiagnosis;
    const diagWrong = !failedStep && needDiag && diagnosis !== level.expectedDiagnosis;
    if (diagWrong) {
      events.push({
        label: "Root-cause diagnosis incorrect",
        detail: "Pipeline order is right, but the pre-deploy failure diagnosis does not match the Drush log.",
        tone: "warn"
      });
    }

    let outcome = "PASS";
    let outcomeBadge = { tone: "ok", icon: "check", label: "PASS · Deploy Green" };
    let summary = "Deployment succeeded cleanly in canonical Drush deploy order with zero config drift.";
    if (failedStep) {
      outcome = (level.forbiddenSteps || []).includes(failedStep) ? "TRAP_CMD" : "ORDER_FAIL";
      outcomeBadge = { tone: "bad", icon: "x", label: outcome === "TRAP_CMD" ? "ABORT · Dangerous Command" : "FAIL · Deploy Halted" };
      summary = events[0]?.detail || "Deployment failed during execution.";
    } else if (diagWrong) {
      outcome = "DIAG_FAIL";
      outcomeBadge = { tone: "warn", icon: "alert", label: "WARN · Wrong Log Diagnosis" };
      summary = "Your deploy sequence is valid, but you misdiagnosed the failure log.";
    }

    return {
      passed: outcome === "PASS",
      outcome,
      outcomeBadge,
      summary,
      events: events.length ? events : [{ label: "All deploy steps green", detail: order.join(" → "), tone: "ok" }],
      metrics: { "Steps": order.length, "Status": outcome },
      details: { stepResults }
    };
  }

  /* =========================================================================
   * 6. ON-CALL
   * Incident triage: investigative tools reveal clues; drush cr only masks
   * missing cache tags; real root-cause fix resolves the incident permanently.
   * ========================================================================= */
  function evalOnCall(level, state) {
    const fixId = state.fixId || "";
    const toolsUsed = state.toolsUsed || [];
    const events = [];

    // Log tool telemetry
    for (const tid of toolsUsed) {
      const tool = (level.tools || []).find(t => t.id === tid);
      if (tool) {
        events.push({
          label: `Tool: ${tool.label}`,
          detail: tool.output,
          tone: tool.tone || "ok"
        });
      }
    }

    const fix = (level.fixes || []).find(f => f.id === fixId);
    if (!fix) {
      return {
        passed: false,
        outcome: "NO_FIX",
        outcomeBadge: { tone: "warn", icon: "alert", label: "OPEN · No Patch Selected" },
        summary: "Select a permanent fix to deploy to production.",
        events,
        metrics: { "Tools used": toolsUsed.length, "Uptime": "Degraded" },
        details: { fix: null }
      };
    }

    events.push({
      label: `Applied: ${fix.label}`,
      detail: fix.consequence,
      tone: fix.outcome === "PASS" ? "ok" : (fix.outcome === "MASKED" ? "warn" : "bad")
    });

    const outcome = fix.outcome;
    const badgeMap = {
      PASS: { tone: "ok", icon: "check", label: "RESOLVED · Root Cause Fixed" },
      MASKED: { tone: "warn", icon: "alert", label: "MASKED · Symptom Returned" },
      REGRESSION: { tone: "bad", icon: "x", label: "SEV-1 · Regression Caused" },
      WRONG: { tone: "bad", icon: "x", label: "UNRESOLVED · Bug Persists" }
    };

    return {
      passed: outcome === "PASS",
      outcome,
      outcomeBadge: badgeMap[outcome] || badgeMap.WRONG,
      summary: fix.consequence,
      events,
      metrics: { "Tools used": toolsUsed.length, "Post-edit check": outcome === "PASS" ? "Clean" : "Failed" },
      details: { fix }
    };
  }

  const CoreEngines = {
    "cache-lab": evalCacheLab,
    "access-gate": evalAccessGate,
    "template-target": evalTemplateTarget,
    "model-works": evalModelWorks,
    "release-train": evalReleaseTrain,
    "on-call": evalOnCall,
    _helpers: { suggestionsForTarget, combineOrIf, combineAndIf }
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = CoreEngines;
  }
  root.LabCoreEngines = CoreEngines;
})(typeof window !== "undefined" ? window : globalThis);

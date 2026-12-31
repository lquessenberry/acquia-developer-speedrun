/* Systems Lab data-driven levels: Cache Lab, Access Gate, Template Target (15 levels) */
(function (root) {
  const LEVELS_CORE_A = [
    /* ================= CACHE LAB (5 levels) ================= */
    {
      id: "cache-1",
      game: "cache-lab",
      number: 1,
      title: "Fresh Article Block",
      domain: "back-end",
      difficulty: "Foundational",
      objective: "Attach the cache tag that invalidates the Featured Event block when node 42 is edited, without disabling cache.",
      brief: "Editors update node 42 (/events/42), but visitors keep seeing the old title in the Featured Event block until a manual drush cr.",
      hints: [
        "Cache tags tell Drupal WHEN to invalidate a cached item. Entity tags follow the pattern entity_type:id.",
        "Keep max-age at -1 (permanent) so the block stays cached until node 42 actually changes."
      ],
      url: "/events/42",
      blocks: [
        { id: "featured", title: "Featured Event Block", desc: "Renders title and date from node 42.", dependsOn: ["node:42"], variesBy: [] }
      ],
      palette: {
        tags: ["node:42", "node_list", "config:system.site", "user:1"],
        contexts: ["user.roles", "user", "url.path"],
        maxAges: [-1, 3600, 300, 0]
      },
      initialVersions: { "node:42": 1 },
      timeline: [
        { type: "request", label: "Anon #1", user: "anon1", role: "anonymous", path: "/events/42", lang: "en" },
        { type: "request", label: "Anon #2", user: "anon2", role: "anonymous", path: "/events/42", lang: "en" },
        { type: "edit", label: "Editor saves node 42", resource: "node:42", invalidates: ["node:42", "node_list"] },
        { type: "request", label: "Anon #3", user: "anon3", role: "anonymous", path: "/events/42", lang: "en" },
        { type: "request", label: "Anon #4", user: "anon4", role: "anonymous", path: "/events/42", lang: "en" }
      ],
      minHitRate: 40,
      forbiddenOverGranular: [{ blockId: "featured", forbidZeroMaxAge: true, reason: "Use cache tags instead of max-age: 0 so traffic still gets cache hits." }],
      initialState: { blocks: { featured: { tags: [], contexts: [], maxAge: -1 } } },
      referenceSolution: { blocks: { featured: { tags: ["node:42"], contexts: [], maxAge: -1 } } },
      wrongSetups: [
        { name: "No tag attached", state: { blocks: { featured: { tags: [], contexts: [], maxAge: -1 } } }, expectOutcome: "STALE" },
        { name: "max-age 0 brute force", state: { blocks: { featured: { tags: [], contexts: [], maxAge: 0 } } }, expectOutcome: "LOW_HIT_RATE" }
      ],
      predictions: [
        { id: "PASS", label: "Cache hits stay high and node 42 edit invalidates cleanly" },
        { id: "STALE", label: "Anon #3 sees stale content after node 42 is edited" },
        { id: "LOW_HIT_RATE", label: "Content stays fresh, but cache hit rate drops below target" }
      ],
      failureDiagnoses: [
        { id: "missing-tag", label: "The block lacked the node:42 tag so saving node 42 did not invalidate it", correctFor: ["STALE"] },
        { id: "zero-age", label: "Setting max-age: 0 bypassed the cache instead of invalidating on edit", correctFor: ["LOW_HIT_RATE"] },
        { id: "wrong-ctx", label: "Missing a user context caused cross-user leakage", correctFor: ["LEAK"] }
      ],
      debrief: {
        referenceSummary: "tags: ['node:42'], contexts: [], max-age: -1",
        rule: "In Drupal 11, attach the entity's cache tag (node:42, or $node->getCacheTags()) with max-age: -1 (Cache::PERMANENT) so the item stays cached indefinitely and invalidates immediately on save.",
        source: "Drupal.org — Cache tags & Cacheability of render arrays",
        simplification: "Real Drupal also bubbles tags from entity view builders automatically when you call $renderer->addCacheableDependency($build, $node).",
        examQuestion: {
          prompt: "A custom block displays the title of node 42 for all users. Which cache metadata keeps it cached permanently until node 42 is edited?",
          choices: [
            "tags: ['node:42'], max-age: -1",
            "tags: ['node_list'], max-age: 0",
            "contexts: ['node:42'], max-age: 3600",
            "tags: ['node:42'], contexts: ['user'], max-age: -1"
          ],
          answer: 0,
          explanation: "Cache tags handle invalidation ('node:42'), and max-age: -1 means permanent until invalidated. Adding 'user' context would needlessly fragment the cache per user."
        }
      }
    },
    {
      id: "cache-2",
      game: "cache-lab",
      number: 2,
      title: "Role-Specific Banner Without Fragmentation",
      domain: "back-end",
      difficulty: "Foundational",
      objective: "Isolate the Member Discount banner by role without fragmenting the cache per individual user.",
      brief: "Anonymous visitors are seeing the 'Member 20% Off' banner after an authenticated member loads the homepage. Keep cache hit rate >= 50%.",
      hints: [
        "Cache contexts control cache key variation. Compare 'user' (one entry per account) vs 'user.roles' (shared by everyone with the same roles).",
        "Attach config:system.site as a tag if site config changes, and avoid 'user' when output only depends on role."
      ],
      url: "/",
      blocks: [
        { id: "banner", title: "Discount Banner", desc: "Shows 'Join Today' for anonymous, 'Member 20% Off' for member role.", dependsOn: ["config:promo"], variesBy: ["role"] }
      ],
      palette: {
        tags: ["config:promo", "node_list", "user:1"],
        contexts: ["user.roles", "user", "url.path", "languages:language_interface"],
        maxAges: [-1, 3600, 0]
      },
      initialVersions: { "config:promo": 1 },
      timeline: [
        { type: "request", label: "Member A", user: "alice", role: "member", path: "/", lang: "en" },
        { type: "request", label: "Anon #1", user: "anon1", role: "anonymous", path: "/", lang: "en" },
        { type: "request", label: "Member B", user: "bob", role: "member", path: "/", lang: "en" },
        { type: "request", label: "Anon #2", user: "anon2", role: "anonymous", path: "/", lang: "en" },
        { type: "request", label: "Member C", user: "carol", role: "member", path: "/", lang: "en" },
        { type: "request", label: "Anon #3", user: "anon3", role: "anonymous", path: "/", lang: "en" }
      ],
      minHitRate: 50,
      forbiddenOverGranular: [{ blockId: "banner", context: "user", reason: "'user' creates a separate cache entry for every single account; 'user.roles' shares entries across members." }],
      initialState: { blocks: { banner: { tags: ["config:promo"], contexts: [], maxAge: -1 } } },
      referenceSolution: { blocks: { banner: { tags: ["config:promo"], contexts: ["user.roles"], maxAge: -1 } } },
      wrongSetups: [
        { name: "No context", state: { blocks: { banner: { tags: ["config:promo"], contexts: [], maxAge: -1 } } }, expectOutcome: "LEAK" },
        { name: "Over-granular user context", state: { blocks: { banner: { tags: ["config:promo"], contexts: ["user"], maxAge: -1 } } }, expectOutcome: "LOW_HIT_RATE" }
      ],
      predictions: [
        { id: "PASS", label: "Members and anonymous users see their own banner with >= 50% hit rate" },
        { id: "LEAK", label: "Anonymous users see the Member banner from cache" },
        { id: "LOW_HIT_RATE", label: "No leak, but per-user cache keys tank the hit rate" }
      ],
      failureDiagnoses: [
        { id: "no-ctx", label: "Without user.roles, one cached HTML variant was served to all roles", correctFor: ["LEAK"] },
        { id: "too-granular", label: "Using 'user' instead of 'user.roles' fragmented cache keys per account", correctFor: ["LOW_HIT_RATE"] },
        { id: "stale", label: "Missing cache tag caused outdated promo text", correctFor: ["STALE"] }
      ],
      debrief: {
        referenceSummary: "tags: ['config:promo'], contexts: ['user.roles'], max-age: -1",
        rule: "Always pick the least granular cache context that still guarantees correctness. Prefer 'user.roles' or 'user.permissions' over 'user' whenever output does not contain user-specific data.",
        source: "Drupal.org — Cache contexts",
        simplification: "Drupal's Page Cache module serves anonymous traffic separately from Dynamic Page Cache for authenticated users; both rely on cache contexts to vary safely.",
        examQuestion: {
          prompt: "A block shows different links based on whether the visitor has the 'editor' role, with no per-user text. Which cache context gives the best hit rate without leaking?",
          choices: ["user", "user.roles", "session", "route"],
          answer: 1,
          explanation: "'user.roles' varies by role combination so all editors share one cached copy and all anonymous users share another."
        }
      }
    },
    {
      id: "cache-3",
      game: "cache-lab",
      number: 3,
      title: "New Event Listing & List Tag",
      domain: "back-end",
      difficulty: "Intermediate",
      objective: "Ensure the Upcoming Events listing refreshes whenever a brand-new Event node is created, while staying cached between publishes.",
      brief: "A block lists the 5 newest Event nodes. Creating node 99 never appears in the block because it only watches node:42.",
      hints: [
        "Individual tags like node:42 do not fire when a brand-new node 99 is created. Drupal provides list tags (node_list or bundle-specific node_list:event)."
      ],
      url: "/events",
      blocks: [
        { id: "listing", title: "Upcoming Events List", desc: "Queries latest 5 Event nodes.", dependsOn: ["events_list"], variesBy: [] }
      ],
      palette: {
        tags: ["node_list:event", "node:42", "config:system.site"],
        contexts: ["url.path", "user.roles"],
        maxAges: [-1, 300, 0]
      },
      initialVersions: { "events_list": 1 },
      timeline: [
        { type: "request", label: "Visitor #1", user: "v1", role: "anonymous", path: "/events", lang: "en" },
        { type: "request", label: "Visitor #2", user: "v2", role: "anonymous", path: "/events", lang: "en" },
        { type: "edit", label: "New Event node 99 created", resource: "events_list", invalidates: ["node:99", "node_list", "node_list:event"] },
        { type: "request", label: "Visitor #3", user: "v3", role: "anonymous", path: "/events", lang: "en" },
        { type: "request", label: "Visitor #4", user: "v4", role: "anonymous", path: "/events", lang: "en" }
      ],
      minHitRate: 40,
      forbiddenOverGranular: [{ blockId: "listing", forbidZeroMaxAge: true, reason: "Use the bundle list tag node_list:event instead of max-age: 0." }],
      initialState: { blocks: { listing: { tags: ["node:42"], contexts: [], maxAge: -1 } } },
      referenceSolution: { blocks: { listing: { tags: ["node_list:event"], contexts: [], maxAge: -1 } } },
      wrongSetups: [
        { name: "Only node:42 tag", state: { blocks: { listing: { tags: ["node:42"], contexts: [], maxAge: -1 } } }, expectOutcome: "STALE" }
      ],
      predictions: [
        { id: "PASS", label: "New Event node 99 invalidates the listing and subsequent hits are cached" },
        { id: "STALE", label: "Listing stays stale after node 99 is created" },
        { id: "LOW_HIT_RATE", label: "Every request misses cache" }
      ],
      failureDiagnoses: [
        { id: "list-tag", label: "Entity-specific tags don't fire for new nodes; a list tag (node_list:event) is required", correctFor: ["STALE"] },
        { id: "zero-age", label: "max-age: 0 disabled caching", correctFor: ["LOW_HIT_RATE"] }
      ],
      debrief: {
        referenceSummary: "tags: ['node_list:event'], max-age: -1",
        rule: "Use bundle-specific list cache tags (node_list:<bundle>) in Drupal 9/10/11 so creating or deleting an Event invalidates event listings without flushing unrelated Article listings.",
        source: "Drupal.org — Cache tags (bundle-specific list tags)",
        simplification: "Views automatically adds node_list:<bundle> when filtered to a single content type.",
        examQuestion: {
          prompt: "Which cache tag invalidates a custom listing of 'event' nodes when a new event is published, without invalidating when an 'article' node is saved?",
          choices: ["node_list", "node_list:event", "node:event", "entity_list:node"],
          answer: 1,
          explanation: "Drupal core automatically invalidates ENTITY_TYPE_list:BUNDLE (node_list:event) whenever a node of that bundle is created, updated, or deleted."
        }
      }
    },
    {
      id: "cache-4",
      game: "cache-lab",
      number: 4,
      title: "Bilingual Header & Time-Bound Weather Widget",
      domain: "back-end",
      difficulty: "Intermediate",
      objective: "Isolate the multilingual header by interface language and expire the external Weather widget after 300 seconds.",
      brief: "French visitors see English header labels, and the external weather API widget stays stuck on yesterday's forecast because no Drupal entity save invalidates it.",
      hints: [],
      url: "/fr/events",
      blocks: [
        { id: "header", title: "Site Header", desc: "Translated navigation labels (en/fr).", dependsOn: ["config:menu"], variesBy: ["lang"] },
        { id: "weather", title: "External Weather Widget", desc: "Polls external API every 5 min (300s).", dependsOn: ["ext:weather"], variesBy: [] }
      ],
      palette: {
        tags: ["config:menu", "node_list"],
        contexts: ["languages:language_interface", "user.roles", "user"],
        maxAges: [-1, 300, 3600, 0]
      },
      initialVersions: { "config:menu": 1, "ext:weather": 1 },
      timeline: [
        { type: "request", label: "EN Visitor #1", user: "u1", role: "anonymous", path: "/events", lang: "en" },
        { type: "request", label: "FR Visitor #1", user: "u2", role: "anonymous", path: "/fr/events", lang: "fr" },
        { type: "request", label: "EN Visitor #2", user: "u3", role: "anonymous", path: "/events", lang: "en" },
        { type: "tick", seconds: 310, detail: "310s pass; external weather API updates." },
        { type: "edit", label: "External API forecast changes (no Drupal tag)", resource: "ext:weather", invalidates: [] },
        { type: "request", label: "FR Visitor #2", user: "u4", role: "anonymous", path: "/fr/events", lang: "fr" },
        { type: "request", label: "FR Visitor #3", user: "u5", role: "anonymous", path: "/fr/events", lang: "fr" }
      ],
      minHitRate: 30,
      forbiddenOverGranular: [
        { blockId: "weather", forbidZeroMaxAge: true, reason: "External API should be cached for 300s, not uncached on every hit." }
      ],
      initialState: {
        blocks: {
          header: { tags: ["config:menu"], contexts: [], maxAge: -1 },
          weather: { tags: [], contexts: [], maxAge: -1 }
        }
      },
      referenceSolution: {
        blocks: {
          header: { tags: ["config:menu"], contexts: ["languages:language_interface"], maxAge: -1 },
          weather: { tags: [], contexts: [], maxAge: 300 }
        }
      },
      wrongSetups: [
        {
          name: "Missing language context",
          state: { blocks: { header: { tags: ["config:menu"], contexts: [], maxAge: -1 }, weather: { tags: [], contexts: [], maxAge: 300 } } },
          expectOutcome: "LEAK"
        },
        {
          name: "Weather permanent max-age",
          state: { blocks: { header: { tags: ["config:menu"], contexts: ["languages:language_interface"], maxAge: -1 }, weather: { tags: [], contexts: [], maxAge: -1 } } },
          expectOutcome: "STALE"
        }
      ],
      predictions: [
        { id: "PASS", label: "Languages stay isolated and weather refreshes after 300s" },
        { id: "LEAK", label: "French visitors receive English header HTML from cache" },
        { id: "STALE", label: "Weather widget stays stale after 310s" },
        { id: "LOW_HIT_RATE", label: "Too many cache misses" }
      ],
      failureDiagnoses: [
        { id: "lang-leak", label: "Header lacked languages:language_interface context", correctFor: ["LEAK"] },
        { id: "ttl-stale", label: "External data with no Drupal tag needs a finite max-age (300s)", correctFor: ["STALE"] },
        { id: "zero-hit", label: "max-age: 0 prevented caching between ticks", correctFor: ["LOW_HIT_RATE"] }
      ],
      debrief: {
        referenceSummary: "Header: contexts ['languages:language_interface'], max-age -1 | Weather: max-age 300",
        rule: "Use cache tags for Drupal-managed data and max-age for time-bound external data. Note: Drupal's core Page Cache ignores max-age for anonymous pages unless handled via CDN/Cache-Control or lazy builders.",
        source: "Drupal.org — Cache max-age",
        simplification: "This sim enforces max-age directly on block cache entries; in production Drupal, anonymous Page Cache does not expire on max-age alone without a reverse proxy or Dynamic Page Cache.",
        examQuestion: {
          prompt: "Which cache context isolates translated UI strings rendered by t() or Twig's |t filter?",
          choices: ["languages:language_interface", "languages:language_content", "url.path", "user.language"],
          answer: 0,
          explanation: "languages:language_interface varies by the active UI language used by t() and interface translation."
        }
      }
    },
    {
      id: "cache-5",
      game: "cache-lab",
      number: 5,
      title: "Cache Bubbling Trap",
      domain: "back-end",
      difficulty: "Expert",
      objective: "Fix the Personal Greeting child block so it doesn't leak across users AND doesn't poison the entire parent page with max-age: 0.",
      brief: "The Page Shell wraps a Personal Greeting child block. Remember: child cache metadata bubbles UP to the parent container!",
      hints: [],
      url: "/dashboard",
      blocks: [
        { id: "shell", title: "Page Shell (Parent)", desc: "Bubbles child tags, contexts, and min(max-age).", dependsOn: ["config:site"], variesBy: ["user"], children: ["greeting"] },
        { id: "greeting", title: "Personal Greeting (Child)", desc: "Displays 'Hello, Alice' / 'Hello, Bob'.", dependsOn: ["user_profile"], variesBy: ["user"] }
      ],
      palette: {
        tags: ["config:site", "user_profile"],
        contexts: ["user", "user.roles"],
        maxAges: [-1, 3600, 0]
      },
      initialVersions: { "config:site": 1, "user_profile": 1 },
      timeline: [
        { type: "request", label: "Alice #1", user: "alice", role: "member", path: "/dashboard", lang: "en" },
        { type: "request", label: "Bob #1", user: "bob", role: "member", path: "/dashboard", lang: "en" },
        { type: "request", label: "Alice #2", user: "alice", role: "member", path: "/dashboard", lang: "en" },
        { type: "request", label: "Bob #2", user: "bob", role: "member", path: "/dashboard", lang: "en" },
        { type: "edit", label: "Profile updated", resource: "user_profile", invalidates: ["user_profile"] },
        { type: "request", label: "Alice #3", user: "alice", role: "member", path: "/dashboard", lang: "en" },
        { type: "request", label: "Alice #4", user: "alice", role: "member", path: "/dashboard", lang: "en" }
      ],
      minHitRate: 40,
      forbiddenOverGranular: [
        { blockId: "greeting", forbidZeroMaxAge: true, reason: "max-age: 0 on a child bubbles up and makes the entire parent shell uncacheable!" }
      ],
      initialState: {
        blocks: {
          shell: { tags: ["config:site"], contexts: [], maxAge: -1 },
          greeting: { tags: [], contexts: ["user.roles"], maxAge: 0 }
        }
      },
      referenceSolution: {
        blocks: {
          shell: { tags: ["config:site"], contexts: [], maxAge: -1 },
          greeting: { tags: ["user_profile"], contexts: ["user"], maxAge: -1 }
        }
      },
      wrongSetups: [
        {
          name: "Child uses user.roles",
          state: { blocks: { shell: { tags: ["config:site"], contexts: [], maxAge: -1 }, greeting: { tags: ["user_profile"], contexts: ["user.roles"], maxAge: -1 } } },
          expectOutcome: "LEAK"
        },
        {
          name: "Child uses max-age 0",
          state: { blocks: { shell: { tags: ["config:site"], contexts: [], maxAge: -1 }, greeting: { tags: ["user_profile"], contexts: ["user"], maxAge: 0 } } },
          expectOutcome: "LOW_HIT_RATE"
        }
      ],
      predictions: [
        { id: "PASS", label: "Child metadata bubbles safely; Alice and Bob stay isolated with good hit rate" },
        { id: "LEAK", label: "Bob sees Alice's greeting" },
        { id: "STALE", label: "Updated profile never refreshes" },
        { id: "LOW_HIT_RATE", label: "Child max-age: 0 bubbles up and defeats caching on the shell too" }
      ],
      failureDiagnoses: [
        { id: "bubble-zero", label: "max-age: 0 bubbled from the child into the parent shell", correctFor: ["LOW_HIT_RATE"] },
        { id: "role-leak", label: "user.roles cannot isolate per-user greetings; 'user' is required here", correctFor: ["LEAK"] },
        { id: "missing-tag", label: "Missing user_profile tag left the greeting stale after edit", correctFor: ["STALE"] }
      ],
      debrief: {
        referenceSummary: "Child greeting: tags ['user_profile'], contexts ['user'], max-age -1 (bubbles into shell)",
        rule: "Cache metadata bubbles upward: tags and contexts union, and max-age takes the minimum. Never slap max-age: 0 on a child block when tags + contexts (or a #lazy_builder placeholder) solve it cleanly.",
        source: "Drupal.org — Cacheability of render arrays (Bubbling)",
        simplification: "In production Drupal, you would also auto-placeholder a per-user greeting via #lazy_builder so Dynamic Page Cache can cache the outer shell across all users.",
        examQuestion: {
          prompt: "A parent render array has max-age: 3600 and a child render array has max-age: 60. What is the effective max-age of the parent after bubbling?",
          choices: ["3600", "60", "3660", "-1"],
          answer: 1,
          explanation: "Cache max-age bubbles upward by taking the minimum value (with -1 treated as infinity and 0 as uncacheable)."
        }
      }
    },

    /* ================= ACCESS GATE (5 levels) ================= */
    {
      id: "access-1",
      game: "access-gate",
      number: 1,
      title: "Forbidden Overrides Allowed",
      domain: "back-end",
      difficulty: "Foundational",
      objective: "Allow Editors to edit normal articles, while blocking ALL non-admins from editing Archived articles.",
      brief: "Editors have 'edit any article content', which currently lets them modify archived legal notices. Configure the permissions and hook_entity_access() return value.",
      hints: [
        "In AccessResult::orIf(), forbidden > allowed > neutral.",
        "Returning neutral() from the hook falls back to the role permission, so Editors would still get through on archived articles!"
      ],
      roles: [
        { id: "anonymous", label: "Anonymous" },
        { id: "editor", label: "Editor" },
        { id: "admin", label: "Admin" }
      ],
      permissionPool: [
        { id: "edit any article", label: "edit any article content" },
        { id: "bypass node access", label: "bypass node access" }
      ],
      hookModes: [
        { id: "neutral", label: "AccessResult::neutral()" },
        { id: "forbid-archived", label: "AccessResult::forbiddenIf($archived && !$bypass)" },
        { id: "forbid-archived-all", label: "AccessResult::forbiddenIf($archived) (even admins)" },
        { id: "allow-all", label: "AccessResult::allowed()" }
      ],
      combineOps: ["orIf"],
      users: [
        { id: "u_anon", name: "Anon", role: "anonymous" },
        { id: "u_ed", name: "Mia (Editor)", role: "editor" },
        { id: "u_adm", name: "Lee (Admin)", role: "admin" }
      ],
      resources: [
        { id: "r_live", label: "Live Article", requiredPerm: "edit any article", adminPerm: "bypass node access", archived: false },
        { id: "r_arch", label: "Archived Article", requiredPerm: "edit any article", adminPerm: "bypass node access", archived: true }
      ],
      expected: {
        "u_anon::r_live": false, "u_anon::r_arch": false,
        "u_ed::r_live": true, "u_ed::r_arch": false,
        "u_adm::r_live": true, "u_adm::r_arch": true
      },
      initialState: {
        permissions: { anonymous: [], editor: ["edit any article"], admin: ["edit any article", "bypass node access"] },
        hookMode: "neutral",
        combineOp: "orIf"
      },
      referenceSolution: {
        permissions: { anonymous: [], editor: ["edit any article"], admin: ["edit any article", "bypass node access"] },
        hookMode: "forbid-archived",
        combineOp: "orIf"
      },
      wrongSetups: [
        {
          name: "Hook returns neutral",
          state: { permissions: { anonymous: [], editor: ["edit any article"], admin: ["edit any article", "bypass node access"] }, hookMode: "neutral", combineOp: "orIf" },
          expectOutcome: "LEAK"
        },
        {
          name: "Forbid archived for everyone including admin",
          state: { permissions: { anonymous: [], editor: ["edit any article"], admin: ["edit any article", "bypass node access"] }, hookMode: "forbid-archived-all", combineOp: "orIf" },
          expectOutcome: "BROKEN"
        }
      ],
      predictions: [
        { id: "PASS", label: "Editors edit Live only; Admins edit both; Anon blocked from both" },
        { id: "LEAK", label: "Editor (or Anon) can still edit the Archived Article" },
        { id: "BROKEN", label: "A legitimate user (Editor on Live or Admin on Archived) gets blocked" }
      ],
      failureDiagnoses: [
        { id: "neutral-leak", label: "neutral() does not override an allowed() permission in orIf(); forbidden() is required", correctFor: ["LEAK"] },
        { id: "admin-blocked", label: "Unconditional forbidden() even blocked the Admin who should retain access", correctFor: ["BROKEN"] }
      ],
      debrief: {
        referenceSummary: "Editor: edit any article | Admin: +bypass node access | Hook: forbiddenIf($archived && !$bypass) via orIf()",
        rule: "In Drupal's AccessResult::orIf(), forbidden() always wins over allowed(), and allowed() wins over neutral(). Return neutral() when your hook has no opinion.",
        source: "api.drupal.org — AccessResult::orIf() (Drupal 11.x)",
        simplification: "In core NodeAccessControlHandler, 'bypass node access' is evaluated before hook_entity_access(); here it is modeled explicitly in the hook condition.",
        examQuestion: {
          prompt: "Module A's hook_entity_access() returns AccessResult::allowed() and Module B returns AccessResult::forbidden(). What is the combined result?",
          choices: ["Allowed", "Forbidden", "Neutral (falls back to permissions)", "Depends on module weight"],
          answer: 1,
          explanation: "AccessResult::orIf() is commutative and forbidden() always takes precedence regardless of module weight."
        }
      }
    },
    {
      id: "access-2",
      game: "access-gate",
      number: 2,
      title: "Own Content vs Any Content",
      domain: "back-end",
      difficulty: "Foundational",
      objective: "Let Authors edit only their own Event drafts while Editors can edit any Event.",
      brief: "Currently Authors can edit each other's Event drafts. Tighten the permission matrix without breaking self-edits.",
      hints: [
        "Grant 'edit own event' to Author and reserve 'edit any event' for Editor."
      ],
      roles: [
        { id: "author", label: "Author" },
        { id: "editor", label: "Editor" }
      ],
      permissionPool: [
        { id: "edit own event", label: "edit own event content" },
        { id: "edit any event", label: "edit any event content" }
      ],
      hookModes: [
        { id: "neutral", label: "AccessResult::neutral() (defer to permissions)" },
        { id: "allow-all", label: "AccessResult::allowed()" }
      ],
      combineOps: ["orIf"],
      users: [
        { id: "u_sam", name: "Sam (Author)", role: "author" },
        { id: "u_pat", name: "Pat (Author)", role: "author" },
        { id: "u_ed", name: "Mia (Editor)", role: "editor" }
      ],
      resources: [
        { id: "e_sam", label: "Sam's Event", owner: "u_sam", ownPerm: "edit own event", requiredPerm: "edit any event" },
        { id: "e_pat", label: "Pat's Event", owner: "u_pat", ownPerm: "edit own event", requiredPerm: "edit any event" }
      ],
      expected: {
        "u_sam::e_sam": true, "u_sam::e_pat": false,
        "u_pat::e_sam": false, "u_pat::e_pat": true,
        "u_ed::e_sam": true, "u_ed::e_pat": true
      },
      initialState: {
        permissions: { author: ["edit any event"], editor: ["edit any event"] },
        hookMode: "neutral",
        combineOp: "orIf"
      },
      referenceSolution: {
        permissions: { author: ["edit own event"], editor: ["edit any event"] },
        hookMode: "neutral",
        combineOp: "orIf"
      },
      wrongSetups: [
        {
          name: "Authors have edit any",
          state: { permissions: { author: ["edit any event"], editor: ["edit any event"] }, hookMode: "neutral", combineOp: "orIf" },
          expectOutcome: "LEAK"
        }
      ],
      predictions: [
        { id: "PASS", label: "Authors edit only their own events; Editor edits both" },
        { id: "LEAK", label: "Authors can edit each other's events" },
        { id: "BROKEN", label: "An Author or Editor is blocked from an event they should edit" }
      ],
      failureDiagnoses: [
        { id: "too-broad", label: "edit any event (or allowed() hook) granted cross-author edit rights", correctFor: ["LEAK"] },
        { id: "missing-own", label: "Author needs edit own event content to edit their own node", correctFor: ["BROKEN"] }
      ],
      debrief: {
        referenceSummary: "Author: edit own event | Editor: edit any event | Hook: neutral()",
        rule: "Prefer built-in granular entity permissions ('edit own <bundle> content') over custom hooks whenever core already models the rule.",
        source: "Drupal.org — Users, roles, and permissions",
        simplification: "Core NodePermissions generates per-bundle create/edit own/edit any/delete permissions automatically.",
        examQuestion: {
          prompt: "Why should a custom hook_entity_access() return AccessResult::neutral() for entity types it does not care about?",
          choices: [
            "So other modules and core permissions can still grant or deny access",
            "Because neutral() immediately grants access",
            "Because neutral() is faster than forbidden() and blocks the user",
            "Drupal throws an exception if a hook returns allowed()"
          ],
          answer: 0,
          explanation: "Returning neutral() means 'no opinion', letting permissions and other hooks decide without accidentally granting or denying access."
        }
      }
    },
    {
      id: "access-3",
      game: "access-gate",
      number: 3,
      title: "andIf() vs orIf() Route Gate",
      domain: "back-end",
      difficulty: "Intermediate",
      objective: "Require BOTH the 'access department portal' permission AND matching user department.",
      brief: "A custom route access check must grant access ONLY when the user has the permission AND belongs to the resource's department.",
      hints: [
        "Compare orIf() (either check grants) vs andIf() (both checks must be allowed())."
      ],
      roles: [
        { id: "staff", label: "Staff" },
        { id: "intern", label: "Intern" }
      ],
      permissionPool: [
        { id: "access dept portal", label: "access department portal" }
      ],
      hookModes: [
        { id: "allow-department", label: "AccessResult::allowedIf($user->dept === $res->dept)" },
        { id: "forbid-other-department", label: "AccessResult::forbiddenIf($user->dept !== $res->dept)" }
      ],
      combineOps: ["orIf", "andIf"],
      users: [
        { id: "u_eng", name: "Dana (Staff · Eng)", role: "staff", department: "eng" },
        { id: "u_hr", name: "Kai (Staff · HR)", role: "staff", department: "hr" },
        { id: "u_int", name: "Eli (Intern · Eng)", role: "intern", department: "eng" }
      ],
      resources: [
        { id: "p_eng", label: "Eng Portal", requiredPerm: "access dept portal", department: "eng" }
      ],
      expected: {
        "u_eng::p_eng": true,
        "u_hr::p_eng": false,
        "u_int::p_eng": false
      },
      initialState: {
        permissions: { staff: ["access dept portal"], intern: [] },
        hookMode: "allow-department",
        combineOp: "orIf"
      },
      referenceSolution: {
        permissions: { staff: ["access dept portal"], intern: [] },
        hookMode: "allow-department",
        combineOp: "andIf"
      },
      wrongSetups: [
        {
          name: "orIf lets intern and HR in",
          state: { permissions: { staff: ["access dept portal"], intern: [] }, hookMode: "allow-department", combineOp: "orIf" },
          expectOutcome: "LEAK"
        }
      ],
      predictions: [
        { id: "PASS", label: "Only Dana (Staff + Eng) gets into the Eng Portal" },
        { id: "LEAK", label: "Kai (HR) or Eli (Intern) leaks into the Eng Portal" },
        { id: "BROKEN", label: "Dana is wrongly blocked" }
      ],
      failureDiagnoses: [
        { id: "or-leak", label: "orIf() grants access if EITHER check is allowed; andIf() requires BOTH", correctFor: ["LEAK"] },
        { id: "blocked", label: "Staff needs the permission and matching department check", correctFor: ["BROKEN"] }
      ],
      debrief: {
        referenceSummary: "Staff: access dept portal | Hook: allowedIf(same dept) | Combine: andIf()",
        rule: "AccessResult::andIf() returns allowed() ONLY when both operands are allowed(). In routing YAML, multiple requirements under 'requirements:' are implicitly combined with AND.",
        source: "api.drupal.org — AccessResult::andIf() (Drupal 11.x)",
        simplification: "If you use forbiddenIf() with orIf(), HR is blocked, but Intern still fails because permission is neutral; andIf() with allowedIf() expresses dual requirements directly.",
        examQuestion: {
          prompt: "What does AccessResult::allowed()->andIf(AccessResult::neutral()) return?",
          choices: ["Allowed", "Neutral", "Forbidden", "Throws InvalidArgumentException"],
          answer: 1,
          explanation: "andIf() requires BOTH results to be allowed(). allowed()->andIf(neutral()) returns neutral() (access denied)."
        }
      }
    },
    {
      id: "access-4",
      game: "access-gate",
      number: 4,
      title: "Cacheable AccessResult Metadata",
      domain: "back-end",
      difficulty: "Intermediate",
      objective: "Lock down the Billing Report route AND attach the right cacheability method so cached access checks don't leak across roles.",
      brief: "Your access callback checks $account->hasPermission('view billing'). Without cacheability metadata on the AccessResult, Drupal throws a LeakedCacheability or caches the wrong user's decision.",
      hints: [],
      roles: [
        { id: "member", label: "Member" },
        { id: "finance", label: "Finance" }
      ],
      permissionPool: [
        { id: "view billing", label: "view billing reports" }
      ],
      hookModes: [
        { id: "neutral", label: "AccessResult::neutral()" }
      ],
      combineOps: ["orIf"],
      cacheMetaOptions: [
        { id: "none", label: "None (no cache method called)" },
        { id: "cachePerPermissions", label: "->cachePerPermissions()" },
        { id: "cachePerUser", label: "->cachePerUser()" }
      ],
      requiredCacheMeta: "cachePerPermissions",
      users: [
        { id: "u_m", name: "Alex (Member)", role: "member" },
        { id: "u_f", name: "Priya (Finance)", role: "finance" }
      ],
      resources: [
        { id: "r_bill", label: "Billing Report", requiredPerm: "view billing" }
      ],
      expected: { "u_m::r_bill": false, "u_f::r_bill": true },
      initialState: {
        permissions: { member: [], finance: ["view billing"] },
        hookMode: "neutral",
        combineOp: "orIf",
        cacheMeta: "none"
      },
      referenceSolution: {
        permissions: { member: [], finance: ["view billing"] },
        hookMode: "neutral",
        combineOp: "orIf",
        cacheMeta: "cachePerPermissions"
      },
      wrongSetups: [
        {
          name: "Missing cachePerPermissions",
          state: { permissions: { member: [], finance: ["view billing"] }, hookMode: "neutral", combineOp: "orIf", cacheMeta: "none" },
          expectOutcome: "CACHE_BUG"
        }
      ],
      predictions: [
        { id: "PASS", label: "Finance accesses Billing Report and AccessResult varies safely by permissions" },
        { id: "CACHE_BUG", label: "Matrix passes, but missing cachePerPermissions() triggers a cacheability bug" },
        { id: "LEAK", label: "Member leaks into Billing Report" }
      ],
      failureDiagnoses: [
        { id: "cache-meta", label: "Permission-based AccessResult objects must call ->cachePerPermissions()", correctFor: ["CACHE_BUG"] },
        { id: "perm-leak", label: "Member role should not have view billing", correctFor: ["LEAK"] }
      ],
      debrief: {
        referenceSummary: "Finance: view billing | AccessResult::allowedIfHasPermission($account, 'view billing') (calls cachePerPermissions())",
        rule: "Always attach cacheability to AccessResult: use allowedIfHasPermission() (which calls cachePerPermissions()), ->cachePerUser() for user-ID checks, or ->addCacheableDependency($entity) when inspecting entity fields.",
        source: "Drupal.org — AccessResultInterface & Cacheability",
        simplification: "Using AccessResult::allowedIfHasPermission() automatically adds user.permissions context for you.",
        examQuestion: {
          prompt: "Your custom entity access check inspects $node->get('field_locked')->value. What must you call on the returned AccessResult?",
          choices: [
            "->addCacheableDependency($node)",
            "->cachePerPermissions()",
            "->setCacheMaxAge(0)",
            "Nothing; AccessResult is never cached"
          ],
          answer: 0,
          explanation: "Adding $node as a cacheable dependency attaches the node's cache tags so the access decision invalidates when field_locked changes."
        }
      }
    },
    {
      id: "access-5",
      game: "access-gate",
      number: 5,
      title: "Locked Contract Override",
      domain: "back-end",
      difficulty: "Expert",
      objective: "Allow Editors to edit unlocked contracts, block Editors on locked contracts, and still allow Admins on locked contracts.",
      brief: "Contracts have a boolean field_locked. Editors need to edit open contracts, but once locked, only Admins may touch them.",
      hints: [],
      roles: [
        { id: "editor", label: "Editor" },
        { id: "admin", label: "Admin" }
      ],
      permissionPool: [
        { id: "edit contract", label: "edit any contract content" }
      ],
      hookModes: [
        { id: "neutral-locked", label: "AccessResult::neutral() on locked" },
        { id: "forbid-locked-non-admin", label: "AccessResult::forbiddenIf($locked && !$isAdmin)" },
        { id: "allow-all", label: "AccessResult::allowed()" }
      ],
      combineOps: ["orIf"],
      cacheMetaOptions: [
        { id: "none", label: "None" },
        { id: "addCacheableDependency", label: "->addCacheableDependency($node)->cachePerUser()" }
      ],
      requiredCacheMeta: "addCacheableDependency",
      users: [
        { id: "u_ed", name: "Mia (Editor)", role: "editor" },
        { id: "u_adm", name: "Lee (Admin)", role: "admin" }
      ],
      resources: [
        { id: "c_open", label: "Open Contract", requiredPerm: "edit contract", locked: false },
        { id: "c_lock", label: "Locked Contract", requiredPerm: "edit contract", locked: true }
      ],
      expected: {
        "u_ed::c_open": true, "u_ed::c_lock": false,
        "u_adm::c_open": true, "u_adm::c_lock": true
      },
      initialState: {
        permissions: { editor: ["edit contract"], admin: ["edit contract"] },
        hookMode: "neutral-locked",
        combineOp: "orIf",
        cacheMeta: "none"
      },
      referenceSolution: {
        permissions: { editor: ["edit contract"], admin: ["edit contract"] },
        hookMode: "forbid-locked-non-admin",
        combineOp: "orIf",
        cacheMeta: "addCacheableDependency"
      },
      wrongSetups: [
        {
          name: "Neutral on locked",
          state: { permissions: { editor: ["edit contract"], admin: ["edit contract"] }, hookMode: "neutral-locked", combineOp: "orIf", cacheMeta: "addCacheableDependency" },
          expectOutcome: "LEAK"
        }
      ],
      predictions: [
        { id: "PASS", label: "Editors edit Open only, Admins edit both, cacheable on node" },
        { id: "LEAK", label: "Editor still edits Locked Contract" },
        { id: "CACHE_BUG", label: "Matrix works but lacks node cacheable dependency" }
      ],
      failureDiagnoses: [
        { id: "forbid-needed", label: "Must return forbidden() for non-admins on locked contracts to override the edit permission", correctFor: ["LEAK"] },
        { id: "missing-dep", label: "Must attach $node as cacheable dependency so unlocking invalidates the access cache", correctFor: ["CACHE_BUG"] }
      ],
      debrief: {
        referenceSummary: "Hook: forbiddenIf($locked && !$isAdmin)->addCacheableDependency($node)",
        rule: "To revoke access that a permission would otherwise grant, return AccessResult::forbidden() and attach the entity whose field drove the decision via addCacheableDependency($entity).",
        source: "api.drupal.org — AccessResult::forbiddenIf() (Drupal 11.x)",
        simplification: "Production code should check a permission like 'edit locked contracts' rather than hardcoding the 'admin' role machine name.",
        examQuestion: {
          prompt: "Which helper creates a forbidden result when $is_locked is true and neutral otherwise?",
          choices: [
            "AccessResult::forbiddenIf($is_locked)",
            "AccessResult::allowedIf(!$is_locked)",
            "AccessResult::neutralIf($is_locked)",
            "AccessResult::denyIf($is_locked)"
          ],
          answer: 0,
          explanation: "AccessResult::forbiddenIf($condition) returns forbidden when true and neutral when false — ideal for hook_entity_access()."
        }
      }
    },

    /* ================= TEMPLATE TARGET (5 levels) ================= */
    {
      id: "twig-1",
      game: "template-target",
      number: 1,
      title: "Event Teasers Only",
      domain: "front-end",
      difficulty: "Foundational",
      objective: "Choose the Twig template filename that styles Event teasers without affecting Event full pages or Article teasers.",
      brief: "Your theme needs a card layout for Event content type teasers (machine name: community_event, view mode: teaser).",
      hints: [
        "Node suggestion order: node--[nid]--[vm], node--[nid], node--[type]--[vm], node--[type], node--[vm], node.",
        "Remember: underscores (_) in machine names become hyphens (-) in Twig filenames!"
      ],
      existingTemplates: ["node.html.twig"],
      targets: [
        { id: "t1", label: "community_event #12 (teaser)", kind: "node", nid: 12, bundle: "community_event", viewMode: "teaser", wantHit: true },
        { id: "t2", label: "community_event #18 (teaser)", kind: "node", nid: 18, bundle: "community_event", viewMode: "teaser", wantHit: true },
        { id: "t3", label: "community_event #12 (full)", kind: "node", nid: 12, bundle: "community_event", viewMode: "full", wantHit: false },
        { id: "t4", label: "article #5 (teaser)", kind: "node", nid: 5, bundle: "article", viewMode: "teaser", wantHit: false }
      ],
      choices: [
        "node--community-event--teaser.html.twig",
        "node--community_event--teaser.html.twig",
        "node--community-event.html.twig",
        "node--teaser.html.twig",
        "node--12--teaser.html.twig"
      ],
      initialState: { template: "node--community-event.html.twig" },
      referenceSolution: { template: "node--community-event--teaser.html.twig" },
      wrongSetups: [
        { name: "Underscore trap", state: { template: "node--community_event--teaser.html.twig" }, expectOutcome: "INVALID_SYNTAX" },
        { name: "Too broad (type only)", state: { template: "node--community-event.html.twig" }, expectOutcome: "COLLATERAL" },
        { name: "Too narrow (nid 12)", state: { template: "node--12--teaser.html.twig" }, expectOutcome: "MISSED" }
      ],
      predictions: [
        { id: "PASS", label: "Hits both Event teasers and skips full pages and Article teasers" },
        { id: "COLLATERAL", label: "Too broad — also hits Event full page or Article teaser" },
        { id: "MISSED", label: "Too narrow — misses one or both Event teasers" },
        { id: "INVALID_SYNTAX", label: "Underscore in filename fails to match any render" }
      ],
      failureDiagnoses: [
        { id: "underscore", label: "Drupal converts underscores to hyphens in template filenames", correctFor: ["INVALID_SYNTAX"] },
        { id: "broad", label: "Omitting --teaser or --community-event caused collateral hits", correctFor: ["COLLATERAL"] },
        { id: "narrow", label: "Targeting node--12 only matched one node instead of all Event teasers", correctFor: ["MISSED"] }
      ],
      debrief: {
        referenceSummary: "node--community-event--teaser.html.twig",
        rule: "Drupal node templates follow node--[type]--[view-mode].html.twig with all underscores converted to hyphens.",
        source: "Drupal.org — Twig Template naming conventions (Nodes)",
        simplification: "You can inspect live suggestions in HTML comments by enabling Twig debug in services.yml (or Drupal 11's Development Settings UI).",
        examQuestion: {
          prompt: "Which template file targets the 'card' view mode of a content type whose machine name is 'press_release'?",
          choices: [
            "node--press-release--card.html.twig",
            "node--press_release--card.html.twig",
            "node--card--press-release.html.twig",
            "press-release--node--card.html.twig"
          ],
          answer: 0,
          explanation: "The order is always node--[content-type]--[view-mode].html.twig with underscores converted to hyphens."
        }
      }
    },
    {
      id: "twig-2",
      game: "template-target",
      number: 2,
      title: "Page Template & Path Alias Trap",
      domain: "front-end",
      difficulty: "Foundational",
      objective: "Target the page wrapper for /about-us (whose internal path is /node/7) without hitting other nodes.",
      brief: "Editors gave node 7 the clean path alias /about-us. Pick the page template that Drupal core actually suggests for it.",
      hints: [
        "Core page suggestions are derived from the INTERNAL path (/node/7), never from the URL alias (/about-us)!"
      ],
      existingTemplates: ["page.html.twig"],
      targets: [
        { id: "p1", label: "About Us (alias: /about-us, internal: /node/7)", kind: "page", internalPath: "/node/7", isFront: false, wantHit: true },
        { id: "p2", label: "Contact (alias: /contact, internal: /node/9)", kind: "page", internalPath: "/node/9", isFront: false, wantHit: false },
        { id: "p3", label: "Homepage (front)", kind: "page", internalPath: "/node/1", isFront: true, wantHit: false }
      ],
      choices: [
        "page--node--7.html.twig",
        "page--about-us.html.twig",
        "page--node--%.html.twig",
        "page--node.html.twig",
        "page--front.html.twig"
      ],
      initialState: { template: "page--about-us.html.twig" },
      referenceSolution: { template: "page--node--7.html.twig" },
      wrongSetups: [
        { name: "Path alias trap", state: { template: "page--about-us.html.twig" }, expectOutcome: "MISSED" },
        { name: "Wildcard node %", state: { template: "page--node--%.html.twig" }, expectOutcome: "COLLATERAL" }
      ],
      predictions: [
        { id: "PASS", label: "Hits only /node/7 (About Us)" },
        { id: "MISSED", label: "Misses About Us because Drupal ignores path aliases" },
        { id: "COLLATERAL", label: "Also matches Contact or Homepage" }
      ],
      failureDiagnoses: [
        { id: "alias", label: "Core page--* suggestions use the internal path (/node/7), not the path alias (/about-us)", correctFor: ["MISSED"] },
        { id: "broad", label: "page--node--% or page--node matches all node pages", correctFor: ["COLLATERAL"] }
      ],
      debrief: {
        referenceSummary: "page--node--7.html.twig",
        rule: "Drupal core generates page--* theme suggestions from the internal route path (e.g. /node/7 → page--node--7.html.twig), never from path aliases.",
        source: "Drupal.org — Twig Template naming conventions (Page template)",
        simplification: "To target by content type on page.html.twig (e.g. page--event.html.twig), you must add a custom suggestion in hook_theme_suggestions_page_alter().",
        examQuestion: {
          prompt: "Node 15 has the path alias /events/annual-gala. Which page template suggestion does Drupal core generate by default?",
          choices: [
            "page--node--15.html.twig",
            "page--events--annual-gala.html.twig",
            "page--event.html.twig",
            "page--annual-gala.html.twig"
          ],
          answer: 0,
          explanation: "Core page suggestions use the internal path (/node/15), not aliases and not content types."
        }
      }
    },
    {
      id: "twig-3",
      game: "template-target",
      number: 3,
      title: "Field Specificity Surgery",
      domain: "front-end",
      difficulty: "Intermediate",
      objective: "Customize field_summary ONLY on Event nodes, leaving field_summary on Article nodes and other text fields untouched.",
      brief: "Both Event and Article share the reusable field_summary (type: text_long). Style it exclusively on Event.",
      hints: [
        "Field order: field--[entity]--[field-name]--[bundle], field--[entity]--[field-name], field--[entity]--[bundle], field--[field-name], field--[field-type], field."
      ],
      existingTemplates: ["field.html.twig"],
      targets: [
        { id: "f1", label: "node.event.field_summary (text_long)", kind: "field", entityType: "node", bundle: "event", fieldName: "field_summary", fieldType: "text_long", wantHit: true },
        { id: "f2", label: "node.article.field_summary (text_long)", kind: "field", entityType: "node", bundle: "article", fieldName: "field_summary", fieldType: "text_long", wantHit: false },
        { id: "f3", label: "node.event.body (text_long)", kind: "field", entityType: "node", bundle: "event", fieldName: "body", fieldType: "text_long", wantHit: false }
      ],
      choices: [
        "field--node--field-summary--event.html.twig",
        "field--node--field-summary.html.twig",
        "field--node--event.html.twig",
        "field--field-summary.html.twig",
        "field--text-long.html.twig"
      ],
      initialState: { template: "field--node--field-summary.html.twig" },
      referenceSolution: { template: "field--node--field-summary--event.html.twig" },
      wrongSetups: [
        { name: "Hits article summary too", state: { template: "field--node--field-summary.html.twig" }, expectOutcome: "COLLATERAL" },
        { name: "Hits event body too", state: { template: "field--node--event.html.twig" }, expectOutcome: "COLLATERAL" }
      ],
      predictions: [
        { id: "PASS", label: "Hits only Event's field_summary" },
        { id: "COLLATERAL", label: "Also overrides Article's field_summary or Event's body" },
        { id: "MISSED", label: "Misses Event's field_summary" }
      ],
      failureDiagnoses: [
        { id: "missing-bundle", label: "Without --event (or --field-summary), the template matched other bundles or fields", correctFor: ["COLLATERAL"] }
      ],
      debrief: {
        referenceSummary: "field--node--field-summary--event.html.twig",
        rule: "The most specific core field suggestion is field--[entity-type]--[field-name]--[bundle].html.twig (note: field-name comes BEFORE bundle!).",
        source: "Drupal.org — Twig Template naming conventions (Fields)",
        simplification: "Base fields like 'title' omit the 'field-' prefix (field--node--title--event.html.twig), whereas Field UI fields keep 'field-'.",
        examQuestion: {
          prompt: "What is the exact segment order for the most specific Drupal 11 core field Twig template?",
          choices: [
            "field--[entity-type]--[field-name]--[bundle].html.twig",
            "field--[entity-type]--[bundle]--[field-name].html.twig",
            "field--[bundle]--[field-name].html.twig",
            "field--[field-type]--[field-name]--[bundle].html.twig"
          ],
          answer: 0,
          explanation: "Core places entity-type, then field-name, then bundle: field--node--field-summary--event.html.twig."
        }
      }
    },
    {
      id: "twig-4",
      game: "template-target",
      number: 4,
      title: "Shadowed by an Existing Template",
      domain: "front-end",
      difficulty: "Intermediate",
      objective: "Override node 42's full page even though the theme ALREADY contains node--42.html.twig.",
      brief: "Someone previously added node--42.html.twig to the theme. You need a template that wins specifically for node 42's full view mode without touching its teaser.",
      hints: [],
      existingTemplates: ["node.html.twig", "node--42.html.twig"],
      targets: [
        { id: "n1", label: "event #42 (full)", kind: "node", nid: 42, bundle: "event", viewMode: "full", wantHit: true },
        { id: "n2", label: "event #42 (teaser)", kind: "node", nid: 42, bundle: "event", viewMode: "teaser", wantHit: false },
        { id: "n3", label: "event #43 (full)", kind: "node", nid: 43, bundle: "event", viewMode: "full", wantHit: false }
      ],
      choices: [
        "node--42--full.html.twig",
        "node--event--full.html.twig",
        "node--full.html.twig",
        "node--event.html.twig"
      ],
      initialState: { template: "node--event--full.html.twig" },
      referenceSolution: { template: "node--42--full.html.twig" },
      wrongSetups: [
        { name: "Shadowed by node--42", state: { template: "node--event--full.html.twig" }, expectOutcome: "COLLATERAL" }
      ],
      predictions: [
        { id: "PASS", label: "Wins over node--42.html.twig on full view only" },
        { id: "SHADOWED", label: "Existing node--42.html.twig takes higher priority and shadows it" },
        { id: "COLLATERAL", label: "Matches event #43 as well (and still loses on #42)" }
      ],
      failureDiagnoses: [
        { id: "shadow", label: "node--42.html.twig is more specific than node--event--full.html.twig; only node--42--full.html.twig beats it", correctFor: ["SHADOWED", "COLLATERAL"] }
      ],
      debrief: {
        referenceSummary: "node--42--full.html.twig",
        rule: "Drupal always picks the MOST specific existing template: node--[nid]--[vm] beats node--[nid], which beats node--[type]--[vm].",
        source: "Drupal.org — Twig Template naming conventions (Nodes)",
        simplification: "Subthemes also override base themes at the same suggestion level; here all templates are in one active theme.",
        examQuestion: {
          prompt: "Both node--42.html.twig and node--event--full.html.twig exist in the active theme. Which template renders /node/42 (an Event in full view mode)?",
          choices: [
            "node--42.html.twig",
            "node--event--full.html.twig",
            "node.html.twig",
            "Drupal merges both templates"
          ],
          answer: 0,
          explanation: "Node ID suggestions (node--42) rank higher in specificity than content-type + view-mode suggestions (node--event--full)."
        }
      }
    },
    {
      id: "twig-5",
      game: "template-target",
      number: 5,
      title: "Block Plugin vs Block Instance",
      domain: "front-end",
      difficulty: "Expert",
      objective: "Target ONLY the 'olivero_main_menu' block instance without affecting the footer menu block from the same system_menu_block plugin.",
      brief: "Both the Main Navigation and Footer Navigation blocks come from provider 'system' and base plugin 'system_menu_block'. Target just the main nav instance.",
      hints: [],
      existingTemplates: ["block.html.twig"],
      targets: [
        { id: "b1", label: "Main Nav (id: olivero_main_menu, plugin: system_menu_block__main)", kind: "block", blockId: "olivero_main_menu", pluginId: "system_menu_block__main", basePluginId: "system_menu_block", provider: "system", wantHit: true },
        { id: "b2", label: "Footer Nav (id: olivero_footer_menu, plugin: system_menu_block__footer)", kind: "block", blockId: "olivero_footer_menu", pluginId: "system_menu_block__footer", basePluginId: "system_menu_block", provider: "system", wantHit: false }
      ],
      choices: [
        "block--olivero-main-menu.html.twig",
        "block--system-menu-block.html.twig",
        "block--system.html.twig",
        "block--olivero_main_menu.html.twig"
      ],
      initialState: { template: "block--system-menu-block.html.twig" },
      referenceSolution: { template: "block--olivero-main-menu.html.twig" },
      wrongSetups: [
        { name: "Base plugin hits both menus", state: { template: "block--system-menu-block.html.twig" }, expectOutcome: "COLLATERAL" },
        { name: "Underscore trap", state: { template: "block--olivero_main_menu.html.twig" }, expectOutcome: "INVALID_SYNTAX" }
      ],
      predictions: [
        { id: "PASS", label: "Targets only the Main Nav block instance" },
        { id: "COLLATERAL", label: "Hits both Main Nav and Footer Nav" },
        { id: "INVALID_SYNTAX", label: "Underscore fails to match" }
      ],
      failureDiagnoses: [
        { id: "plugin-broad", label: "block--system-menu-block matches every menu block; use the block config ID", correctFor: ["COLLATERAL"] },
        { id: "underscore", label: "Replace underscores with hyphens in block--olivero-main-menu.html.twig", correctFor: ["INVALID_SYNTAX"] }
      ],
      debrief: {
        referenceSummary: "block--olivero-main-menu.html.twig",
        rule: "Block template specificity runs: block--[block-id] → block--[plugin-derivative] → block--[base-plugin] → block--[provider] → block.",
        source: "Drupal 11 core — block_theme_suggestions_block()",
        simplification: "Note that block--[block-id] is tied to the block placement's machine name in the active theme.",
        examQuestion: {
          prompt: "Which block Twig template suggestion is MOST specific in Drupal 11 core?",
          choices: [
            "block--[block-config-id].html.twig",
            "block--[provider-module].html.twig",
            "block--[base-plugin-id].html.twig",
            "block--[region-name].html.twig"
          ],
          answer: 0,
          explanation: "The block placement's config ID is the most specific core suggestion (core does not generate region-based block templates by default)."
        }
      }
    }
  ];

  if (typeof module !== "undefined" && module.exports) {
    module.exports = LEVELS_CORE_A;
  }
  root.LAB_LEVELS_CORE_A = LEVELS_CORE_A;
})(typeof window !== "undefined" ? window : globalThis);

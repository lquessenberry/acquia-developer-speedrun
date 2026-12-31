/* Systems Lab data-driven levels: Views Bench, Service Wire, Security Shield, Storage Router (16 levels) */
(function (root) {
  const LEVELS_EXTRA = [
  {
    "id": "views-1",
    "game": "views-bench",
    "number": 1,
    "title": "Multi-Tag Relationship Duplicate Rows",
    "domain": "site-building",
    "difficulty": "Foundational",
    "objective": "Show each Event once when joining its multi-value Taxonomy Tags relationship, eliminating duplicate rows.",
    "brief": "Event #10 has 2 tags (Drupal, PHP) and Event #11 has 1 tag (Drupal). Joining field_tags currently prints Event #10 twice!",
    "hints": [
      "A 1-to-many Views relationship creates a SQL JOIN row per referenced term. Enable Distinct (or Aggregation) to deduplicate."
    ],
    "dataset": [
      {
        "nid": 10,
        "title": "DrupalCon Workshop",
        "status": 1,
        "type": "event",
        "links": {
          "tags": [
            {
              "tid": 1,
              "name": "Drupal"
            },
            {
              "tid": 2,
              "name": "PHP"
            }
          ]
        }
      },
      {
        "nid": 11,
        "title": "Local Meetup",
        "status": 1,
        "type": "event",
        "links": {
          "tags": [
            {
              "tid": 1,
              "name": "Drupal"
            }
          ]
        }
      }
    ],
    "options": {
      "relationships": [
        {
          "value": "none",
          "label": "None"
        },
        {
          "value": "tags",
          "label": "Content: field_tags (Taxonomy term)"
        }
      ],
      "filters": [
        {
          "value": "none",
          "label": "None"
        },
        {
          "value": "published",
          "label": "Published = Yes"
        }
      ],
      "contextuals": [
        {
          "value": "none",
          "label": "None"
        }
      ]
    },
    "expectedNids": [
      10,
      11
    ],
    "initialState": {
      "views": {
        "relationship": "tags",
        "requireRelationship": false,
        "filter": "published",
        "distinct": false,
        "contextual": "none"
      }
    },
    "referenceSolution": {
      "views": {
        "relationship": "tags",
        "requireRelationship": false,
        "filter": "published",
        "distinct": true,
        "contextual": "none"
      }
    },
    "wrongSetups": [
      {
        "name": "Without distinct",
        "state": {
          "views": {
            "relationship": "tags",
            "requireRelationship": false,
            "filter": "published",
            "distinct": false,
            "contextual": "none"
          }
        },
        "expectOutcome": "DUPLICATES"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Each event appears exactly once (IDs 10, 11)"
      },
      {
        "id": "DUPLICATES",
        "label": "Event #10 appears twice due to the 1-to-many tag join"
      },
      {
        "id": "MISSING_ROWS",
        "label": "An event is dropped from the results"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "dupe",
        "label": "Multi-value relationships multiply rows in SQL; enable Distinct or Aggregation",
        "correctFor": [
          "DUPLICATES"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Relationship: field_tags + Query settings: Distinct = ON",
      "rule": "Joining a multi-value Entity Reference or Taxonomy relationship in Views multiplies base rows in SQL. Use Query Settings → Distinct (or Aggregation) to deduplicate.",
      "source": "Drupal.org — Views Query settings & Relationships",
      "simplification": "If you also display the joined term name as a field, Distinct alone won't collapse distinct term strings — use Aggregation or the node's own field formatter instead.",
      "examQuestion": {
        "prompt": "After adding a Relationship to a multi-value Taxonomy field in Views, nodes with 3 tags appear 3 times. What fixes this?",
        "choices": [
          "Enable Distinct in Views Query settings (or use Aggregation) instead of displaying raw joined term rows",
          "Check 'Require this relationship'",
          "Increase the pager items per page",
          "Switch the Display format to Unformatted list"
        ],
        "answer": 0,
        "explanation": "A 1-to-many SQL join produces one row per tag; Distinct or Aggregation collapses duplicate base entity rows."
      }
    }
  },
  {
    "id": "views-2",
    "game": "views-bench",
    "number": 2,
    "title": "Require Relationship (INNER vs LEFT JOIN)",
    "domain": "site-building",
    "difficulty": "Foundational",
    "objective": "List ALL published Events — including Community Events that do NOT have a Sponsor assigned yet.",
    "brief": "Event #21 has a Sponsor, while Event #22 has no Sponsor. Checking 'Require this relationship' turned the LEFT JOIN into an INNER JOIN and dropped Event #22!",
    "hints": [
      "Unchecking 'Require this relationship' keeps it as a LEFT JOIN so rows without a related Sponsor still appear."
    ],
    "dataset": [
      {
        "nid": 21,
        "title": "Sponsored Summit",
        "status": 1,
        "type": "event",
        "links": {
          "sponsor": [
            {
              "id": 1,
              "name": "Acme"
            }
          ]
        }
      },
      {
        "nid": 22,
        "title": "Volunteer Meetup (No Sponsor)",
        "status": 1,
        "type": "event",
        "links": {
          "sponsor": []
        }
      },
      {
        "nid": 23,
        "title": "Draft Event",
        "status": 0,
        "type": "event",
        "links": {
          "sponsor": []
        }
      }
    ],
    "options": {
      "relationships": [
        {
          "value": "none",
          "label": "None"
        },
        {
          "value": "sponsor",
          "label": "Content: field_sponsor"
        }
      ],
      "filters": [
        {
          "value": "none",
          "label": "None"
        },
        {
          "value": "published",
          "label": "Published = Yes"
        }
      ],
      "contextuals": [
        {
          "value": "none",
          "label": "None"
        }
      ]
    },
    "expectedNids": [
      21,
      22
    ],
    "initialState": {
      "views": {
        "relationship": "sponsor",
        "requireRelationship": true,
        "filter": "published",
        "distinct": false,
        "contextual": "none"
      }
    },
    "referenceSolution": {
      "views": {
        "relationship": "sponsor",
        "requireRelationship": false,
        "filter": "published",
        "distinct": false,
        "contextual": "none"
      }
    },
    "wrongSetups": [
      {
        "name": "Required relationship drops unsponsored",
        "state": {
          "views": {
            "relationship": "sponsor",
            "requireRelationship": true,
            "filter": "published",
            "distinct": false,
            "contextual": "none"
          }
        },
        "expectOutcome": "MISSING_ROWS"
      },
      {
        "name": "Missing published filter",
        "state": {
          "views": {
            "relationship": "sponsor",
            "requireRelationship": false,
            "filter": "none",
            "distinct": false,
            "contextual": "none"
          }
        },
        "expectOutcome": "EXTRA_ROWS"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Both published events (21, 22) appear; draft (23) stays hidden"
      },
      {
        "id": "MISSING_ROWS",
        "label": "Unsponsored Event #22 is dropped by INNER JOIN"
      },
      {
        "id": "EXTRA_ROWS",
        "label": "Unpublished Draft #23 leaks into the listing"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "inner",
        "label": "'Require this relationship' uses an INNER JOIN, dropping events without a sponsor",
        "correctFor": [
          "MISSING_ROWS"
        ]
      },
      {
        "id": "pub",
        "label": "Add the Published = Yes filter to exclude Draft #23",
        "correctFor": [
          "EXTRA_ROWS"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Relationship: field_sponsor (Require = OFF / LEFT JOIN) + Filter: Published = Yes",
      "rule": "In Views, 'Require this relationship' switches a LEFT JOIN to an INNER JOIN, excluding any base row that lacks a related entity.",
      "source": "Drupal.org — Views Relationships",
      "simplification": "Views displays the generated SQL when 'Show the SQL query' is enabled under Views settings.",
      "examQuestion": {
        "prompt": "What SQL change occurs when you check 'Require this relationship' on a Views Relationship?",
        "choices": [
          "The join changes from LEFT JOIN to INNER JOIN, hiding base rows that have no matching related entity",
          "The query adds ORDER BY DESC",
          "Views enables caching on the relationship",
          "It converts the relationship into an exposed filter"
        ],
        "answer": 0,
        "explanation": "Requiring a relationship turns the LEFT JOIN into an INNER JOIN, filtering out rows with NULL on the joined table."
      }
    }
  },
  {
    "id": "views-3",
    "game": "views-bench",
    "number": 3,
    "title": "Contextual Filter From URL Argument",
    "domain": "site-building",
    "difficulty": "Intermediate",
    "objective": "Filter the `/events/topic/5` View dynamically to show only published Events tagged with Term ID 5 from the URL.",
    "brief": "URL argument is `5` (Taxonomy Term ID). Wire the Relationship and Contextual Filter so only Events tagged with Term 5 render.",
    "hints": [
      "Contextual filters pull values from the URL path (or default context like Current User) rather than a static filter."
    ],
    "urlArg": "5",
    "dataset": [
      {
        "nid": 31,
        "title": "Twig Workshop",
        "status": 1,
        "type": "event",
        "links": {
          "tags": [
            {
              "tid": 5,
              "name": "Theming"
            }
          ]
        }
      },
      {
        "nid": 32,
        "title": "SQL Deep Dive",
        "status": 1,
        "type": "event",
        "links": {
          "tags": [
            {
              "tid": 8,
              "name": "Backend"
            }
          ]
        }
      },
      {
        "nid": 33,
        "title": "Draft Theming Talk",
        "status": 0,
        "type": "event",
        "links": {
          "tags": [
            {
              "tid": 5,
              "name": "Theming"
            }
          ]
        }
      }
    ],
    "options": {
      "relationships": [
        {
          "value": "none",
          "label": "None"
        },
        {
          "value": "tags",
          "label": "Content: field_tags"
        }
      ],
      "filters": [
        {
          "value": "none",
          "label": "None"
        },
        {
          "value": "published",
          "label": "Published = Yes"
        }
      ],
      "contextuals": [
        {
          "value": "none",
          "label": "None"
        },
        {
          "value": "term_id",
          "label": "Taxonomy term: Term ID (from URL)"
        },
        {
          "value": "author_uid",
          "label": "Content: Author UID"
        }
      ]
    },
    "expectedNids": [
      31
    ],
    "initialState": {
      "views": {
        "relationship": "none",
        "requireRelationship": false,
        "filter": "published",
        "distinct": false,
        "contextual": "none"
      }
    },
    "referenceSolution": {
      "views": {
        "relationship": "tags",
        "requireRelationship": false,
        "filter": "published",
        "distinct": false,
        "contextual": "term_id"
      }
    },
    "wrongSetups": [
      {
        "name": "No contextual filter",
        "state": {
          "views": {
            "relationship": "tags",
            "requireRelationship": false,
            "filter": "published",
            "distinct": false,
            "contextual": "none"
          }
        },
        "expectOutcome": "EXTRA_ROWS"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Only published Theming Event #31 is returned for /events/topic/5"
      },
      {
        "id": "EXTRA_ROWS",
        "label": "Events from other topics or drafts appear"
      },
      {
        "id": "MISSING_ROWS",
        "label": "Expected Event #31 is missing"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "ctx-f",
        "label": "Join field_tags and add Contextual Filter 'Term ID' to match URL argument 5",
        "correctFor": [
          "EXTRA_ROWS",
          "MISSING_ROWS"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Relationship: field_tags + Contextual Filter: Term ID + Filter: Published = Yes",
      "rule": "Contextual Filters dynamically filter a View using URL path segments or default values (like Content ID from URL or Logged-in User ID) instead of hardcoded Filter Criteria.",
      "source": "Drupal.org — Views Contextual filters",
      "simplification": "On node tables, Drupal also provides 'Content: Has taxonomy term ID' directly without manually adding the relationship.",
      "examQuestion": {
        "prompt": "You want a View block on a user profile page (/user/14) to list only articles authored by user 14. Which Views feature do you use?",
        "choices": [
          "Contextual Filter on Author UID with Default Value: 'User ID from route context'",
          "Exposed Filter on Author UID",
          "Sort Criteria on Author UID",
          "A new Display mode"
        ],
        "answer": 0,
        "explanation": "Block displays have no URL path of their own, so a Contextual Filter with 'Provide default value → User ID from route context' pulls user 14 automatically."
      }
    }
  },
  {
    "id": "views-4",
    "game": "views-bench",
    "number": 4,
    "title": "Filtering by Joined Author Status",
    "domain": "site-building",
    "difficulty": "Expert",
    "objective": "List only Events whose Author account is currently Active (excluding blocked authors).",
    "brief": "Event #41 is authored by an active user; Event #42 is authored by a blocked user. Join the Author relationship and filter on author status.",
    "hints": [],
    "dataset": [
      {
        "nid": 41,
        "title": "Active Author Event",
        "status": 1,
        "type": "event",
        "links": {
          "author": [
            {
              "uid": 2,
              "active": true
            }
          ]
        }
      },
      {
        "nid": 42,
        "title": "Blocked Author Event",
        "status": 1,
        "type": "event",
        "links": {
          "author": [
            {
              "uid": 9,
              "active": false
            }
          ]
        }
      }
    ],
    "options": {
      "relationships": [
        {
          "value": "none",
          "label": "None"
        },
        {
          "value": "author",
          "label": "Content: Author (User entity)"
        }
      ],
      "filters": [
        {
          "value": "none",
          "label": "None"
        },
        {
          "value": "published",
          "label": "Published = Yes"
        },
        {
          "value": "author_active",
          "label": "User: Active = Yes (uses Author relationship)"
        }
      ],
      "contextuals": [
        {
          "value": "none",
          "label": "None"
        }
      ]
    },
    "expectedNids": [
      41
    ],
    "initialState": {
      "views": {
        "relationship": "none",
        "requireRelationship": false,
        "filter": "published",
        "distinct": false,
        "contextual": "none"
      }
    },
    "referenceSolution": {
      "views": {
        "relationship": "author",
        "requireRelationship": true,
        "filter": "author_active",
        "distinct": false,
        "contextual": "none"
      }
    },
    "wrongSetups": [
      {
        "name": "Published filter only",
        "state": {
          "views": {
            "relationship": "none",
            "requireRelationship": false,
            "filter": "published",
            "distinct": false,
            "contextual": "none"
          }
        },
        "expectOutcome": "EXTRA_ROWS"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Only Active Author Event #41 appears"
      },
      {
        "id": "EXTRA_ROWS",
        "label": "Blocked Author Event #42 still leaks into the View"
      },
      {
        "id": "MISSING_ROWS",
        "label": "Both events are dropped because Author relationship wasn't joined"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "author-rel",
        "label": "User fields/filters require adding the Content: Author relationship first",
        "correctFor": [
          "EXTRA_ROWS",
          "MISSING_ROWS"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Relationship: Content: Author + Filter: User: Active = Yes",
      "rule": "A View's base table (node) only exposes node fields by default. To filter, sort, or display properties of a referenced entity (like the Author's active status or email), add a Relationship first.",
      "source": "Drupal.org — Views Relationships",
      "simplification": "In production you would typically keep both Published = Yes AND User: Active = Yes filters.",
      "examQuestion": {
        "prompt": "In a Content View, why isn't 'User: Roles' available under Filter Criteria until you add a Relationship?",
        "choices": [
          "The base table is node_field_data; adding the 'Author' relationship joins users_field_data so user filters become available",
          "Views cannot filter by user roles at all",
          "User roles are stored in Twig templates",
          "You must enable the Aggregation toggle first"
        ],
        "answer": 0,
        "explanation": "Relationships join related entity tables into the View so their fields, filters, and sorts become selectable."
      }
    }
  },
  {
    "id": "di-1",
    "game": "service-wire",
    "number": 1,
    "title": "Drupal 11 Service Injection & Autowire",
    "domain": "back-end",
    "difficulty": "Foundational",
    "objective": "Wire EventNotifier in my_events.services.yml so Drupal 11 injects EntityTypeManager and Logger cleanly without static \\Drupal::service() calls.",
    "brief": "Your service class `Drupal\\my_events\\EventNotifier` type-hints `EntityTypeManagerInterface` and `LoggerChannelInterface` in `__construct()`.",
    "hints": [
      "In Drupal 11, setting `autowire: true` resolves type-hinted core interfaces automatically, or you can pass explicit `@entity_type.manager` arguments.",
      "Never call \\Drupal::service() inside a service class — inject dependencies via the constructor so unit tests can mock them."
    ],
    "slots": [
      {
        "id": "service_arg",
        "label": "Entity Manager Injection in *.services.yml",
        "options": [
          {
            "value": "@entity_type.manager",
            "label": "arguments: ['@entity_type.manager', '@logger.channel.my_events']"
          },
          {
            "value": "@entity.manager",
            "label": "arguments: ['@entity.manager']"
          },
          {
            "value": "static_drupal",
            "label": "No arguments — call \\Drupal::entityTypeManager() inside methods"
          }
        ]
      },
      {
        "id": "autowire_flag",
        "label": "Drupal 11 Autowiring Option",
        "options": [
          {
            "value": "autowire_true",
            "label": "autowire: true (with #[Autowire(service: 'logger.channel.my_events')])"
          },
          {
            "value": "autowire_false",
            "label": "Disable container and instantiate with `new EventNotifier()`"
          }
        ]
      }
    ],
    "checks": [
      {
        "slotId": "service_arg",
        "accept": "@entity_type.manager",
        "failOutcome": "DI_ERROR",
        "passLabel": "Valid Drupal 11 service IDs",
        "failLabel": "Service wiring error",
        "failReasons": {
          "@entity.manager": "ServiceNotFoundException: 'entity.manager' was removed in Drupal 9+. Use '@entity_type.manager'.",
          "static_drupal": "Anti-pattern: static \\Drupal:: calls break UnitTestCase isolation and hide dependencies."
        },
        "defaultFail": "Inject '@entity_type.manager'."
      },
      {
        "slotId": "autowire_flag",
        "accept": "autowire_true",
        "failOutcome": "DI_ERROR",
        "passLabel": "Container-managed autowire support",
        "failLabel": "Bypasses Symfony DI container",
        "failReasons": {
          "autowire_false": "Manual `new` breaks dependency injection, service decoration, and container compilation."
        },
        "defaultFail": "Let the DI container manage instantiation."
      }
    ],
    "initialState": {
      "slots": {
        "service_arg": "@entity.manager",
        "autowire_flag": "autowire_false"
      }
    },
    "referenceSolution": {
      "slots": {
        "service_arg": "@entity_type.manager",
        "autowire_flag": "autowire_true"
      }
    },
    "wrongSetups": [
      {
        "name": "Removed entity.manager",
        "state": {
          "slots": {
            "service_arg": "@entity.manager",
            "autowire_flag": "autowire_true"
          }
        },
        "expectOutcome": "DI_ERROR"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Container compiles cleanly and injects EntityTypeManagerInterface"
      },
      {
        "id": "DI_ERROR",
        "label": "ServiceNotFoundException or untestable DI anti-pattern"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "etm",
        "label": "Drupal 11 uses @entity_type.manager (not @entity.manager) and constructor DI / autowire: true",
        "correctFor": [
          "DI_ERROR"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Inject @entity_type.manager + autowire: true (#[Autowire] for non-unique services like logger channels)",
      "rule": "Drupal 11 supports Symfony autowiring (`autowire: true` in `*.services.yml`) and the `#[Autowire(service: '...')]` PHP attribute for disambiguating services like logger channels.",
      "source": "Drupal.org — Services and dependency injection (Autowiring in Drupal 10.2+/11)",
      "simplification": "Controllers extend ControllerBase and use `create(ContainerInterface $container)` (or AutowireTrait in Drupal 10.2+/11) for DI.",
      "examQuestion": {
        "prompt": "In Drupal 11, which PHP attribute lets an autowired service or controller specify an exact service ID for a constructor parameter whose interface has multiple implementations (like a logger channel)?",
        "choices": [
          "#[Autowire(service: 'logger.channel.my_module')]",
          "#[Inject('logger.channel.my_module')]",
          "#[ServiceTag('logger')]",
          "#[Hook('logger')]"
        ],
        "answer": 0,
        "explanation": "Drupal 11 uses Symfony's #[Autowire(service: '...')] attribute to bind a specific service ID during autowiring."
      }
    }
  },
  {
    "id": "di-2",
    "game": "service-wire",
    "number": 2,
    "title": "EventSubscriber Priority Direction",
    "domain": "back-end",
    "difficulty": "Foundational",
    "objective": "Configure your KernelEvents::REQUEST subscriber so it runs BEFORE Drupal's RouterListener (priority 32) and is registered with the right service tag.",
    "brief": "Your redirect subscriber needs to inspect incoming requests BEFORE routing runs (RouterListener priority = 32).",
    "hints": [
      "In Symfony EventDispatcher, HIGHER priority integers run FIRST (unlike Drupal module weights/render #weight where lower numbers run first!)."
    ],
    "slots": [
      {
        "id": "service_tag",
        "label": "Service Tag in *.services.yml",
        "options": [
          {
            "value": "event_subscriber",
            "label": "tags: [{ name: event_subscriber }]"
          },
          {
            "value": "hook_listener",
            "label": "tags: [{ name: hook_listener }]"
          }
        ]
      },
      {
        "id": "priority",
        "label": "getSubscribedEvents() Priority vs RouterListener (32)",
        "options": [
          {
            "value": "50",
            "label": "Priority 50 (higher than 32)"
          },
          {
            "value": "10",
            "label": "Priority 10 (lower than 32)"
          },
          {
            "value": "-50",
            "label": "Priority -50"
          }
        ]
      }
    ],
    "checks": [
      {
        "slotId": "service_tag",
        "accept": "event_subscriber",
        "failOutcome": "DI_ERROR",
        "passLabel": "Registered as Symfony event_subscriber",
        "failLabel": "Subscriber never discovered",
        "failReasons": {
          "hook_listener": "Drupal only registers EventSubscriberInterface services tagged with 'name: event_subscriber'."
        },
        "defaultFail": "Tag the service with event_subscriber."
      },
      {
        "slotId": "priority",
        "accept": "50",
        "failOutcome": "PRIORITY_BUG",
        "passLabel": "Runs BEFORE RouterListener (50 > 32)",
        "failLabel": "Ran AFTER RouterListener",
        "failReasons": {
          "10": "In Symfony EventDispatcher, HIGHER priority runs FIRST! Priority 10 runs AFTER RouterListener (32).",
          "-50": "Priority -50 runs very late, long after RouterListener (32)."
        },
        "defaultFail": "Use a priority higher than 32."
      }
    ],
    "initialState": {
      "slots": {
        "service_tag": "event_subscriber",
        "priority": "10"
      }
    },
    "referenceSolution": {
      "slots": {
        "service_tag": "event_subscriber",
        "priority": "50"
      }
    },
    "wrongSetups": [
      {
        "name": "Inverted priority 10",
        "state": {
          "slots": {
            "service_tag": "event_subscriber",
            "priority": "10"
          }
        },
        "expectOutcome": "PRIORITY_BUG"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Subscriber is discovered and runs BEFORE RouterListener (32)"
      },
      {
        "id": "PRIORITY_BUG",
        "label": "Subscriber runs too late (AFTER RouterListener)"
      },
      {
        "id": "DI_ERROR",
        "label": "Event subscriber is never registered by the container"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "higher-first",
        "label": "Symfony EventSubscriber priorities run HIGHEST integer first (opposite of #weight)",
        "correctFor": [
          "PRIORITY_BUG"
        ]
      },
      {
        "id": "tag",
        "label": "Services must carry tag name: event_subscriber",
        "correctFor": [
          "DI_ERROR"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "tags: [{ name: event_subscriber }] + priority 50 (higher runs first)",
      "rule": "Watch the classic exam trap: in Symfony EventDispatcher, HIGHER priority numbers execute FIRST (50 runs before 32). In Drupal render arrays (#weight) and module weights, LOWER numbers execute first.",
      "source": "Drupal.org — Subscribe to and dispatch events",
      "simplification": "If two subscribers share the same priority, they run in registration order.",
      "examQuestion": {
        "prompt": "Subscriber A has priority 100 and Subscriber B has priority -10 on KernelEvents::REQUEST. Which runs first?",
        "choices": [
          "Subscriber A (priority 100)",
          "Subscriber B (priority -10)",
          "They run in parallel",
          "Whichever module is alphabetically first"
        ],
        "answer": 0,
        "explanation": "Symfony EventDispatcher executes listeners from highest priority number to lowest."
      }
    }
  },
  {
    "id": "di-3",
    "game": "service-wire",
    "number": 3,
    "title": "Drupal 11 Object-Oriented #[Hook] Attributes",
    "domain": "back-end",
    "difficulty": "Intermediate",
    "objective": "Migrate a procedural hook_entity_insert() into Drupal 11.1+ Object-Oriented Hook syntax with proper ordering.",
    "brief": "In Drupal 11.1+, hooks can live as methods in `src/Hook/` classes using the `#[Hook]` attribute instead of procedural `.module` functions.",
    "hints": [
      "OO hooks use `#[Hook('entity_insert')]` from `Drupal\\Core\\Hook\\Attribute\\Hook` inside `src/Hook/`."
    ],
    "slots": [
      {
        "id": "hook_attr",
        "label": "Hook Attribute Declaration",
        "options": [
          {
            "value": "attr_hook",
            "label": "#[Hook('entity_insert')] in src/Hook/EventHooks.php"
          },
          {
            "value": "docblock_only",
            "label": "@Hook('entity_insert') Doctrine annotation only"
          }
        ]
      },
      {
        "id": "hook_order",
        "label": "Run After Another Module's Hook",
        "options": [
          {
            "value": "order_after",
            "label": "order: new OrderAfter(['other_module'])"
          },
          {
            "value": "rename_zzz",
            "label": "Rename your module to zzz_my_events"
          }
        ]
      }
    ],
    "checks": [
      {
        "slotId": "hook_attr",
        "accept": "attr_hook",
        "failOutcome": "DI_ERROR",
        "passLabel": "Valid Drupal 11 #[Hook] PHP attribute",
        "failLabel": "Hook not discovered",
        "failReasons": {
          "docblock_only": "Drupal 11 OO hooks use native PHP 8 #[Hook] attributes, not Doctrine docblock annotations."
        },
        "defaultFail": "Use #[Hook('entity_insert')]."
      },
      {
        "slotId": "hook_order",
        "accept": "order_after",
        "failOutcome": "PRIORITY_BUG",
        "passLabel": "Declarative OrderAfter ordering",
        "failLabel": "Fragile module naming hack",
        "failReasons": {
          "rename_zzz": "Drupal 11 provides Order::First, Order::Last, OrderBefore, and OrderAfter right on #[Hook]."
        },
        "defaultFail": "Use OrderAfter(['other_module'])."
      }
    ],
    "initialState": {
      "slots": {
        "hook_attr": "docblock_only",
        "hook_order": "rename_zzz"
      }
    },
    "referenceSolution": {
      "slots": {
        "hook_attr": "attr_hook",
        "hook_order": "order_after"
      }
    },
    "wrongSetups": [
      {
        "name": "Docblock annotation",
        "state": {
          "slots": {
            "hook_attr": "docblock_only",
            "hook_order": "order_after"
          }
        },
        "expectOutcome": "DI_ERROR"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "OO Hook is discovered by the container and executes after other_module"
      },
      {
        "id": "DI_ERROR",
        "label": "Hook is not discovered because docblock annotations aren't used for OO hooks"
      },
      {
        "id": "PRIORITY_BUG",
        "label": "Ordering fails or relies on an anti-pattern"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "oo-hook",
        "label": "Drupal 11.1+ discovers OO hooks via PHP #[Hook('...')] attributes and OrderAfter/OrderBefore",
        "correctFor": [
          "DI_ERROR",
          "PRIORITY_BUG"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "#[Hook('entity_insert', order: new OrderAfter(['other_module']))] in src/Hook/",
      "rule": "Drupal 11.1 introduced Object-Oriented hooks in `src/Hook/` classes using the `#[Hook]` PHP 8 attribute, supporting full constructor dependency injection and declarative ordering (`Order::First`, `Order::Last`, `OrderBefore`, `OrderAfter`).",
      "source": "Drupal.org — Change record: Support for object-oriented hook implementations (Drupal 11.1)",
      "simplification": "Procedural hooks in `.module` files still work in Drupal 11 for backward compatibility, while OO hooks are the modern standard.",
      "examQuestion": {
        "prompt": "What is a major advantage of Drupal 11's #[Hook] attribute classes in src/Hook/ over procedural functions in .module files?",
        "choices": [
          "Hook classes are registered as services and support constructor dependency injection and autowiring",
          "Procedural hooks were completely deleted in Drupal 11.0",
          "OO hooks run in the browser via WebAssembly",
          "OO hooks bypass the need for cache rebuilds when added"
        ],
        "answer": 0,
        "explanation": "OO hook classes are DI-managed services, eliminating static \\Drupal::service() calls inside hook implementations."
      }
    }
  },
  {
    "id": "di-4",
    "game": "service-wire",
    "number": 4,
    "title": "Breaking a Circular Service Dependency",
    "domain": "back-end",
    "difficulty": "Expert",
    "objective": "Resolve a ServiceCircularReferenceException where Service A depends on Service B and Service B depends on Service A.",
    "brief": "Symfony container throws `ServiceCircularReferenceException: Circular reference detected for service 'my_events.sync' -> 'my_events.audit' -> 'my_events.sync'`.",
    "hints": [],
    "slots": [
      {
        "id": "resolution",
        "label": "Architectural Fix",
        "options": [
          {
            "value": "extract_event",
            "label": "Extract shared logic to a 3rd service (or dispatch an Event) so A → C and B → C"
          },
          {
            "value": "keep_cycle",
            "label": "Keep both constructor arguments and run drush cr"
          }
        ]
      }
    ],
    "checks": [
      {
        "slotId": "resolution",
        "accept": "extract_event",
        "failOutcome": "CIRCULAR",
        "passLabel": "Acyclic DI graph restored",
        "failLabel": "ServiceCircularReferenceException persists",
        "failReasons": {
          "keep_cycle": "Cache rebuild cannot resolve a hard A ↔ B constructor cycle."
        },
        "defaultFail": "Break the cycle with a third service or event."
      }
    ],
    "initialState": {
      "slots": {
        "resolution": "keep_cycle"
      }
    },
    "referenceSolution": {
      "slots": {
        "resolution": "extract_event"
      }
    },
    "wrongSetups": [
      {
        "name": "Keep circular refs",
        "state": {
          "slots": {
            "resolution": "keep_cycle"
          }
        },
        "expectOutcome": "CIRCULAR"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Container compiles with an acyclic dependency graph"
      },
      {
        "id": "CIRCULAR",
        "label": "Symfony throws ServiceCircularReferenceException"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "cycle",
        "label": "Break A ↔ B cycles by extracting shared responsibilities into a third service or decoupling via events",
        "correctFor": [
          "CIRCULAR"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Extract shared dependency into Service C (or decouple via EventDispatcher)",
      "rule": "Symfony's DI container requires an acyclic constructor dependency graph. Break circular references by extracting shared logic into a third service, dispatching events, or using a lazy service proxy.",
      "source": "Drupal.org & Symfony DI — Service container",
      "simplification": "Symfony also supports `lazy: true` proxies, though refactoring the cycle is almost always the cleaner architectural fix.",
      "examQuestion": {
        "prompt": "What is the cleanest way to fix a ServiceCircularReferenceException between ServiceA and ServiceB?",
        "choices": [
          "Extract the shared responsibility into a third service (or decouple with an event) so neither depends on the other",
          "Run drush cache:rebuild twice",
          "Move both classes into the same namespace",
          "Mark both services as public: false"
        ],
        "answer": 0,
        "explanation": "Extracting shared logic or decoupling via events removes the cycle from the DI graph."
      }
    }
  },
  {
    "id": "sec-1",
    "game": "security-shield",
    "number": 1,
    "title": "Twig Auto-Escape vs |raw XSS Trap",
    "domain": "front-end",
    "difficulty": "Foundational",
    "objective": "Render an untrusted user-submitted event subtitle in Twig so `<script>alert(1)</script>` is safely escaped without mangling normal punctuation.",
    "brief": "An editor pasted a bio containing `<script>alert('xss')</script>` and `Rock & Roll`. Pick the Twig expression that neutralizes XSS.",
    "hints": [
      "Twig auto-escapes `{{ variable }}` by default in Drupal 11. Adding `|raw` disables auto-escaping and opens an XSS hole!"
    ],
    "snippet": "<!-- event-card.html.twig -->\n<p class=\"subtitle\">{{ ??? }}</p>",
    "defenses": [
      {
        "id": "auto_escape",
        "label": "{{ subtitle }} (rely on Twig auto-escaping)",
        "outcome": "PASS",
        "summary": "Twig HTML-escaped the script tag into harmless text while rendering 'Rock &amp; Roll' cleanly.",
        "payloadResults": [
          {
            "name": "Payload: <script>alert(1)</script>",
            "status": "ESCAPED",
            "detail": "Rendered as &lt;script&gt;alert(1)&lt;/script&gt; — no JS executed.",
            "tone": "ok"
          },
          {
            "name": "Legit: Rock & Roll",
            "status": "INTACT",
            "detail": "Rendered cleanly as 'Rock & Roll'.",
            "tone": "ok"
          }
        ]
      },
      {
        "id": "raw_filter",
        "label": "{{ subtitle|raw }}",
        "outcome": "XSS",
        "summary": "EXPLOITED: |raw bypassed Twig's auto-escaper and executed arbitrary JavaScript in the visitor's browser!",
        "payloadResults": [
          {
            "name": "Payload: <script>alert(1)</script>",
            "status": "EXECUTED",
            "detail": "alert(1) fired in browser DOM — stored XSS vulnerability!",
            "tone": "bad"
          },
          {
            "name": "Legit: Rock & Roll",
            "status": "INTACT",
            "detail": "Rendered, but site is compromised.",
            "tone": "warn"
          }
        ]
      },
      {
        "id": "strip_all",
        "label": "{{ subtitle|striptags|replace({'&': ''}) }}",
        "outcome": "BROKEN_OUTPUT",
        "summary": "Avoided script execution, but mangled legitimate 'Rock & Roll' text and still isn't a proper escaping strategy for attributes.",
        "payloadResults": [
          {
            "name": "Payload: <script>alert(1)</script>",
            "status": "STRIPPED",
            "detail": "Tags removed, but regex/replace is fragile.",
            "tone": "warn"
          },
          {
            "name": "Legit: Rock & Roll",
            "status": "MANGLED",
            "detail": "Became 'Rock  Roll' (ampersand destroyed).",
            "tone": "warn"
          }
        ]
      }
    ],
    "initialState": {
      "defenseId": "raw_filter"
    },
    "referenceSolution": {
      "defenseId": "auto_escape"
    },
    "wrongSetups": [
      {
        "name": "Twig |raw XSS",
        "state": {
          "defenseId": "raw_filter"
        },
        "expectOutcome": "XSS"
      },
      {
        "name": "Mangled output",
        "state": {
          "defenseId": "strip_all"
        },
        "expectOutcome": "BROKEN_OUTPUT"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "XSS payload is safely escaped and legitimate text stays intact"
      },
      {
        "id": "XSS",
        "label": "Script payload executes in the browser (XSS)"
      },
      {
        "id": "BROKEN_OUTPUT",
        "label": "Legitimate punctuation gets mangled"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "no-raw",
        "label": "Never apply |raw to untrusted user input; Twig auto-escapes {{ var }} safely",
        "correctFor": [
          "XSS"
        ]
      },
      {
        "id": "no-mangle",
        "label": "Rely on Twig auto-escaping instead of ad-hoc string stripping",
        "correctFor": [
          "BROKEN_OUTPUT"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "{{ subtitle }} (Twig auto-escaping enabled by default)",
      "rule": "Twig automatically escapes output in Drupal 11. Never use `|raw` on untrusted user input; for trusted rich HTML from CKEditor, pass a `#type => 'processed_text'` render array so Drupal's text format filters sanitize it.",
      "source": "Drupal.org — Writing secure code for Drupal (Twig escaping)",
      "simplification": "If you pass a render array (`{{ content.body }}`), Drupal renders its sanitized MarkupInterface safely without needing `|raw`.",
      "examQuestion": {
        "prompt": "What happens when you render an untrusted plain string variable with `{{ user_bio|raw }}` in a Drupal 11 Twig template?",
        "choices": [
          "Twig skips auto-escaping, creating a Cross-Site Scripting (XSS) vulnerability",
          "Drupal runs Xss::filterAdmin() automatically because of |raw",
          "Twig throws a fatal compile error",
          "The string is converted to JSON"
        ],
        "answer": 0,
        "explanation": "The `|raw` filter explicitly tells Twig to skip auto-escaping, exposing the page to XSS if the string contains untrusted input."
      }
    }
  },
  {
    "id": "sec-2",
    "game": "security-shield",
    "number": 2,
    "title": "SQL Injection & Parameterized Queries",
    "domain": "back-end",
    "difficulty": "Foundational",
    "objective": "Patch a custom database lookup against `' OR 1=1 --` SQL injection while still returning matching events.",
    "brief": "An attacker passes `?city=' OR 1=1 --` to your custom controller. Choose the safe Drupal Database API call.",
    "hints": [
      "Always use placeholders (`:city`) in `$connection->query()` or condition methods on `$connection->select()` — never concatenate `$city` into SQL!"
    ],
    "snippet": "// Custom controller reading $city = $request->query->get('city');",
    "defenses": [
      {
        "id": "parameterized",
        "label": "$connection->select('events', 'e')->fields('e')->condition('e.city', $city)->execute()",
        "outcome": "PASS",
        "summary": "PDO bound `:db_condition_placeholder_0` as a literal string, blocking SQLi completely.",
        "payloadResults": [
          {
            "name": "Payload: ' OR 1=1 --",
            "status": "NEUTRALIZED",
            "detail": "Matched 0 rows safely (treated as literal string).",
            "tone": "ok"
          },
          {
            "name": "Legit: Austin",
            "status": "INTACT",
            "detail": "Returned Austin events cleanly.",
            "tone": "ok"
          }
        ]
      },
      {
        "id": "concat_sql",
        "label": "$connection->query(\"SELECT * FROM {events} WHERE city = '$city'\")",
        "outcome": "SQLI",
        "summary": "EXPLOITED: String interpolation let `' OR 1=1 --` dump the entire database table!",
        "payloadResults": [
          {
            "name": "Payload: ' OR 1=1 --",
            "status": "EXPLOITED",
            "detail": "Query became WHERE city = '' OR 1=1 -- and dumped ALL private rows!",
            "tone": "bad"
          },
          {
            "name": "Legit: Austin",
            "status": "INTACT",
            "detail": "Worked, but wide open to SQLi.",
            "tone": "warn"
          }
        ]
      }
    ],
    "initialState": {
      "defenseId": "concat_sql"
    },
    "referenceSolution": {
      "defenseId": "parameterized"
    },
    "wrongSetups": [
      {
        "name": "String concatenation SQLi",
        "state": {
          "defenseId": "concat_sql"
        },
        "expectOutcome": "SQLI"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "SQLi payload is bound safely as a parameter and Austin returns normally"
      },
      {
        "id": "SQLI",
        "label": "SQL Injection dumps all rows from the table"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "bind",
        "label": "Never interpolate variables into SQL strings; use ->condition() or :placeholder bindings",
        "correctFor": [
          "SQLI"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "$connection->select(...)->condition('e.city', $city) or $connection->query('... WHERE city = :city', [':city' => $city])",
      "rule": "Use EntityQuery for entity data, or Drupal's Database API with `->condition()` / named `:placeholders` for custom tables. Never concatenate PHP variables into SQL.",
      "source": "Drupal.org — Database API & Writing secure code",
      "simplification": "For content entities (nodes, users), prefer `$entityTypeManager->getStorage('node')->getQuery()->accessCheck(TRUE)` over raw SQL.",
      "examQuestion": {
        "prompt": "In Drupal 11, what happens if you omit `->accessCheck()` when building an EntityQuery?",
        "choices": [
          "Drupal throws an EntityQueryException because explicit ->accessCheck(TRUE|FALSE) is mandatory since Drupal 10",
          "Drupal silently bypasses all entity access checks",
          "The query automatically caches for 1 hour",
          "Only admin users can run the query"
        ],
        "answer": 0,
        "explanation": "Drupal 10/11 requires every EntityQuery to explicitly declare ->accessCheck(TRUE) or ->accessCheck(FALSE)."
      }
    }
  },
  {
    "id": "sec-3",
    "game": "security-shield",
    "number": 3,
    "title": "t() Placeholders & #plain_text vs #markup",
    "domain": "back-end",
    "difficulty": "Intermediate",
    "objective": "Safely interpolate an untrusted username and URL in a translated status message using the right Drupal placeholder prefixes.",
    "brief": "You need to render `Welcome @name` and a link `:url` without opening XSS or breaking valid links.",
    "hints": [
      "In Drupal's FormattableMarkup / t(): `@var` escapes HTML, `%var` escapes + wraps in <em>, and `:var` validates/escapes a URL for href attributes."
    ],
    "snippet": "// Render safe translated welcome banner",
    "defenses": [
      {
        "id": "safe_placeholders",
        "label": "$this->t('Welcome @name — <a href=\":url\">Profile</a>', ['@name' => $name, ':url' => $url])",
        "outcome": "PASS",
        "summary": "@name HTML-escaped the script tag and :url stripped the dangerous javascript: protocol.",
        "payloadResults": [
          {
            "name": "Payload: @name = <img onerror=alert(1)>",
            "status": "ESCAPED",
            "detail": "Escaped safely by @ placeholder.",
            "tone": "ok"
          },
          {
            "name": "Payload: :url = javascript:alert(1)",
            "status": "NEUTRALIZED",
            "detail": "UrlHelper::stripDangerousProtocols() stripped javascript:.",
            "tone": "ok"
          }
        ]
      },
      {
        "id": "concat_t",
        "label": "$this->t('Welcome ' . $name . ' — <a href=\"' . $url . '\">Profile</a>')",
        "outcome": "XSS",
        "summary": "EXPLOITED: Concatenating variables into t() bypasses escaping AND pollutes the translation table!",
        "payloadResults": [
          {
            "name": "Payload: <img onerror=alert(1)>",
            "status": "EXECUTED",
            "detail": "Injected raw HTML directly into translated string!",
            "tone": "bad"
          },
          {
            "name": "Payload: javascript:alert(1)",
            "status": "EXECUTED",
            "detail": "Dangerous href protocol was not sanitized.",
            "tone": "bad"
          }
        ]
      }
    ],
    "initialState": {
      "defenseId": "concat_t"
    },
    "referenceSolution": {
      "defenseId": "safe_placeholders"
    },
    "wrongSetups": [
      {
        "name": "Concatenated t()",
        "state": {
          "defenseId": "concat_t"
        },
        "expectOutcome": "XSS"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Both XSS payloads are neutralized by @ and : placeholders"
      },
      {
        "id": "XSS",
        "label": "XSS executes and pollutes the interface translation table"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "placeholders",
        "label": "Always pass a literal English string to t() with @, %, or : placeholders",
        "correctFor": [
          "XSS"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Use @var (escaped), %var (escaped + <em>), :url (safe href) in t(); never concatenate variables into t()",
      "rule": "The first argument to `t()` must always be a literal string so translation extraction works, and placeholders (`@`, `%`, `:`) handle contextual escaping automatically. Also prefer `#plain_text` over `#markup` when rendering untrusted strings.",
      "source": "api.drupal.org — FormattableMarkup::placeholderFormat() (Drupal 11.x)",
      "simplification": "The old `!var` raw placeholder was removed in Drupal 8+ specifically to prevent accidental XSS.",
      "examQuestion": {
        "prompt": "Which t() placeholder prefix escapes a value AND validates it against dangerous URL protocols like `javascript:` for use inside an `href` attribute?",
        "choices": [
          ":variable",
          "@variable",
          "%variable",
          "!variable"
        ],
        "answer": 0,
        "explanation": "The `:` prefix runs Html::escape(UrlHelper::stripDangerousProtocols($value)), making it safe for href/src attributes."
      }
    }
  },
  {
    "id": "sec-4",
    "game": "security-shield",
    "number": 4,
    "title": "CSRF Protection on Action Routes",
    "domain": "back-end",
    "difficulty": "Expert",
    "objective": "Protect a one-click `/events/{node}/cancel` route from Cross-Site Request Forgery (CSRF) attacks.",
    "brief": "An attacker embeds `<img src=\"https://site.com/events/42/cancel\">` on an external forum. When an authenticated admin views that page, Event 42 gets cancelled!",
    "hints": [],
    "snippet": "# my_events.routing.yml\nmy_events.cancel:\n  path: '/events/{node}/cancel'\n  requirements:\n    _permission: 'cancel events'\n    ???",
    "defenses": [
      {
        "id": "csrf_token",
        "label": "Add `_csrf_token: 'TRUE'` under requirements (or use a ConfirmFormBase POST form)",
        "outcome": "PASS",
        "summary": "Forged cross-site GET request lacked the per-session CSRF token and was rejected with HTTP 403.",
        "payloadResults": [
          {
            "name": "Payload: External <img> GET /events/42/cancel",
            "status": "BLOCKED 403",
            "detail": "Missing/invalid ?token=... query parameter rejected by CsrfAccessCheck.",
            "tone": "ok"
          },
          {
            "name": "Legit: Admin clicks tokenized Drupal Link",
            "status": "ALLOWED",
            "detail": "Valid CSRF token accepted cleanly.",
            "tone": "ok"
          }
        ]
      },
      {
        "id": "perm_only",
        "label": "Rely on `_permission: 'cancel events'` alone",
        "outcome": "CSRF",
        "summary": "EXPLOITED: The admin's browser automatically sent their session cookie with the attacker's <img> tag, passing the permission check!",
        "payloadResults": [
          {
            "name": "Payload: External <img> GET /events/42/cancel",
            "status": "EXPLOITED",
            "detail": "Admin session cookie authenticated the forged request — Event 42 cancelled!",
            "tone": "bad"
          }
        ]
      }
    ],
    "initialState": {
      "defenseId": "perm_only"
    },
    "referenceSolution": {
      "defenseId": "csrf_token"
    },
    "wrongSetups": [
      {
        "name": "Permission without CSRF token",
        "state": {
          "defenseId": "perm_only"
        },
        "expectOutcome": "CSRF"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "External forged request is rejected with 403; tokenized admin click works"
      },
      {
        "id": "CSRF",
        "label": "Attacker cancels Event 42 using the admin's session cookie"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "csrf",
        "label": "Permissions alone do not stop CSRF; state-changing routes require _csrf_token: 'TRUE' or Form API (which includes CSRF tokens automatically)",
        "correctFor": [
          "CSRF"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Add `_csrf_token: 'TRUE'` on action routes (or better, use ConfirmFormBase POST forms)",
      "rule": "Drupal Form API protects POST forms with CSRF tokens automatically. Any custom GET route that mutates state MUST declare `_csrf_token: 'TRUE'` in `*.routing.yml` (and even better, use a POST ConfirmFormBase).",
      "source": "Drupal.org — CSRF access checking on routes",
      "simplification": "Drupal's UrlGenerator automatically appends the `?token=...` query parameter when generating links to routes with `_csrf_token: 'TRUE'`.",
      "examQuestion": {
        "prompt": "Which routing YAML requirement enforces a per-session CSRF token check on a custom state-changing action link?",
        "choices": [
          "_csrf_token: 'TRUE'",
          "_xss_filter: 'TRUE'",
          "_method: 'GET'",
          "_user_is_logged_in: 'TRUE'"
        ],
        "answer": 0,
        "explanation": "Adding `_csrf_token: 'TRUE'` under `requirements:` activates Drupal's CsrfAccessCheck service."
      }
    }
  },
  {
    "id": "store-1",
    "game": "storage-router",
    "number": 1,
    "title": "Config vs State vs Content vs Cache",
    "domain": "site-building",
    "difficulty": "Foundational",
    "objective": "Route four real Drupal data items into the right storage subsystem so none are lost on `drush cr` or overwritten during Dev → Prod `drush cim`.",
    "brief": "Your app stores: (1) Event content type field definitions, (2) Last external API sync timestamp, (3) Published Event articles, and (4) Parsed remote JSON feed (rebuildable).",
    "hints": [
      "Config = site structure deployed via Git (drush cex/cim). State = environment-specific runtime values (not deployed). Content = editorial entities. Cache = rebuildable derived data."
    ],
    "storageTypes": [
      "Config",
      "State",
      "Content",
      "Cache"
    ],
    "items": [
      {
        "id": "field_defs",
        "label": "Event content type & field definitions",
        "correct": "Config",
        "passDetail": "Exported to YAML in Git and deployed cleanly via drush cim.",
        "wrongConsequences": {
          "State": {
            "outcome": "MISROUTED",
            "detail": "State is NOT exported to Git, so Prod never gets the new fields!"
          },
          "Cache": {
            "outcome": "WIPED",
            "detail": "drush cr wiped the field definitions!"
          },
          "Content": {
            "outcome": "MISROUTED",
            "detail": "Schema definitions are Configuration, not Content."
          }
        }
      },
      {
        "id": "last_cron",
        "label": "Timestamp of last API sync on this server",
        "correct": "State",
        "passDetail": "Stored per-environment via State API; untouched by config:import and cache:rebuild.",
        "wrongConsequences": {
          "Config": {
            "outcome": "OVERWRITTEN",
            "detail": "Dev's old timestamp in Git overwrote Prod's sync timestamp on drush cim!"
          },
          "Cache": {
            "outcome": "WIPED",
            "detail": "drush cr wiped the timestamp, triggering a duplicate full re-sync!"
          },
          "Content": {
            "outcome": "MISROUTED",
            "detail": "Runtime server timestamps belong in State, not Content entities."
          }
        }
      },
      {
        "id": "event_nodes",
        "label": "Editor-authored Event pages",
        "correct": "Content",
        "passDetail": "Stored as Content entities in DB; editors publish in Prod without config drift.",
        "wrongConsequences": {
          "Config": {
            "outcome": "OVERWRITTEN",
            "detail": "drush cim overwrote Prod editorial articles with Dev fixtures!"
          },
          "Cache": {
            "outcome": "WIPED",
            "detail": "drush cr deleted all articles!"
          },
          "State": {
            "outcome": "MISROUTED",
            "detail": "State has no revisions, translations, or Views integration."
          }
        }
      },
      {
        "id": "parsed_feed",
        "label": "Parsed external RSS feed (rebuildable)",
        "correct": "Cache",
        "passDetail": "Stored in a Cache bin with tags/TTL; safely rebuilt after drush cr.",
        "wrongConsequences": {
          "Config": {
            "outcome": "OVERWRITTEN",
            "detail": "Storing volatile feed data in Config causes endless config drift."
          },
          "State": {
            "outcome": "MISROUTED",
            "detail": "State lacks cache tag invalidation and TTL expiration."
          },
          "Content": {
            "outcome": "MISROUTED",
            "detail": "Avoid bloating entity tables with ephemeral rebuildable data."
          }
        }
      }
    ],
    "initialState": {
      "assignments": {
        "field_defs": "Config",
        "last_cron": "Config",
        "event_nodes": "Content",
        "parsed_feed": "State"
      }
    },
    "referenceSolution": {
      "assignments": {
        "field_defs": "Config",
        "last_cron": "State",
        "event_nodes": "Content",
        "parsed_feed": "Cache"
      }
    },
    "wrongSetups": [
      {
        "name": "Last cron in Config",
        "state": {
          "assignments": {
            "field_defs": "Config",
            "last_cron": "Config",
            "event_nodes": "Content",
            "parsed_feed": "Cache"
          }
        },
        "expectOutcome": "OVERWRITTEN"
      },
      {
        "name": "Events in Cache",
        "state": {
          "assignments": {
            "field_defs": "Config",
            "last_cron": "State",
            "event_nodes": "Cache",
            "parsed_feed": "Cache"
          }
        },
        "expectOutcome": "WIPED"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "All 4 items survive Dev → Prod config:import and cache:rebuild cleanly"
      },
      {
        "id": "OVERWRITTEN",
        "label": "Prod runtime value gets overwritten by Dev config during drush cim"
      },
      {
        "id": "WIPED",
        "label": "Data is lost when drush cr clears caches"
      },
      {
        "id": "MISROUTED",
        "label": "Item lands in the wrong Drupal storage layer"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "state-vs-cfg",
        "label": "Environment-specific runtime values (like last sync time) belong in State, not Config",
        "correctFor": [
          "OVERWRITTEN",
          "MISROUTED"
        ]
      },
      {
        "id": "cache-wipe",
        "label": "Only rebuildable derived data belongs in Cache because drush cr clears it",
        "correctFor": [
          "WIPED"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Fields → Config | Last Sync → State | Events → Content | Parsed Feed → Cache",
      "rule": "Drupal's 4 core data types: Configuration (deployed via Git), State (environment-specific runtime KV), Content (editorial entities), and Cache (rebuildable performance data).",
      "source": "Drupal.org — State API & Configuration API",
      "simplification": "Secrets (API keys, DB passwords) belong in environment variables / settings.php overrides, never exported to Git Config!",
      "examQuestion": {
        "prompt": "Which Drupal 11 API should store the timestamp of when a background job last ran on a specific server?",
        "choices": [
          "State API (\\Drupal::state())",
          "Configuration API",
          "TempStore API",
          "Cache API"
        ],
        "answer": 0,
        "explanation": "State API stores environment-specific runtime values that should survive cache rebuilds and should NOT be exported to Git config."
      }
    }
  },
  {
    "id": "store-2",
    "game": "storage-router",
    "number": 2,
    "title": "TempStore & Secrets Hygiene",
    "domain": "back-end",
    "difficulty": "Intermediate",
    "objective": "Route multi-step wizard drafts, collaborative lock state, and a Stripe API secret key into the right storage without leaking secrets into Git.",
    "brief": "Never commit API secrets into config/sync YAML! And pick the right TempStore (Private vs Shared) for user wizard drafts vs collaborative editing locks.",
    "hints": [
      "PrivateTempStore is per-user; SharedTempStore is shared across users (e.g. Views UI / Layout Builder editing locks); Secrets belong in env vars / settings.php overrides."
    ],
    "storageTypes": [
      "PrivateTempStore",
      "SharedTempStore",
      "Env / settings.php",
      "Config YAML"
    ],
    "items": [
      {
        "id": "wizard_draft",
        "label": "Current user's in-progress 3-step registration wizard",
        "correct": "PrivateTempStore",
        "passDetail": "Isolated per user session/account until submitted.",
        "wrongConsequences": {
          "SharedTempStore": {
            "outcome": "LEAKED",
            "detail": "Other users could read/overwrite this user's private wizard inputs!"
          },
          "Config YAML": {
            "outcome": "MISROUTED",
            "detail": "User form drafts never belong in Config."
          },
          "Env / settings.php": {
            "outcome": "MISROUTED",
            "detail": "Environment variables are static server config, not per-user drafts."
          }
        }
      },
      {
        "id": "views_lock",
        "label": "Unsaved Views UI edit lock visible to other admins",
        "correct": "SharedTempStore",
        "passDetail": "Allows other admins to see 'This view is being edited by Alice' and break lock if needed.",
        "wrongConsequences": {
          "PrivateTempStore": {
            "outcome": "MISROUTED",
            "detail": "PrivateTempStore is invisible to other admins, so lock warnings won't appear."
          },
          "Config YAML": {
            "outcome": "MISROUTED",
            "detail": "Unsaved editing locks don't belong in active config."
          },
          "Env / settings.php": {
            "outcome": "MISROUTED",
            "detail": "Static env vars can't hold live editing locks."
          }
        }
      },
      {
        "id": "stripe_secret",
        "label": "Production Stripe Secret API Key",
        "correct": "Env / settings.php",
        "passDetail": "Injected via $config[...] override in settings.php from environment variable — never committed to Git!",
        "wrongConsequences": {
          "Config YAML": {
            "outcome": "LEAKED",
            "detail": "SECURITY LEAK: Exporting the secret into config/sync commits live credentials to Git!"
          },
          "PrivateTempStore": {
            "outcome": "WIPED",
            "detail": "TempStore expires and is per-user."
          },
          "SharedTempStore": {
            "outcome": "WIPED",
            "detail": "TempStore expires and is not for app credentials."
          }
        }
      }
    ],
    "initialState": {
      "assignments": {
        "wizard_draft": "SharedTempStore",
        "views_lock": "PrivateTempStore",
        "stripe_secret": "Config YAML"
      }
    },
    "referenceSolution": {
      "assignments": {
        "wizard_draft": "PrivateTempStore",
        "views_lock": "SharedTempStore",
        "stripe_secret": "Env / settings.php"
      }
    },
    "wrongSetups": [
      {
        "name": "Stripe key in Config YAML",
        "state": {
          "assignments": {
            "wizard_draft": "PrivateTempStore",
            "views_lock": "SharedTempStore",
            "stripe_secret": "Config YAML"
          }
        },
        "expectOutcome": "LEAKED"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Wizard is private, edit locks are shared, and secrets stay out of Git"
      },
      {
        "id": "LEAKED",
        "label": "Secret leaks into Git or wizard leaks across users"
      },
      {
        "id": "MISROUTED",
        "label": "Item doesn't match the visibility or lifecycle required"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "secrets-env",
        "label": "Secrets go in env vars / settings.php $config overrides; PrivateTempStore is per-user; SharedTempStore is cross-user",
        "correctFor": [
          "LEAKED",
          "MISROUTED",
          "WIPED"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Wizard → PrivateTempStore | Edit Lock → SharedTempStore | API Secret → Env / settings.php override",
      "rule": "Use PrivateTempStore for per-user temporary data, SharedTempStore for cross-user temporary state (like Views/Layout Builder locks), and settings.php `$config` overrides backed by environment variables for secrets.",
      "source": "Drupal.org — TempStore & Configuration override system",
      "simplification": "Drupal's `$config['my_module.settings']['api_key'] = getenv('API_KEY');` overrides active config at runtime without exporting the secret during `drush cex`.",
      "examQuestion": {
        "prompt": "How do you supply a production-only API key to a Drupal module's configuration without committing the secret to Git in config/sync?",
        "choices": [
          "Override $config['my_module.settings']['api_key'] in settings.php using an environment variable",
          "Export it with drush cex and mark the YAML file read-only",
          "Store it in PrivateTempStore",
          "Put it in the theme's .info.yml file"
        ],
        "answer": 0,
        "explanation": "settings.php $config overrides apply at runtime and are ignored by drush config:export, keeping secrets out of Git."
      }
    }
  },
  {
    "id": "store-3",
    "game": "storage-router",
    "number": 3,
    "title": "Drupal 11 Recipes vs Install Profiles & Modules",
    "domain": "site-building",
    "difficulty": "Intermediate",
    "objective": "Choose the right Drupal 11 packaging tool (Recipe vs Custom Module vs Install Profile) for three real project requirements.",
    "brief": "Drupal 11 introduced Recipes (`recipe.yml`) to compose features cleanly without locking a site into a single install profile.",
    "hints": [
      "Recipes are composable, applied once (not 'uninstalled'), and can apply to an ALREADY-installed site — unlike Install Profiles!"
    ],
    "storageTypes": [
      "Drupal 11 Recipe",
      "Custom Module",
      "Install Profile"
    ],
    "items": [
      {
        "id": "events_bundle_kit",
        "label": "Composable 'Events Kit' (modules + content type + View + permissions) applied to existing sites",
        "correct": "Drupal 11 Recipe",
        "passDetail": "Applies modules, config, and config actions cleanly to any existing site without locking it in.",
        "wrongConsequences": {
          "Install Profile": {
            "outcome": "MISROUTED",
            "detail": "Install Profiles only run at initial site install and lock the site to one profile."
          },
          "Custom Module": {
            "outcome": "MISROUTED",
            "detail": "Modules stay enabled forever; Recipes apply config cleanly and step out of the way."
          }
        }
      },
      {
        "id": "custom_service",
        "label": "Ongoing PHP EventSubscriber, custom Route Controller, and Service class",
        "correct": "Custom Module",
        "passDetail": "Runtime PHP code (services, routes, plugins, hooks) always lives in a Module.",
        "wrongConsequences": {
          "Drupal 11 Recipe": {
            "outcome": "MISROUTED",
            "detail": "Recipes contain recipe.yml, config, and content — NOT runtime PHP services or routes."
          },
          "Install Profile": {
            "outcome": "MISROUTED",
            "detail": "Reusable runtime PHP code belongs in a module."
          }
        }
      },
      {
        "id": "base_distro",
        "label": "Single initial site-install starter defining the installer workflow from scratch",
        "correct": "Install Profile",
        "passDetail": "Defines initial install-time setup (and can itself apply Recipes).",
        "wrongConsequences": {
          "Custom Module": {
            "outcome": "MISROUTED",
            "detail": "Modules cannot replace the site installer workflow."
          },
          "Drupal 11 Recipe": {
            "outcome": "MISROUTED",
            "detail": "While Recipes replace many old profile duties, an install-time installer workflow is still an Install Profile."
          }
        }
      }
    ],
    "initialState": {
      "assignments": {
        "events_bundle_kit": "Install Profile",
        "custom_service": "Drupal 11 Recipe",
        "base_distro": "Custom Module"
      }
    },
    "referenceSolution": {
      "assignments": {
        "events_bundle_kit": "Drupal 11 Recipe",
        "custom_service": "Custom Module",
        "base_distro": "Install Profile"
      }
    },
    "wrongSetups": [
      {
        "name": "PHP code in Recipe",
        "state": {
          "assignments": {
            "events_bundle_kit": "Drupal 11 Recipe",
            "custom_service": "Drupal 11 Recipe",
            "base_distro": "Install Profile"
          }
        },
        "expectOutcome": "MISROUTED"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Each requirement uses the right Drupal 11 packaging mechanism"
      },
      {
        "id": "MISROUTED",
        "label": "Packaging mechanism doesn't support that lifecycle or runtime code"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "recipes",
        "label": "Recipes compose config/modules on existing sites (no runtime PHP); Modules hold PHP code; Profiles run at install time",
        "correctFor": [
          "MISROUTED"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Composable Feature Kit → Recipe | Runtime PHP → Custom Module | Initial Installer → Install Profile",
      "rule": "Drupal 11 Recipes (`recipe.yml`) are composable automation bundles that install modules, import config, and run Config Actions on any existing site — then step out of the way (they are not 'installed' or 'uninstalled').",
      "source": "Drupal.org — Recipes (Drupal 10.3 / 11)",
      "simplification": "Apply a recipe from CLI with `php core/scripts/drupal recipe path/to/recipe` (or `drush recipe`).",
      "examQuestion": {
        "prompt": "Which statement is TRUE about Drupal 11 Recipes (`recipe.yml`)?",
        "choices": [
          "Multiple recipes can be applied to an already-installed site, and they do not remain 'installed' like modules",
          "A site can only ever apply one Recipe at initial installation",
          "Recipes replace Composer for managing PHP dependencies",
          "Recipes are used to register Symfony EventSubscribers"
        ],
        "answer": 0,
        "explanation": "Recipes are composable and can be applied to existing sites at any time; once applied, the site owns the resulting config."
      }
    }
  },
  {
    "id": "store-4",
    "game": "storage-router",
    "number": 4,
    "title": "Web Fundamentals: Git & CSS Specificity Traps",
    "domain": "web-fundamentals",
    "difficulty": "Foundational",
    "objective": "Pick the right Git recovery command and CSS selector behavior for three everyday front-end & version-control scenarios.",
    "brief": "Exam Fundamentals (10%) tests real Git workflow safety and CSS specificity rules alongside Drupal.",
    "hints": [],
    "storageTypes": [
      "git revert",
      "git reset --hard",
      "ID selector (#hero)",
      "Class selector (.card.active)"
    ],
    "items": [
      {
        "id": "undo_pushed",
        "label": "Safely undo a bad commit ALREADY pushed to shared `main` branch",
        "correct": "git revert",
        "passDetail": "Creates a new inverse commit without rewriting shared Git history.",
        "wrongConsequences": {
          "git reset --hard": {
            "outcome": "WIPED",
            "detail": "Rewriting shared history requires force-pushing and breaks teammates' branches!"
          },
          "ID selector (#hero)": {
            "outcome": "MISROUTED",
            "detail": "That's a CSS selector, not a Git command."
          },
          "Class selector (.card.active)": {
            "outcome": "MISROUTED",
            "detail": "That's a CSS selector, not a Git command."
          }
        }
      },
      {
        "id": "higher_spec",
        "label": "Which CSS selector has HIGHER specificity: `#hero` (1,0,0) vs `.card.active` (0,2,0)?",
        "correct": "ID selector (#hero)",
        "passDetail": "An ID selector (1,0,0) ALWAYS beats any number of class selectors (0,2,0).",
        "wrongConsequences": {
          "Class selector (.card.active)": {
            "outcome": "MISROUTED",
            "detail": "Two classes (0,2,0) still lose to a single ID selector (1,0,0)."
          },
          "git revert": {
            "outcome": "MISROUTED",
            "detail": "Pick a CSS selector for this item."
          },
          "git reset --hard": {
            "outcome": "MISROUTED",
            "detail": "Pick a CSS selector for this item."
          }
        }
      }
    ],
    "initialState": {
      "assignments": {
        "undo_pushed": "git reset --hard",
        "higher_spec": "Class selector (.card.active)"
      }
    },
    "referenceSolution": {
      "assignments": {
        "undo_pushed": "git revert",
        "higher_spec": "ID selector (#hero)"
      }
    },
    "wrongSetups": [
      {
        "name": "git reset on main",
        "state": {
          "assignments": {
            "undo_pushed": "git reset --hard",
            "higher_spec": "ID selector (#hero)"
          }
        },
        "expectOutcome": "WIPED"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Shared history stays intact and CSS specificity is evaluated accurately"
      },
      {
        "id": "WIPED",
        "label": "git reset --hard rewrites shared history on main"
      },
      {
        "id": "MISROUTED",
        "label": "Wrong CSS specificity or Git choice"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "git-css",
        "label": "Use git revert on shared branches; ID specificity (1,0,0) always outweighs class specificity (0,N,0)",
        "correctFor": [
          "WIPED",
          "MISROUTED"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Shared undo → git revert | Higher specificity → #hero (1,0,0) > .card.active (0,2,0)",
      "rule": "On shared branches (`main`), always use `git revert` to create a safe inverse commit instead of `git reset --hard`. In CSS, specificity is compared lexicographically as (ID, Class/Attr/Pseudo-class, Element) — one ID beats any number of classes.",
      "source": "MDN Web Docs — CSS Specificity & Git Documentation",
      "simplification": "Inline styles (style='...') sit above IDs, and `!important` overrides normal cascade layers.",
      "examQuestion": {
        "prompt": "Which CSS selector has the HIGHEST specificity?",
        "choices": [
          "#main-nav a",
          ".site-header .nav-list .nav-item a",
          "header nav ul li a",
          "a:hover"
        ],
        "answer": 0,
        "explanation": "#main-nav a has specificity (1,0,1) due to its ID selector, beating .site-header .nav-list .nav-item a at (0,3,1)."
      }
    }
  }
];
  if (typeof module !== "undefined" && module.exports) {
    module.exports = LEVELS_EXTRA;
  }
  root.LAB_LEVELS_EXTRA = LEVELS_EXTRA;
})(typeof window !== "undefined" ? window : globalThis);

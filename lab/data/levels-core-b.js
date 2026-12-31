/* Systems Lab data-driven levels: Model Works, Release Train, On-Call (15 levels) */
(function (root) {
  const LEVELS_CORE_B = [
  {
    "id": "model-1",
    "game": "model-works",
    "number": 1,
    "title": "Event Speakers & Cardinality",
    "domain": "site-building",
    "difficulty": "Foundational",
    "objective": "Model the Community Event content type so editors can link reusable Speaker profiles AND later assign multiple co-speakers without migrating data.",
    "brief": "Phase 1: Every Event has a Speaker bio and photo. Phase 2 change request: Panels need 2–5 co-speakers and speaker bio updates must propagate across all events.",
    "hints": [
      "Inline text fields duplicate bios across events; an Entity Reference to a Speaker content type keeps bios reusable.",
      "Setting cardinality to Unlimited (-1) up front avoids painful single-to-multi-value schema changes later."
    ],
    "slots": [
      {
        "id": "speaker_storage",
        "label": "Speaker Representation",
        "options": [
          {
            "value": "entity_reference_speaker",
            "label": "Entity Reference → Speaker bundle"
          },
          {
            "value": "text_long_bio",
            "label": "Plain text_long bio on Event"
          },
          {
            "value": "taxonomy_plain",
            "label": "Flat tag string (no bio/photo fields)"
          }
        ]
      },
      {
        "id": "speaker_cardinality",
        "label": "Speaker Field Cardinality",
        "options": [
          {
            "value": "1",
            "label": "Limited to 1"
          },
          {
            "value": "-1",
            "label": "Unlimited (-1)"
          }
        ]
      },
      {
        "id": "event_date",
        "label": "Event Date Storage",
        "options": [
          {
            "value": "datetime",
            "label": "Date / Date range (datetime)"
          },
          {
            "value": "string",
            "label": "Plain text string"
          }
        ]
      }
    ],
    "checks": [
      {
        "slotId": "speaker_storage",
        "accept": "entity_reference_speaker",
        "phase": 1,
        "passLabel": "Reusable Speaker entity",
        "failLabel": "Speaker data duplicated",
        "failReasons": {
          "text_long_bio": "Updating a speaker's bio requires editing every single Event node manually.",
          "taxonomy_plain": "Plain tags cannot hold structured speaker portraits and bios cleanly as editorial profiles."
        },
        "defaultFail": "Use an Entity Reference field targeting a Speaker bundle."
      },
      {
        "slotId": "speaker_cardinality",
        "accept": "-1",
        "phase": 2,
        "passLabel": "Supports multi-speaker panels",
        "failLabel": "Phase 2 panel request blocked",
        "failReasons": {
          "1": "Cardinality 1 cannot hold 2–5 co-speakers for panels."
        },
        "defaultFail": "Use Unlimited (-1) cardinality."
      },
      {
        "slotId": "event_date",
        "accept": "datetime",
        "phase": 1,
        "passLabel": "Sortable/filterable date field",
        "failLabel": "Views date sorting broken",
        "failReasons": {
          "string": "Plain text strings sort alphabetically ('April' before 'January') and break Views date filters."
        },
        "defaultFail": "Use a datetime field."
      }
    ],
    "initialState": {
      "slots": {
        "speaker_storage": "text_long_bio",
        "speaker_cardinality": "1",
        "event_date": "string"
      }
    },
    "referenceSolution": {
      "slots": {
        "speaker_storage": "entity_reference_speaker",
        "speaker_cardinality": "-1",
        "event_date": "datetime"
      }
    },
    "wrongSetups": [
      {
        "name": "Cardinality 1 breaks Phase 2",
        "state": {
          "slots": {
            "speaker_storage": "entity_reference_speaker",
            "speaker_cardinality": "1",
            "event_date": "datetime"
          }
        },
        "expectOutcome": "CHANGE_FAIL"
      },
      {
        "name": "Text bio + string date",
        "state": {
          "slots": {
            "speaker_storage": "text_long_bio",
            "speaker_cardinality": "-1",
            "event_date": "string"
          }
        },
        "expectOutcome": "SCHEMA_FAIL"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Model satisfies both Phase 1 brief and Phase 2 multi-speaker panels"
      },
      {
        "id": "CHANGE_FAIL",
        "label": "Phase 1 works, but Phase 2 multi-speaker panels break"
      },
      {
        "id": "SCHEMA_FAIL",
        "label": "Core storage or Views date sorting fails validation"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "card",
        "label": "Cardinality 1 blocks Phase 2 multi-speaker panels",
        "correctFor": [
          "CHANGE_FAIL"
        ]
      },
      {
        "id": "ref",
        "label": "Speakers need an Entity Reference bundle and dates need datetime",
        "correctFor": [
          "SCHEMA_FAIL"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Entity Reference → Speaker | Cardinality: -1 (Unlimited) | Event Date: datetime",
      "rule": "Model reusable editorial objects as referenced entities, use datetime fields for filterable dates, and plan cardinality for future multi-value needs (decreasing cardinality once multi-value data exists is blocked in Drupal).",
      "source": "Drupal.org — Entity Reference & Field API",
      "simplification": "Drupal actually lets you increase cardinality from 1 to -1, though doing so still alters display/Twig expectations; decreasing from -1 to 1 is blocked once data exists.",
      "examQuestion": {
        "prompt": "Why should event dates be stored in a Date (datetime) field instead of a plain text field?",
        "choices": [
          "Views can filter upcoming events, sort chronologically, and format timezones cleanly",
          "Plain text fields cannot be displayed in Twig templates",
          "Date fields automatically bypass Drupal's Render Cache",
          "Drupal forbids more than two text fields per content type"
        ],
        "answer": 0,
        "explanation": "Datetime fields store ISO-8601 values so Views can filter by relative dates ('now'), sort chronologically, and format per timezone."
      }
    }
  },
  {
    "id": "model-2",
    "game": "model-works",
    "number": 2,
    "title": "Reusable Media Library vs Raw Image Field",
    "domain": "site-building",
    "difficulty": "Foundational",
    "objective": "Configure hero imagery so editors can reuse approved photos across 50 articles and update alt text/credits in one place.",
    "brief": "Phase 1: Articles need a hero image. Phase 2: Legal requires updating photographer credit once and having it reflect everywhere the photo appears.",
    "hints": [
      "Core's Image field uploads a separate file per node; Media Library uses an Entity Reference to a Media entity (Image bundle)."
    ],
    "slots": [
      {
        "id": "hero_field",
        "label": "Hero Image Field Type",
        "options": [
          {
            "value": "media_reference",
            "label": "Entity Reference → Media (Image)"
          },
          {
            "value": "image_upload",
            "label": "Direct Image file field"
          }
        ]
      },
      {
        "id": "display_mode",
        "label": "Card & Hero Cropping Strategy",
        "options": [
          {
            "value": "image_styles",
            "label": "Responsive Image Styles / View Modes"
          },
          {
            "value": "two_uploads",
            "label": "Ask editors to upload two pre-cropped JPEGs"
          }
        ]
      }
    ],
    "checks": [
      {
        "slotId": "hero_field",
        "accept": "media_reference",
        "phase": 2,
        "passLabel": "Centralized Media entity reuse",
        "failLabel": "No cross-node reuse",
        "failReasons": {
          "image_upload": "Raw Image fields cannot be browsed/reused centrally via Media Library and duplicate credits."
        },
        "defaultFail": "Use an Entity Reference to Media."
      },
      {
        "slotId": "display_mode",
        "accept": "image_styles",
        "phase": 1,
        "passLabel": "Automated Image Styles",
        "failLabel": "Manual double uploads",
        "failReasons": {
          "two_uploads": "Manual pre-cropping breaks consistency and doubles editorial effort."
        },
        "defaultFail": "Use Image Styles / Responsive Image."
      }
    ],
    "initialState": {
      "slots": {
        "hero_field": "image_upload",
        "display_mode": "two_uploads"
      }
    },
    "referenceSolution": {
      "slots": {
        "hero_field": "media_reference",
        "display_mode": "image_styles"
      }
    },
    "wrongSetups": [
      {
        "name": "Direct image field",
        "state": {
          "slots": {
            "hero_field": "image_upload",
            "display_mode": "image_styles"
          }
        },
        "expectOutcome": "CHANGE_FAIL"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Photos are reusable via Media Library and auto-cropped with Image Styles"
      },
      {
        "id": "CHANGE_FAIL",
        "label": "Works for single upload, but fails Phase 2 centralized credit updates"
      },
      {
        "id": "SCHEMA_FAIL",
        "label": "Editorial workflow fails Phase 1 cropping requirements"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "media",
        "label": "Media entities (via Entity Reference) enable centralized reuse and credit updates",
        "correctFor": [
          "CHANGE_FAIL"
        ]
      },
      {
        "id": "styles",
        "label": "Image Styles generate crops automatically from one master asset",
        "correctFor": [
          "SCHEMA_FAIL"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Entity Reference → Media (Image) + Responsive Image Styles",
      "rule": "In Drupal 11, prefer Media Library (Entity Reference to Media entities) over raw File/Image fields whenever assets are reused or carry metadata (credits, focal point, alt).",
      "source": "Drupal.org — Media & Media Library",
      "simplification": "Media entities themselves wrap a source Image field internally while exposing a reusable entity wrapper.",
      "examQuestion": {
        "prompt": "Which core Drupal 11 approach lets editors pick previously uploaded images and share metadata across multiple nodes?",
        "choices": [
          "An Entity Reference field targeting the Media (Image) bundle with Media Library widget",
          "A standard Image field with 'Allow reuse' checked",
          "Storing image paths in a plain text field",
          "Using Taxonomy terms to store binary blobs"
        ],
        "answer": 0,
        "explanation": "Media + Media Library stores each asset as a reusable Media entity referenced from content types."
      }
    }
  },
  {
    "id": "model-3",
    "game": "model-works",
    "number": 3,
    "title": "Taxonomy vs List Field vs Content Type",
    "domain": "site-building",
    "difficulty": "Intermediate",
    "objective": "Classify Event Categories so editors can add new categories in production without a code deploy, while keeping Event Status locked to 3 workflow states.",
    "brief": "Editors frequently invent new Event Categories (with landing pages at /taxonomy/term/N), whereas Event Status ('Scheduled', 'Cancelled', 'Completed') drives code logic and must stay fixed.",
    "hints": [
      "Taxonomy terms are Content entities (editable in Prod without config drift). List (text) allowed values live in Field Storage Config (deployed via Git)."
    ],
    "slots": [
      {
        "id": "category_type",
        "label": "Event Category Storage",
        "options": [
          {
            "value": "taxonomy",
            "label": "Entity Reference → Taxonomy Vocabulary"
          },
          {
            "value": "list_string",
            "label": "List (text) field in config"
          }
        ]
      },
      {
        "id": "status_type",
        "label": "Event Status Storage",
        "options": [
          {
            "value": "list_string",
            "label": "List (text) field (3 fixed keys)"
          },
          {
            "value": "taxonomy",
            "label": "Open Taxonomy Vocabulary"
          }
        ]
      }
    ],
    "checks": [
      {
        "slotId": "category_type",
        "accept": "taxonomy",
        "phase": 1,
        "passLabel": "Editorial Taxonomy Vocabulary",
        "failLabel": "Categories trapped in config",
        "failReasons": {
          "list_string": "List field options live in YAML config; adding categories in Prod causes config drift and gets wiped on drush cim!"
        },
        "defaultFail": "Use Taxonomy for editor-managed categories."
      },
      {
        "slotId": "status_type",
        "accept": "list_string",
        "phase": 1,
        "passLabel": "Config-controlled status keys",
        "failLabel": "Status keys unprotected",
        "failReasons": {
          "taxonomy": "Editors could rename or delete terms that code relies on, and term IDs differ across environments."
        },
        "defaultFail": "Use List (text) for fixed code-driven keys."
      }
    ],
    "initialState": {
      "slots": {
        "category_type": "list_string",
        "status_type": "taxonomy"
      }
    },
    "referenceSolution": {
      "slots": {
        "category_type": "taxonomy",
        "status_type": "list_string"
      }
    },
    "wrongSetups": [
      {
        "name": "Swapped taxonomy and list",
        "state": {
          "slots": {
            "category_type": "list_string",
            "status_type": "taxonomy"
          }
        },
        "expectOutcome": "SCHEMA_FAIL"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Categories evolve safely in Prod and Status stays config-locked"
      },
      {
        "id": "SCHEMA_FAIL",
        "label": "Config drift or fragile status keys break the model"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "cfg-vs-tax",
        "label": "Taxonomy terms are content (safe to add in Prod); List allowed values are config (best for fixed code keys)",
        "correctFor": [
          "SCHEMA_FAIL"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Categories: Taxonomy Vocabulary | Status: List (text) field",
      "rule": "Use Taxonomy when editors add/manage terms and need term listing pages. Use List (text) when values are a small fixed set tied to application logic and tracked in config YAML.",
      "source": "Drupal.org — Taxonomy & Field types",
      "simplification": "Workflows / Content Moderation can also manage publication states when editorial approval transitions are needed.",
      "examQuestion": {
        "prompt": "Why is a Taxonomy vocabulary better than a List (text) field when non-technical editors regularly add new topic tags in production?",
        "choices": [
          "Taxonomy terms are content entities so adding them does not create config drift on drush config:import",
          "List (text) fields cannot be used in Views exposed filters",
          "Taxonomy terms are stored in settings.php",
          "List (text) fields only allow two values"
        ],
        "answer": 0,
        "explanation": "List field allowed values live in field.storage.*.yml config; editing them in Prod would be overwritten on the next config import."
      }
    }
  },
  {
    "id": "model-4",
    "game": "model-works",
    "number": 4,
    "title": "View Modes vs Duplicate Content Types",
    "domain": "site-building",
    "difficulty": "Intermediate",
    "objective": "Render the same Event node as a Full page, a compact Homepage Card, and a Search Result snippet without duplicating content.",
    "brief": "Marketing asks for a new 'Homepage Card' layout showing only image, date, and title. Choose the architecture that avoids double data entry.",
    "hints": [],
    "slots": [
      {
        "id": "layout_mechanism",
        "label": "Presentation Strategy",
        "options": [
          {
            "value": "view_mode",
            "label": "Create a custom View Mode ('card') on Event"
          },
          {
            "value": "second_bundle",
            "label": "Create a second 'Event Card' content type"
          }
        ]
      },
      {
        "id": "views_row",
        "label": "Views Display Row Plugin",
        "options": [
          {
            "value": "rendered_entity_card",
            "label": "Rendered entity → 'Card' view mode"
          },
          {
            "value": "raw_sql",
            "label": "Duplicate nodes manually into a custom block"
          }
        ]
      }
    ],
    "checks": [
      {
        "slotId": "layout_mechanism",
        "accept": "view_mode",
        "phase": 1,
        "passLabel": "Single source of truth with View Mode",
        "failLabel": "Duplicated content types",
        "failReasons": {
          "second_bundle": "Editors would have to enter every Event twice (Event + Event Card)."
        },
        "defaultFail": "Use a custom View Mode."
      },
      {
        "slotId": "views_row",
        "accept": "rendered_entity_card",
        "phase": 1,
        "passLabel": "Reusable Views row rendering",
        "failLabel": "Manual duplication",
        "failReasons": {
          "raw_sql": "Manual duplication breaks updates and cache invalidation."
        },
        "defaultFail": "Render the View Mode from Views."
      }
    ],
    "initialState": {
      "slots": {
        "layout_mechanism": "second_bundle",
        "views_row": "raw_sql"
      }
    },
    "referenceSolution": {
      "slots": {
        "layout_mechanism": "view_mode",
        "views_row": "rendered_entity_card"
      }
    },
    "wrongSetups": [
      {
        "name": "Second content type",
        "state": {
          "slots": {
            "layout_mechanism": "second_bundle",
            "views_row": "rendered_entity_card"
          }
        },
        "expectOutcome": "SCHEMA_FAIL"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "One Event node renders cleanly in Full, Card, and Search Result layouts"
      },
      {
        "id": "SCHEMA_FAIL",
        "label": "Editors face duplicate data entry or unmaintainable layouts"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "vm",
        "label": "View Modes separate presentation from storage so one node renders in many layouts",
        "correctFor": [
          "SCHEMA_FAIL"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Custom View Mode ('card') + Views Rendered Entity row style",
      "rule": "Never create a second content type just for a different visual layout. Define a View Mode under Structure → Display modes → View modes and select it in Views or Entity Reference formatters.",
      "source": "Drupal.org — View modes",
      "simplification": "Form modes similarly let you show different subsets of fields on create/edit forms.",
      "examQuestion": {
        "prompt": "How do you show the same Article node with 6 fields on its main page and only 2 fields in a sidebar listing without duplicating content?",
        "choices": [
          "Configure a separate View Mode (e.g. 'Teaser' or 'Card') under Manage Display",
          "Create a second Article Sidebar content type",
          "Hide 4 fields with CSS display:none on the full page",
          "Duplicate the node with a different URL alias"
        ],
        "answer": 0,
        "explanation": "View Modes control which fields and formatters render for each presentation context from a single canonical node."
      }
    }
  },
  {
    "id": "model-5",
    "game": "model-works",
    "number": 5,
    "title": "Shared Field Storage Trap",
    "domain": "site-building",
    "difficulty": "Expert",
    "objective": "Reuse field_sponsor on both Event and Podcast bundles while allowing Event to hold unlimited sponsors and Podcast to hold only 1.",
    "brief": "Phase 2 trap: Field Storage cardinality is shared across ALL bundles of the same entity type! Pick the safe schema design.",
    "hints": [],
    "slots": [
      {
        "id": "storage_design",
        "label": "Sponsor Field Storage Strategy",
        "options": [
          {
            "value": "separate_fields",
            "label": "Use separate field_event_sponsors (-1) and field_podcast_sponsor (1)"
          },
          {
            "value": "shared_storage_conflict",
            "label": "Reuse field_sponsor and set cardinality 1 on Podcast only"
          }
        ]
      },
      {
        "id": "target_config",
        "label": "Allowed Target Bundles (Per-Bundle Instance)",
        "options": [
          {
            "value": "instance_settings",
            "label": "Configured per bundle in field.field.node.<bundle>.<field>.yml"
          },
          {
            "value": "storage_only",
            "label": "Locked globally in field.storage.node.<field>.yml"
          }
        ]
      }
    ],
    "checks": [
      {
        "slotId": "storage_design",
        "accept": "separate_fields",
        "phase": 2,
        "passLabel": "Avoids shared cardinality collision",
        "failLabel": "Cardinality is global on FieldStorageConfig",
        "failReasons": {
          "shared_storage_conflict": "In Drupal, cardinality lives on field.storage (shared across all bundles). Setting it to 1 on Podcast forces Event to 1 too!"
        },
        "defaultFail": "Separate field storages when bundles require different cardinalities."
      },
      {
        "slotId": "target_config",
        "accept": "instance_settings",
        "phase": 1,
        "passLabel": "Per-bundle field instance config",
        "failLabel": "Confused storage vs instance config",
        "failReasons": {
          "storage_only": "Target bundles and labels live in field.field.* (instance), while type and cardinality live in field.storage.*."
        },
        "defaultFail": "Target bundles belong on field.field.* instance config."
      }
    ],
    "initialState": {
      "slots": {
        "storage_design": "shared_storage_conflict",
        "target_config": "storage_only"
      }
    },
    "referenceSolution": {
      "slots": {
        "storage_design": "separate_fields",
        "target_config": "instance_settings"
      }
    },
    "wrongSetups": [
      {
        "name": "Shared storage cardinality trap",
        "state": {
          "slots": {
            "storage_design": "shared_storage_conflict",
            "target_config": "instance_settings"
          }
        },
        "expectOutcome": "CHANGE_FAIL"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Event supports unlimited sponsors and Podcast enforces 1 cleanly"
      },
      {
        "id": "CHANGE_FAIL",
        "label": "Shared FieldStorageConfig cardinality collides across bundles"
      },
      {
        "id": "SCHEMA_FAIL",
        "label": "Storage vs instance config responsibilities are mixed up"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "storage-card",
        "label": "Cardinality is defined on field.storage.* and applies to EVERY bundle that reuses the field",
        "correctFor": [
          "CHANGE_FAIL"
        ]
      },
      {
        "id": "inst",
        "label": "Target bundles are configured per bundle in field.field.*",
        "correctFor": [
          "SCHEMA_FAIL"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Separate field storages for differing cardinalities; target bundles live on field.field.* instances",
      "rule": "In Drupal's Field API, field.storage.<entity>.<field>.yml controls field type, target entity type, and cardinality globally across bundles; field.field.<entity>.<bundle>.<field>.yml controls label, required flag, default value, and target bundles.",
      "source": "Drupal.org — FieldStorageConfig vs FieldConfig",
      "simplification": "You could also allow unlimited storage and enforce a 1-item constraint on Podcast via custom validation, but separate fields are cleaner for site builders.",
      "examQuestion": {
        "prompt": "Which setting is shared across ALL content types that reuse the same Drupal field?",
        "choices": [
          "Field cardinality (number of values)",
          "Field label",
          "Required checkbox",
          "Help text"
        ],
        "answer": 0,
        "explanation": "Cardinality is stored in FieldStorageConfig (field.storage.*) and therefore applies to every bundle using that field."
      }
    }
  },
  {
    "id": "deploy-1",
    "game": "release-train",
    "number": 1,
    "title": "Canonical drush deploy Order",
    "domain": "back-end",
    "difficulty": "Foundational",
    "objective": "Order the four core steps that drush deploy runs after code is updated on production.",
    "brief": "A release includes a schema update (hook_update_N), new Views YAML config, and a post-config deploy hook (hook_deploy_NAME). Put the steps in exact Drush deploy order.",
    "hints": [
      "Drush deploy runs: updatedb → config:import → cache:rebuild → deploy:hook.",
      "Database updates must run BEFORE config:import so new schema/modules exist before importing their config."
    ],
    "steps": [
      {
        "id": "updatedb",
        "cmd": "drush updatedb",
        "desc": "Runs hook_update_N() and hook_post_update_NAME()"
      },
      {
        "id": "cim",
        "cmd": "drush config:import",
        "desc": "Imports YAML from config sync directory"
      },
      {
        "id": "cr",
        "cmd": "drush cache:rebuild",
        "desc": "Rebuilds container, plugin discovery & caches"
      },
      {
        "id": "deploy_hook",
        "cmd": "drush deploy:hook",
        "desc": "Runs hook_deploy_NAME() after config exists"
      }
    ],
    "orderRules": [
      {
        "before": "updatedb",
        "after": "cim",
        "reason": "config:import failed: database schema updates (updatedb) must run before importing new config!"
      },
      {
        "before": "cim",
        "after": "cr",
        "reason": "cache:rebuild ran too early — caches were built from stale config before config:import!"
      },
      {
        "before": "cr",
        "after": "deploy_hook",
        "reason": "deploy:hook ran before cache:rebuild; new plugin/service definitions from config aren't rebuilt yet."
      },
      {
        "before": "cim",
        "after": "deploy_hook",
        "reason": "hook_deploy_NAME() expects imported config (like new fields/bundles) to already exist!"
      }
    ],
    "expectedOrder": [
      "updatedb",
      "cim",
      "cr",
      "deploy_hook"
    ],
    "initialState": {
      "order": [
        "cim",
        "updatedb",
        "deploy_hook",
        "cr"
      ]
    },
    "referenceSolution": {
      "order": [
        "updatedb",
        "cim",
        "cr",
        "deploy_hook"
      ]
    },
    "wrongSetups": [
      {
        "name": "cim before updatedb",
        "state": {
          "order": [
            "cim",
            "updatedb",
            "cr",
            "deploy_hook"
          ]
        },
        "expectOutcome": "ORDER_FAIL"
      },
      {
        "name": "deploy_hook before cim",
        "state": {
          "order": [
            "updatedb",
            "deploy_hook",
            "cim",
            "cr"
          ]
        },
        "expectOutcome": "ORDER_FAIL"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "All 4 steps succeed in canonical drush deploy order"
      },
      {
        "id": "ORDER_FAIL",
        "label": "Deploy halts because a step ran before its prerequisite"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "order",
        "label": "updatedb must precede config:import, which precedes cache:rebuild and deploy:hook",
        "correctFor": [
          "ORDER_FAIL"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "drush updatedb → drush config:import → drush cache:rebuild → drush deploy:hook",
      "rule": "The standardized drush deploy sequence is: updatedb → config:import → cache:rebuild → deploy:hook (and in Drupal 11.2+, optional cache:warm).",
      "source": "drush.org/latest/deploycommand/",
      "simplification": "Drush updatedb internally runs both hook_update_N() (low-level) and hook_post_update_NAME() (full API, pre-config-import).",
      "examQuestion": {
        "prompt": "In drush deploy, which hook runs AFTER drush config:import has finished?",
        "choices": [
          "hook_deploy_NAME()",
          "hook_update_N()",
          "hook_post_update_NAME()",
          "hook_install()"
        ],
        "answer": 0,
        "explanation": "hook_update_N() and hook_post_update_NAME() run during updatedb (before config:import); hook_deploy_NAME() runs during deploy:hook (after config:import)."
      }
    }
  },
  {
    "id": "deploy-2",
    "game": "release-train",
    "number": 2,
    "title": "Config Export Trap on Production",
    "domain": "back-end",
    "difficulty": "Foundational",
    "objective": "Assemble a safe production deploy pipeline and remove the dangerous command that would overwrite Git config.",
    "brief": "A junior dev's CI script accidentally included drush config:export inside the production deploy job. Build the clean pipeline.",
    "hints": [
      "Never run config:export (cex) on production deploys — it exports Prod active config and overwrites your Git sync directory!"
    ],
    "steps": [
      {
        "id": "composer",
        "cmd": "composer install --no-dev --optimize-autoloader",
        "desc": "Install locked production PHP packages"
      },
      {
        "id": "updatedb",
        "cmd": "drush updatedb -y",
        "desc": "Apply DB & post-update hooks"
      },
      {
        "id": "cim",
        "cmd": "drush config:import -y",
        "desc": "Sync YAML config into Prod DB"
      },
      {
        "id": "cr",
        "cmd": "drush cache:rebuild",
        "desc": "Clear & rebuild caches"
      },
      {
        "id": "cex",
        "cmd": "drush config:export -y",
        "desc": "TRAP: Exports Prod DB config into sync folder",
        "trapReason": "drush config:export on Prod overwrites your sync YAML with Prod drift instead of importing the release!"
      }
    ],
    "forbiddenSteps": [
      "cex"
    ],
    "orderRules": [
      {
        "before": "composer",
        "after": "updatedb",
        "reason": "updatedb ran before composer install — new module code isn't on disk yet!"
      },
      {
        "before": "updatedb",
        "after": "cim",
        "reason": "updatedb must run before config:import."
      },
      {
        "before": "cim",
        "after": "cr",
        "reason": "cache:rebuild should run after config:import."
      }
    ],
    "expectedOrder": [
      "composer",
      "updatedb",
      "cim",
      "cr"
    ],
    "initialState": {
      "order": [
        "composer",
        "cex",
        "updatedb",
        "cim",
        "cr"
      ]
    },
    "referenceSolution": {
      "order": [
        "composer",
        "updatedb",
        "cim",
        "cr"
      ]
    },
    "wrongSetups": [
      {
        "name": "Includes config:export",
        "state": {
          "order": [
            "composer",
            "cex",
            "updatedb",
            "cim",
            "cr"
          ]
        },
        "expectOutcome": "TRAP_CMD"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Deploy installs prod dependencies and imports config cleanly"
      },
      {
        "id": "TRAP_CMD",
        "label": "Deploy aborts because config:export corrupts the sync directory"
      },
      {
        "id": "ORDER_FAIL",
        "label": "Deploy halts due to out-of-order steps"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "cex-trap",
        "label": "config:export belongs in local dev, never in production deploy pipelines",
        "correctFor": [
          "TRAP_CMD"
        ]
      },
      {
        "id": "seq",
        "label": "composer install must run before updatedb → config:import → cache:rebuild",
        "correctFor": [
          "ORDER_FAIL"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "composer install --no-dev → drush updatedb → drush config:import → drush cache:rebuild",
      "rule": "Config flows forward: edit in Dev → drush cex → commit to Git → deploy to Prod → drush cim. Also always pass --no-dev to Composer on production.",
      "source": "Drupal.org — Configuration Management Workflow",
      "simplification": "Production deploys typically toggle maintenance mode or run blue/green builds around these commands.",
      "examQuestion": {
        "prompt": "Why should CI run composer install --no-dev instead of composer update during a production deployment?",
        "choices": [
          "composer install honors exact versions in composer.lock and --no-dev omits testing/debug tools",
          "composer update deletes the vendor directory",
          "composer install automatically runs drush updatedb",
          "Drupal 11 refuses to boot if composer.lock is present"
        ],
        "answer": 0,
        "explanation": "composer install --no-dev installs the exact tested versions from composer.lock without dev-only packages like PHPUnit or Devel."
      }
    }
  },
  {
    "id": "deploy-3",
    "game": "release-train",
    "number": 3,
    "title": "UUID Mismatch Diagnosis",
    "domain": "back-end",
    "difficulty": "Intermediate",
    "objective": "Order the recovery deploy AND diagnose why drush config:import failed with a site UUID mismatch.",
    "brief": "Log excerpt: Configuration cannot be imported because the site UUID does not match: target 9a4f... vs sync 2c8b...",
    "hints": [
      "Drupal refuses config import between two unrelated installs that have different system.site UUIDs."
    ],
    "logSnippet": "[error] Site UUID in source storage does not match the target storage.\n  sync:   2c8b11e0-4c99-4a12-9f02-112233445566\n  active: 9a4f77b2-1d10-4b33-8e44-998877665544",
    "steps": [
      {
        "id": "set_uuid",
        "cmd": "drush cset system.site uuid 2c8b... -y",
        "desc": "Align target site UUID with sync repo"
      },
      {
        "id": "cim",
        "cmd": "drush config:import -y",
        "desc": "Import full config sync"
      },
      {
        "id": "cr",
        "cmd": "drush cache:rebuild",
        "desc": "Rebuild caches"
      }
    ],
    "orderRules": [
      {
        "before": "set_uuid",
        "after": "cim",
        "reason": "config:import fails again until system.site uuid matches sync."
      },
      {
        "before": "cim",
        "after": "cr",
        "reason": "cache:rebuild should follow config:import."
      }
    ],
    "expectedOrder": [
      "set_uuid",
      "cim",
      "cr"
    ],
    "diagnosisOptions": [
      {
        "id": "uuid",
        "label": "Target site was installed fresh instead of cloned from DB, giving it a different system.site UUID"
      },
      {
        "id": "perms",
        "label": "The sites/default/files directory is not writable"
      },
      {
        "id": "twig",
        "label": "A Twig syntax error blocked Symfony DI compilation"
      }
    ],
    "expectedDiagnosis": "uuid",
    "initialState": {
      "order": [
        "cim",
        "set_uuid",
        "cr"
      ],
      "diagnosis": "perms"
    },
    "referenceSolution": {
      "order": [
        "set_uuid",
        "cim",
        "cr"
      ],
      "diagnosis": "uuid"
    },
    "wrongSetups": [
      {
        "name": "Wrong diagnosis",
        "state": {
          "order": [
            "set_uuid",
            "cim",
            "cr"
          ],
          "diagnosis": "perms"
        },
        "expectOutcome": "DIAG_FAIL"
      },
      {
        "name": "cim before set_uuid",
        "state": {
          "order": [
            "cim",
            "set_uuid",
            "cr"
          ],
          "diagnosis": "uuid"
        },
        "expectOutcome": "ORDER_FAIL"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "UUID is aligned, config imports cleanly, and log is accurately diagnosed"
      },
      {
        "id": "ORDER_FAIL",
        "label": "config:import rejects the sync again before UUID is set"
      },
      {
        "id": "DIAG_FAIL",
        "label": "Pipeline order works, but root-cause diagnosis is wrong"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "uuid-first",
        "label": "system.site uuid must match sync before config:import will proceed",
        "correctFor": [
          "ORDER_FAIL",
          "DIAG_FAIL"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Align system.site uuid → drush config:import → drush cache:rebuild",
      "rule": "Drupal verifies system.site:uuid before importing config to prevent accidentally importing Site A's config into Site B. Always clone databases from the same origin or install with --existing-config.",
      "source": "Drupal.org — Managing your site's configuration",
      "simplification": "If the fresh install also created default shortcut entities, you may need to delete shortcut entities before importing.",
      "examQuestion": {
        "prompt": "How can you install a brand-new Drupal 11 site directly from an existing config sync directory without hitting a UUID mismatch?",
        "choices": [
          "drush site:install --existing-config",
          "drush config:import --force-uuid",
          "Delete system.site.yml from config/sync",
          "Run drush updatedb before installing"
        ],
        "answer": 0,
        "explanation": "drush site:install --existing-config bootstraps Drupal using the UUID and configuration already in your config sync directory."
      }
    }
  },
  {
    "id": "deploy-4",
    "game": "release-train",
    "number": 4,
    "title": "post_update vs deploy_hook Timing",
    "domain": "back-end",
    "difficulty": "Intermediate",
    "objective": "Diagnose why a data-migration hook crashed looking for field_event_badge, and fix the deploy order.",
    "brief": "Log excerpt: Field field_event_badge is unknown inside my_module_post_update_fill_badges(). That field is introduced for the first time in THIS release's config/sync!",
    "hints": [],
    "logSnippet": "[notice] Update started: my_module_post_update_fill_badges\n[error] InvalidArgumentException: Field field_event_badge is unknown.\nNote: field.field.node.event.field_event_badge.yml is in config/sync (not imported yet).",
    "steps": [
      {
        "id": "updatedb",
        "cmd": "drush updatedb -y",
        "desc": "Runs schema & pre-config updates"
      },
      {
        "id": "cim",
        "cmd": "drush config:import -y",
        "desc": "Creates field_event_badge from YAML"
      },
      {
        "id": "cr",
        "cmd": "drush cache:rebuild",
        "desc": "Rebuilds entity field map"
      },
      {
        "id": "deploy_hook",
        "cmd": "drush deploy:hook -y",
        "desc": "Runs my_module_deploy_fill_badges() AFTER field exists"
      }
    ],
    "orderRules": [
      {
        "before": "updatedb",
        "after": "cim",
        "reason": "updatedb precedes config:import."
      },
      {
        "before": "cim",
        "after": "cr",
        "reason": "cache:rebuild follows config:import."
      },
      {
        "before": "cr",
        "after": "deploy_hook",
        "reason": "deploy:hook runs after config:import & cache:rebuild."
      }
    ],
    "expectedOrder": [
      "updatedb",
      "cim",
      "cr",
      "deploy_hook"
    ],
    "diagnosisOptions": [
      {
        "id": "move-to-deploy",
        "label": "hook_post_update_NAME() ran BEFORE config:import; move the field-populating logic into hook_deploy_NAME()"
      },
      {
        "id": "run-cr-first",
        "label": "Just run drush cr twice before updatedb"
      },
      {
        "id": "ignore-field",
        "label": "Delete field.field.node.event.field_event_badge.yml"
      }
    ],
    "expectedDiagnosis": "move-to-deploy",
    "initialState": {
      "order": [
        "updatedb",
        "deploy_hook",
        "cim",
        "cr"
      ],
      "diagnosis": "run-cr-first"
    },
    "referenceSolution": {
      "order": [
        "updatedb",
        "cim",
        "cr",
        "deploy_hook"
      ],
      "diagnosis": "move-to-deploy"
    },
    "wrongSetups": [
      {
        "name": "deploy_hook before cim",
        "state": {
          "order": [
            "updatedb",
            "deploy_hook",
            "cim",
            "cr"
          ],
          "diagnosis": "move-to-deploy"
        },
        "expectOutcome": "ORDER_FAIL"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Field is created by config:import, then populated safely in hook_deploy_NAME()"
      },
      {
        "id": "ORDER_FAIL",
        "label": "Hook runs before config:import creates the field"
      },
      {
        "id": "DIAG_FAIL",
        "label": "Misdiagnosed why post_update couldn't see the new field"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "timing",
        "label": "hook_post_update_NAME runs in updatedb (pre-cim); hook_deploy_NAME runs post-cim",
        "correctFor": [
          "ORDER_FAIL",
          "DIAG_FAIL"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Move post-config content population to hook_deploy_NAME() and run updatedb → cim → cr → deploy:hook",
      "rule": "Use hook_update_N() for low-level schema changes, hook_post_update_NAME() for pre-config-import updates, and hook_deploy_NAME() for content/entity work that depends on newly imported config.",
      "source": "drush.org/latest/deploycommand/ — Authoring update functions",
      "simplification": "hook_deploy_NAME() lives in MYMODULE.deploy.php and is executed automatically by drush deploy.",
      "examQuestion": {
        "prompt": "Where should you put a one-time script that populates a brand-new field being added via config/sync in the same release?",
        "choices": [
          "hook_deploy_NAME() in mymodule.deploy.php",
          "hook_update_N() in mymodule.install",
          "hook_post_update_NAME() in mymodule.post_update.php",
          "hook_cron() in mymodule.module"
        ],
        "answer": 0,
        "explanation": "hook_deploy_NAME() runs AFTER config:import creates the new field; hook_update_N and hook_post_update_NAME both run BEFORE config:import."
      }
    }
  },
  {
    "id": "deploy-5",
    "game": "release-train",
    "number": 5,
    "title": "Unmet Config Dependency on Module Uninstall",
    "domain": "back-end",
    "difficulty": "Expert",
    "objective": "Diagnose a failed drush config:import caused by removing a module while a View still depends on it, and sequence the fix.",
    "brief": "Log excerpt: Configuration views.view.promo depends on the promo_slider module that will not be installed after import.",
    "hints": [],
    "logSnippet": "[error] The import failed due to the following reasons:\n  Configuration views.view.promo depends on the promo_slider module that will not be installed after import.",
    "steps": [
      {
        "id": "fix_yaml",
        "cmd": "Remove/update views.view.promo in sync YAML",
        "desc": "Delete or strip promo_slider dependency in Git"
      },
      {
        "id": "updatedb",
        "cmd": "drush updatedb -y",
        "desc": "Apply any pending updates"
      },
      {
        "id": "cim",
        "cmd": "drush config:import -y",
        "desc": "Uninstalls promo_slider & updates View cleanly"
      },
      {
        "id": "cr",
        "cmd": "drush cache:rebuild",
        "desc": "Rebuild caches"
      }
    ],
    "orderRules": [
      {
        "before": "fix_yaml",
        "after": "cim",
        "reason": "config:import still fails with unmet dependency until views.view.promo no longer depends on promo_slider."
      },
      {
        "before": "updatedb",
        "after": "cim",
        "reason": "updatedb must precede config:import."
      },
      {
        "before": "cim",
        "after": "cr",
        "reason": "cache:rebuild follows config:import."
      }
    ],
    "expectedOrder": [
      "fix_yaml",
      "updatedb",
      "cim",
      "cr"
    ],
    "diagnosisOptions": [
      {
        "id": "dep-still-in-sync",
        "label": "core.extension.yml uninstalls promo_slider, but views.view.promo.yml still lists promo_slider under dependencies.module"
      },
      {
        "id": "composer-lock",
        "label": "composer.lock is missing the dev dependencies"
      },
      {
        "id": "mem-limit",
        "label": "PHP memory_limit is too low for Views"
      }
    ],
    "expectedDiagnosis": "dep-still-in-sync",
    "initialState": {
      "order": [
        "updatedb",
        "cim",
        "fix_yaml",
        "cr"
      ],
      "diagnosis": "composer-lock"
    },
    "referenceSolution": {
      "order": [
        "fix_yaml",
        "updatedb",
        "cim",
        "cr"
      ],
      "diagnosis": "dep-still-in-sync"
    },
    "wrongSetups": [
      {
        "name": "cim before fixing YAML",
        "state": {
          "order": [
            "updatedb",
            "cim",
            "fix_yaml",
            "cr"
          ],
          "diagnosis": "dep-still-in-sync"
        },
        "expectOutcome": "ORDER_FAIL"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Dependency removed in YAML, config:import succeeds cleanly"
      },
      {
        "id": "ORDER_FAIL",
        "label": "config:import rejects the unmet module dependency"
      },
      {
        "id": "DIAG_FAIL",
        "label": "Pipeline fixed, but root-cause diagnosis is off"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "unmet",
        "label": "Drupal validates all config dependencies before importing; remove the module dependency from views.view.promo.yml first",
        "correctFor": [
          "ORDER_FAIL",
          "DIAG_FAIL"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Remove promo_slider dependency from views.view.promo.yml → updatedb → cim → cr",
      "rule": "Drupal validates the entire config sync dependency graph before importing. Never manually edit core.extension.yml without also updating/deleting dependent config entities via drush pm:uninstall + drush cex.",
      "source": "Drupal.org — Configuration dependencies",
      "simplification": "Running drush pm:uninstall promo_slider locally automatically cleans or warns about dependent config before you run drush cex.",
      "examQuestion": {
        "prompt": "What happens if core.extension.yml removes module X while a View YAML in config/sync still lists module X under dependencies.module?",
        "choices": [
          "drush config:import aborts with a validation error before changing active config",
          "Drupal silently deletes the View during import",
          "Drupal automatically re-enables module X",
          "The site enters maintenance mode permanently"
        ],
        "answer": 0,
        "explanation": "ConfigImporter validates all dependencies upfront and aborts the entire import if any config depends on an uninstalled module."
      }
    }
  },
  {
    "id": "oncall-1",
    "game": "on-call",
    "number": 1,
    "title": "Sev-2: Homepage Ticker Frozen After Edits",
    "domain": "back-end",
    "difficulty": "Foundational",
    "objective": "Investigate why editors' updates to the Announcement banner don't appear on the homepage, and ship a permanent fix (not a temporary mask).",
    "brief": "Pager alert: Editors saved the Site Announcement node 10 minutes ago, but anonymous users still see yesterday's alert.",
    "hints": [
      "Run investigative tools first! Notice what happens if you only run drush cr — it masks the symptom once, then breaks again on the next edit."
    ],
    "tools": [
      {
        "id": "xdebug",
        "label": "Xdebug / Render Inspector",
        "output": "AnnouncementBlock::build() returns ['#markup' => $node->label()] with #cache => ['max-age' => -1] and NO tags.",
        "tone": "ok"
      },
      {
        "id": "drush-cr",
        "label": "Run drush cr (Live)",
        "output": "Page updated temporarily — WARNING: next editor save still stays stale!",
        "tone": "warn"
      },
      {
        "id": "watchdog",
        "label": "drush ws --severity=Error",
        "output": "0 PHP errors logged. HTTP 200 X-Drupal-Cache: HIT.",
        "tone": "ok"
      }
    ],
    "fixes": [
      {
        "id": "cr-cron",
        "label": "Schedule drush cr every 5 minutes via cron",
        "outcome": "MASKED",
        "consequence": "Symptom disappeared briefly, then recurred on the next edit AND spiked DB CPU by flushing the entire site cache."
      },
      {
        "id": "add-tag",
        "label": "Attach $node->getCacheTags() (node:88) via addCacheableDependency()",
        "outcome": "PASS",
        "consequence": "Homepage refreshed immediately on the next edit while keeping X-Drupal-Cache: HIT at 98%."
      },
      {
        "id": "disable-page-cache",
        "label": "Uninstall Internal Page Cache module",
        "outcome": "REGRESSION",
        "consequence": "SEV-1: Anonymous traffic hit PHP/MySQL on every request and site latency jumped 12x."
      }
    ],
    "initialState": {
      "toolsUsed": [],
      "fixId": ""
    },
    "referenceSolution": {
      "toolsUsed": [
        "xdebug"
      ],
      "fixId": "add-tag"
    },
    "wrongSetups": [
      {
        "name": "Cron drush cr mask",
        "state": {
          "toolsUsed": [
            "drush-cr"
          ],
          "fixId": "cr-cron"
        },
        "expectOutcome": "MASKED"
      },
      {
        "name": "Uninstall Page Cache",
        "state": {
          "toolsUsed": [],
          "fixId": "disable-page-cache"
        },
        "expectOutcome": "REGRESSION"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Incident resolved permanently; future edits invalidate automatically"
      },
      {
        "id": "MASKED",
        "label": "Only masks the symptom temporarily; next edit goes stale again"
      },
      {
        "id": "REGRESSION",
        "label": "Causes a Sev-1 performance regression"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "mask",
        "label": "drush cr only clears cache once; attaching the entity's cache tags fixes the root cause",
        "correctFor": [
          "MASKED"
        ]
      },
      {
        "id": "perf",
        "label": "Disabling Page Cache destroys anonymous throughput instead of fixing cache tags",
        "correctFor": [
          "REGRESSION"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Inspect render array → addCacheableDependency($node) (attaches node:88 tag)",
      "rule": "A manual drush cr is a diagnostic clue, never a production fix for stale content. Always attach the entity's cache tags via $renderer->addCacheableDependency($build, $entity).",
      "source": "Drupal.org — Cache tags",
      "simplification": "You can also inspect X-Drupal-Cache-Tags response headers (when enabled in services.yml) to verify which tags are present.",
      "examQuestion": {
        "prompt": "Running drush cr fixes a stale block once, but the next node edit is stale again. What is the most likely root cause?",
        "choices": [
          "The block's render array is missing the node's cache tag",
          "Twig auto-escaping is disabled",
          "Cron has not run recently",
          "The database needs drush updatedb"
        ],
        "answer": 0,
        "explanation": "If drush cr temporarily fixes staleness until the next edit, the render array is cached without the cache tag needed to invalidate it."
      }
    }
  },
  {
    "id": "oncall-2",
    "game": "on-call",
    "number": 2,
    "title": "Sev-1: WSOD After Custom Service Deploy",
    "domain": "back-end",
    "difficulty": "Foundational",
    "objective": "Diagnose a White Screen of Death (HTTP 500) right after deploying a new controller, and ship the exact fix.",
    "brief": "Pager alert: /events/export returns HTTP 500 immediately after merging PR #42.",
    "hints": [
      "Check watchdog logs (drush ws) to read the actual Symfony ServiceNotFoundException!"
    ],
    "tools": [
      {
        "id": "watchdog",
        "label": "drush ws --count=3",
        "output": "Symfony\\Component\\DependencyInjection\\Exception\\ServiceNotFoundException: You have requested a non-existent service 'entity.manager'. Did you mean 'entity_type.manager'?",
        "tone": "ok"
      },
      {
        "id": "drush-cr",
        "label": "Run drush cr",
        "output": "Cache rebuild completed, but /events/export still throws HTTP 500.",
        "tone": "warn"
      }
    ],
    "fixes": [
      {
        "id": "fix-id",
        "label": "Inject '@entity_type.manager' (EntityTypeManagerInterface) instead of removed 'entity.manager'",
        "outcome": "PASS",
        "consequence": "Container compiled and /events/export returned HTTP 200."
      },
      {
        "id": "silence-err",
        "label": "Set error_level = 'hide' in settings.php",
        "outcome": "MASKED",
        "consequence": "Error text is hidden, but /events/export still crashes with HTTP 500."
      },
      {
        "id": "chmod",
        "label": "chmod 777 sites/default",
        "outcome": "REGRESSION",
        "consequence": "SEV-1 security regression; HTTP 500 persists."
      }
    ],
    "initialState": {
      "toolsUsed": [],
      "fixId": ""
    },
    "referenceSolution": {
      "toolsUsed": [
        "watchdog"
      ],
      "fixId": "fix-id"
    },
    "wrongSetups": [
      {
        "name": "Hide errors",
        "state": {
          "toolsUsed": [],
          "fixId": "silence-err"
        },
        "expectOutcome": "MASKED"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Service resolves and /events/export returns HTTP 200"
      },
      {
        "id": "MASKED",
        "label": "Hides error display but HTTP 500 remains"
      },
      {
        "id": "REGRESSION",
        "label": "Introduces a security regression without fixing the crash"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "svc-id",
        "label": "entity.manager was removed in Drupal 9+; Drupal 11 uses entity_type.manager",
        "correctFor": [
          "MASKED",
          "REGRESSION",
          "WRONG"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Read drush ws → replace removed 'entity.manager' with 'entity_type.manager'",
      "rule": "In Drupal 10/11, the deprecated entity.manager service does not exist; inject entity_type.manager (EntityTypeManagerInterface) via DI or autowire: true.",
      "source": "Drupal.org — EntityTypeManagerInterface (Drupal 11)",
      "simplification": "Drupal 11 supports autowire: true in *.services.yml so type-hinting EntityTypeManagerInterface resolves automatically without manual @service strings.",
      "examQuestion": {
        "prompt": "Which service ID provides entity storage handlers (like loading nodes) in Drupal 11?",
        "choices": [
          "entity_type.manager",
          "entity.manager",
          "node.storage.factory",
          "drupal.entity_loader"
        ],
        "answer": 0,
        "explanation": "entity_type.manager (EntityTypeManagerInterface) is the Drupal 10/11 service used to call ->getStorage('node')."
      }
    }
  },
  {
    "id": "oncall-3",
    "game": "on-call",
    "number": 3,
    "title": "Sev-1: Authenticated User Sees Another User's Profile",
    "domain": "back-end",
    "difficulty": "Intermediate",
    "objective": "Triage a privacy leak where Bob sees Alice's dashboard greeting and fix it without killing caching for the rest of the site.",
    "brief": "Pager alert: Support received screenshots of Bob seeing 'Welcome back, Alice!' on /member/home.",
    "hints": [
      "Inspect the block's cache contexts with Xdebug or response headers."
    ],
    "tools": [
      {
        "id": "xdebug",
        "label": "Inspect Response Headers",
        "output": "X-Drupal-Dynamic-Cache: HIT | X-Drupal-Cache-Contexts: languages:language_interface theme user.permissions (missing 'user'!)",
        "tone": "ok"
      },
      {
        "id": "drush-cr",
        "label": "Run drush cr",
        "output": "Cleared cache once — then Charlie loaded the page and Alice saw Charlie's name!",
        "tone": "warn"
      }
    ],
    "fixes": [
      {
        "id": "add-user-ctx",
        "label": "Add 'user' cache context (or #lazy_builder) to the personal greeting block",
        "outcome": "PASS",
        "consequence": "Every member sees only their own greeting; Dynamic Page Cache serves safely."
      },
      {
        "id": "add-roles-ctx",
        "label": "Add 'user.roles' cache context",
        "outcome": "WRONG",
        "consequence": "Alice and Bob share the same 'member' role, so Bob STILL sees Alice's name!"
      },
      {
        "id": "cr-loop",
        "label": "Run drush cr after each login",
        "outcome": "MASKED",
        "consequence": "Race conditions still leak greetings under concurrent traffic and crush DB performance."
      }
    ],
    "initialState": {
      "toolsUsed": [],
      "fixId": ""
    },
    "referenceSolution": {
      "toolsUsed": [
        "xdebug"
      ],
      "fixId": "add-user-ctx"
    },
    "wrongSetups": [
      {
        "name": "user.roles still leaks",
        "state": {
          "toolsUsed": [
            "xdebug"
          ],
          "fixId": "add-roles-ctx"
        },
        "expectOutcome": "WRONG"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Each user gets an isolated greeting with no cross-user leak"
      },
      {
        "id": "WRONG",
        "label": "Leak continues between users who share the same role"
      },
      {
        "id": "MASKED",
        "label": "Clearing cache doesn't prevent concurrent leaks"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "user-ctx",
        "label": "Per-user output (names, private data) requires the 'user' cache context (not user.roles)",
        "correctFor": [
          "WRONG",
          "MASKED"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Add 'user' cache context (ideally inside a #lazy_builder placeholder)",
      "rule": "When output contains per-account data (like a user's name or private tickets), 'user.roles' is insufficient — you MUST vary by 'user' and ideally auto-placeholder via #lazy_builder.",
      "source": "Drupal.org — Cache contexts & Auto-placeholdering",
      "simplification": "Drupal's auto-placeholdering automatically converts render arrays with 'user' or 'session' context into BigPipe / Dynamic Page Cache placeholders when using #lazy_builder.",
      "examQuestion": {
        "prompt": "Why does user.roles fail to prevent a cache leak on a block displaying 'Hello, {{ user.displayName }}'?",
        "choices": [
          "Two users with the same role share the same user.roles cache key, so the second user sees the first user's name",
          "user.roles only works for anonymous visitors",
          "Twig ignores user.roles contexts",
          "user.roles disables Dynamic Page Cache"
        ],
        "answer": 0,
        "explanation": "Users with identical roles share one cache variant under user.roles; per-account text requires the user cache context."
      }
    }
  },
  {
    "id": "oncall-4",
    "game": "on-call",
    "number": 4,
    "title": "Sev-2: New Twig Template Completely Ignored",
    "domain": "front-end",
    "difficulty": "Intermediate",
    "objective": "Find out why node--event_card--teaser.html.twig isn't rendering in production and fix it cleanly.",
    "brief": "Front-end team added templates/node--event_card--teaser.html.twig for the event_card bundle, ran drush cr, and Drupal still renders node.html.twig.",
    "hints": [],
    "tools": [
      {
        "id": "twig-debug",
        "label": "Enable Twig Debug Output",
        "output": "FILE NAME SUGGESTIONS:\n  * node--event-card--teaser.html.twig\n  * node--event-card.html.twig\n  x node.html.twig",
        "tone": "ok"
      },
      {
        "id": "drush-cr",
        "label": "Run drush cr again",
        "output": "Registry rebuilt, still using x node.html.twig.",
        "tone": "warn"
      }
    ],
    "fixes": [
      {
        "id": "rename-hyphen",
        "label": "Rename file to node--event-card--teaser.html.twig (hyphens) + drush cr",
        "outcome": "PASS",
        "consequence": "Twig debug immediately marks x node--event-card--teaser.html.twig active."
      },
      {
        "id": "edit-core",
        "label": "Edit core/modules/node/templates/node.html.twig directly",
        "outcome": "REGRESSION",
        "consequence": "Hacking core breaks on the next Drupal security update and affects every content type!"
      },
      {
        "id": "clear-again",
        "label": "Run drush cr three more times",
        "outcome": "WRONG",
        "consequence": "Cache rebuild cannot match a misspelled filename."
      }
    ],
    "initialState": {
      "toolsUsed": [],
      "fixId": ""
    },
    "referenceSolution": {
      "toolsUsed": [
        "twig-debug"
      ],
      "fixId": "rename-hyphen"
    },
    "wrongSetups": [
      {
        "name": "Hack core",
        "state": {
          "toolsUsed": [],
          "fixId": "edit-core"
        },
        "expectOutcome": "REGRESSION"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Renamed template with hyphens matches immediately after drush cr"
      },
      {
        "id": "REGRESSION",
        "label": "Hacking core causes collateral damage and upgrade breakage"
      },
      {
        "id": "WRONG",
        "label": "Template remains ignored"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "hyphen",
        "label": "Drupal Twig template filenames always convert underscores (_) to hyphens (-)",
        "correctFor": [
          "WRONG",
          "REGRESSION"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Twig debug → rename underscore to hyphen (node--event-card--teaser.html.twig) → drush cr",
      "rule": "In Drupal Twig filenames, underscores in machine names become hyphens, and segments are separated by double hyphens (--). Never edit files under core/.",
      "source": "Drupal.org — Debugging Twig templates",
      "simplification": "In Drupal 10.1+/11, Twig debug can be toggled directly at Configuration → Development → Development settings.",
      "examQuestion": {
        "prompt": "Where in the Drupal 11 admin UI can developers toggle Twig debug mode and disable render caching during local development?",
        "choices": [
          "Configuration → Development → Development settings",
          "Appearance → Settings → Performance",
          "Structure → Content types → Twig",
          "Reports → Status report"
        ],
        "answer": 0,
        "explanation": "Drupal 10.1+ / 11 added the Development settings UI page to toggle Twig debug and cache bins without hand-editing services.yml."
      }
    }
  },
  {
    "id": "oncall-5",
    "game": "on-call",
    "number": 5,
    "title": "Sev-1: Production Site Name Reverted After Deploy",
    "domain": "site-building",
    "difficulty": "Expert",
    "objective": "Investigate why an editorial site-slogan edit in Prod disappeared after deploy, and fix the workflow properly.",
    "brief": "Pager alert: Marketing changed the site slogan in Prod UI yesterday. After today's deploy, the old slogan came back.",
    "hints": [],
    "tools": [
      {
        "id": "config-inspect",
        "label": "git log -n 2 config/sync/system.site.yml",
        "output": "system.site.yml in Git still has the old slogan; today's deploy ran drush config:import which overwrote active DB config.",
        "tone": "ok"
      },
      {
        "id": "watchdog",
        "label": "drush ws",
        "output": "Config synchronized: updated system.site.",
        "tone": "ok"
      }
    ],
    "fixes": [
      {
        "id": "git-sync",
        "label": "Update system.site.yml via Dev → drush cex → Git commit → deploy (or Config Ignore for editorial config)",
        "outcome": "PASS",
        "consequence": "New slogan persists across all future deploys with zero config drift."
      },
      {
        "id": "remove-cim",
        "label": "Delete drush config:import from the deploy script permanently",
        "outcome": "REGRESSION",
        "consequence": "SEV-1: Future feature releases fail to deploy new fields, Views, and permissions."
      },
      {
        "id": "edit-prod-again",
        "label": "Re-type the slogan in Prod UI without committing to Git",
        "outcome": "MASKED",
        "consequence": "Fixed for today, then overwritten AGAIN on tomorrow's deploy!"
      }
    ],
    "initialState": {
      "toolsUsed": [],
      "fixId": ""
    },
    "referenceSolution": {
      "toolsUsed": [
        "config-inspect"
      ],
      "fixId": "git-sync"
    },
    "wrongSetups": [
      {
        "name": "Re-type in Prod UI",
        "state": {
          "toolsUsed": [],
          "fixId": "edit-prod-again"
        },
        "expectOutcome": "MASKED"
      }
    ],
    "predictions": [
      {
        "id": "PASS",
        "label": "Change is tracked in Git (or Config Ignore) and survives future deploys"
      },
      {
        "id": "MASKED",
        "label": "Change is wiped again on the next drush config:import"
      },
      {
        "id": "REGRESSION",
        "label": "Removing config:import breaks all future deployments"
      }
    ],
    "failureDiagnoses": [
      {
        "id": "drift",
        "label": "drush config:import makes Git config/sync the source of truth; unexported Prod config edits get overwritten",
        "correctFor": [
          "MASKED",
          "REGRESSION"
        ]
      }
    ],
    "debrief": {
      "referenceSummary": "Track config changes in Git via drush cex (never make untracked config edits directly in Prod)",
      "rule": "In Drupal's Configuration Management, drush config:import synchronizes active DB config to match config/sync. Untracked UI edits to config entities in Production will be overwritten on the next deploy.",
      "source": "Drupal.org — Managing your site's configuration",
      "simplification": "If specific config items must be edited in Prod, teams use contrib config_ignore or move the value into a Content entity (like a custom block).",
      "examQuestion": {
        "prompt": "An admin changes a View's title directly in Production UI. What happens on the next deployment that runs drush config:import?",
        "choices": [
          "The View's title reverts to the version stored in Git's config/sync YAML",
          "Drupal merges the Production title into Git automatically",
          "drush config:import skips Views by default",
          "Drupal converts the View into a State entry"
        ],
        "answer": 0,
        "explanation": "Views are configuration entities; drush config:import overwrites active config with what is in the sync directory."
      }
    }
  }
];
  if (typeof module !== "undefined" && module.exports) {
    module.exports = LEVELS_CORE_B;
  }
  root.LAB_LEVELS_CORE_B = LEVELS_CORE_B;
})(typeof window !== "undefined" ? window : globalThis);

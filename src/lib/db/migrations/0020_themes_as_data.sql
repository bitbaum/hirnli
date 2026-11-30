-- Themes become each organisation's own data.
--
-- `ThemeId` was a code enum holding one organisation's seven fields of work,
-- and every foundation, badge, score, Gesuch and triage prompt on the platform
-- was described in it. Each organisation's vocabulary now lives in
-- org_content['themes'] (shape: src/lib/schemas/theme.ts), and what a triage
-- model is told about it in org_content['triage-brief']
-- (src/lib/schemas/triage-brief.ts). The code holds neither for anyone.
--
-- This writes both for revamp-it, so its pages, its Gesuche and its pipeline
-- read exactly what the code used to say for it: the same labels, icons and
-- colours, the same story section and competency per theme, the same core
-- themes, the same classifier keywords and the same prompt text. They are
-- identical to org-context/revamp-it/themes.json and triage-brief.json; a test
-- holds the files and this migration together.
--
-- org_content['themes'] existed already (seeded as a record keyed by id and
-- never read), so it is replaced. Nothing reads either key before this release.
--
-- Written only if the organisation exists, so a fresh database gets no rows
-- for a tenant it does not have. Idempotent.

INSERT INTO "org_content" ("org_id", "key", "locale", "value", "updated_at")
SELECT 'revamp-it', 'themes', 'de', $themes${
  "basis": "Ported 2026-11-30 unchanged from the code that described this organisation before themes became data: THEMES (labels, icons, colours), THEME_ID_TO_STORY_KEY and THEME_COMPETENCY (story sections), THEME_HIERARCHY (core), THEME_RULES and the compound rules in scripts/lib/theme-classifier.ts (keywords). Ordered so the story priority is the old THEME_PRIORITY: klima, sozial, kreislaufwirtschaft, bildung, digital.",
  "themes": [
    {
      "id": "klima",
      "label": "Klima & Umwelt",
      "description": "Klimaschutz, CO2-Reduktion, Nachhaltigkeit",
      "icon": "🌍",
      "color": "#10b981",
      "competency": "environmental",
      "keywords": [
        "klima",
        "klimaschutz",
        "klimawandel",
        "co2",
        "kohlendioxid",
        "treibhausgas",
        "emission",
        "erneuerbar",
        "erneuerbare energie",
        "dekarbonisier",
        "energiewende"
      ]
    },
    {
      "id": "soziale-integration",
      "label": "Soziale Integration",
      "description": "Benachteiligte, Chancengleichheit, Second Chance",
      "icon": "🤝",
      "color": "#8b5cf6",
      "story": "sozial",
      "competency": "social",
      "keywords": [
        "soziale integration",
        "sozial benachteiligt",
        "migrant",
        "migration",
        "flüchtling",
        "asyl",
        "marginalisiert",
        "randgruppen",
        "existenzsicher",
        "sozialhilfeempfänger",
        "arbeitsintegration",
        "berufliche integration",
        "soziale teilhabe",
        "chancengleichheit",
        "inklusion",
        "teilhabe",
        "benachteiligt",
        "armut",
        "existenzsicherung"
      ]
    },
    {
      "id": "arbeitsintegration",
      "label": "Arbeitsintegration",
      "description": "Arbeitsmarkt-Integration, Beschäftigung",
      "icon": "💼",
      "color": "#14b8a6",
      "core": true,
      "story": "sozial",
      "competency": "social",
      "keywords": [
        "arbeitsintegration",
        "berufliche integration",
        "arbeitsmarkt",
        "wiedereingliederung",
        "beschäftigungsprogramm",
        "arbeitstraining",
        "langzeitarbeitslos",
        "sozialfirma",
        "sozialer betrieb",
        "berufseinstieg",
        "lehrstelle",
        "berufsbildung",
        "berufsausbildung",
        "umschulung",
        "weiterbildung",
        "qualifizierung",
        "sozialer arbeitsmarkt",
        "beschäftigungsmassnahme",
        "sozialunternehmen",
        "werkstätte"
      ],
      "compounds": [
        [
          [
            "beruf",
            "arbeit",
            "erwerbstätig",
            "beschäftig"
          ],
          [
            "arbeitsintegration",
            "berufliche integration",
            "eingliederung",
            "wiedereingliederung"
          ]
        ],
        [
          [
            "beschäftigung"
          ],
          [
            "integration",
            "eingliederung",
            "massnahme"
          ]
        ]
      ]
    },
    {
      "id": "kreislaufwirtschaft",
      "label": "Kreislaufwirtschaft",
      "description": "Wiederverwendung, Reparatur, E-Waste",
      "icon": "♻️",
      "color": "#059669",
      "core": true,
      "competency": "technical",
      "keywords": [
        "kreislaufwirtschaft",
        "recycling",
        "wiederverwend",
        "reparatur",
        "refurbish",
        "ressourcenschon",
        "zirkulär",
        "elektroschrott",
        "e-waste",
        "secondhand",
        "second-hand",
        "wiederaufbereitung",
        "abfallvermeidung",
        "zero waste",
        "materialkreislauf"
      ],
      "compounds": [
        [
          [
            "nachhaltigkeit"
          ],
          [
            "konsum",
            "ressource",
            "produkt",
            "kreislauf"
          ]
        ]
      ]
    },
    {
      "id": "digitale-bildung",
      "label": "Digitale Bildung",
      "description": "IT-Workshops, Tech Skills, Medienkompetenz",
      "icon": "💻",
      "color": "#3b82f6",
      "core": true,
      "story": "bildung",
      "keywords": [
        "informatik",
        "programmier",
        "software",
        "medienkompetenz",
        "it-kompetenz",
        "digital literacy",
        "digitale kompetenz",
        "digitale bildung",
        "ict",
        "informationstechnologie",
        "mint",
        "stem",
        "digitale teilhabe",
        "it-bildung",
        "it-ausbildung"
      ],
      "compounds": [
        [
          [
            "bildung",
            "ausbildung",
            "weiterbildung",
            "berufsbildung",
            "schulung"
          ],
          [
            "informatik",
            "computer",
            "it-",
            "software",
            "programmier",
            "coding"
          ]
        ]
      ]
    },
    {
      "id": "digitale-souveraenitaet",
      "label": "Digitale Souveränität",
      "description": "Open Source, Linux, Unabhängigkeit",
      "icon": "🔓",
      "color": "#6366f1",
      "core": true,
      "story": "digital",
      "keywords": [
        "open source",
        "quelloffen",
        "linux",
        "datensouveränität",
        "digitale selbstbestimmung",
        "freie software",
        "open data",
        "datensicher",
        "souverän"
      ]
    },
    {
      "id": "zuerich",
      "label": "Region Zürich",
      "description": "Stadt oder Kanton Zürich Fokus",
      "icon": "📍",
      "color": "#ef4444",
      "kind": "region",
      "story": "klima",
      "competency": "environmental",
      "keywords": [
        "zürich",
        "zürch",
        "winterthur"
      ]
    }
  ]
}$themes$::jsonb, now()
WHERE EXISTS (SELECT 1 FROM "org_profiles" WHERE "org_id" = 'revamp-it')
ON CONFLICT ("org_id", "key", "locale") DO UPDATE
  SET "value" = EXCLUDED."value",
      "version" = "org_content"."version" + 1,
      "updated_at" = now();

INSERT INTO "org_content" ("org_id", "key", "locale", "value", "updated_at")
SELECT 'revamp-it', 'triage-brief', 'de', $brief${
  "basis": "Ported 2026-11-30 unchanged from the triage prompt in scripts/pipeline-graduate.ts, where it was written into the code.",
  "about": [
    "**Kerngeschäft**: IT-Geräte refurbishing (Hardware aufbereiten, nicht Forschung)",
    "**Soziale Mission**: Arbeitsintegration (8-10 Praktikumsplätze für Sozialhilfe/RAV/IV-Bezüger)",
    "**Bildung**: Linux-Kurse, Reparatur-Workshops (IT-fokussiert, keine allgemeine Bildung)",
    "**Standort**: Zürich (gemeinnütziger Verein seit 2009)",
    "**Kreislaufwirtschaft**: E-Waste, Ressourcenschonung, Secondhand-IT"
  ],
  "notAFit": [
    "**MEDIZIN/GESUNDHEIT**: Krebsforschung, Herz-Kreislauf, Kliniken, Spitäler, Pflege → **KEINE PASSUNG**",
    "**SPORT**: Fussball, Leichtathletik, Sportförderung → **KEINE PASSUNG**",
    "**KULTUR/KUNST**: Musik, Theater, Film, Denkmalpflege, Literatur → **KEINE PASSUNG**",
    "**LANDWIRTSCHAFT**: Bauernhöfe, ökologischer Anbau → **KEINE PASSUNG**",
    "**ALLGEMEINE BILDUNG**: Schulen, Universitäten, Stipendien (ohne IT/Digital-Fokus) → **KEINE PASSUNG**",
    "**INTERNATIONALE ENTWICKLUNG**: Afrika, Asien, Südamerika (ohne CH-Fokus) → **KEINE PASSUNG**"
  ],
  "validation": {
    "arbeitsintegration": "NUR wenn \"berufliche Integration\", \"Arbeitsmarkt\", \"Beschäftigungsmassnahmen\" WÖRTLICH vorkommen",
    "digitale-bildung": "NUR wenn \"IT\", \"Informatik\", \"digitale Kompetenz\", \"Medienkompetenz\" WÖRTLICH vorkommen",
    "kreislaufwirtschaft": "NUR wenn \"Recycling\", \"Ressourcen\", \"Kreislauf\", \"Wiederverwendung\" WÖRTLICH vorkommen",
    "soziale-integration": "NUR wenn \"Benachteiligte\", \"Migration\", \"Randgruppen\", \"soziale Teilhabe\" WÖRTLICH vorkommen"
  }
}$brief$::jsonb, now()
WHERE EXISTS (SELECT 1 FROM "org_profiles" WHERE "org_id" = 'revamp-it')
ON CONFLICT ("org_id", "key", "locale") DO UPDATE
  SET "value" = EXCLUDED."value",
      "version" = "org_content"."version" + 1,
      "updated_at" = now();

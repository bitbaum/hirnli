# BiasLens

Last verified: 2026-11-29

What Hirnli knows about BiasLens as a seeker, where each fact was read, and
what is missing. Everything below was read on 2026-11-29 from the sources
named; nothing is inferred.

## What it is

An open-source tool that shows how a news article argues: who speaks, what
each claim rests on, which figures carry the argument, and what is missing.

| Fact | Value | Read from |
| --- | --- | --- |
| Name | BiasLens | `bitbaum/biaslens` `README.md` at `c3497b7` |
| Source code | <https://github.com/bitbaum/biaslens>, MIT licence | same, section "Openness"; `LICENSE` |
| Live at | <https://biaslens.orangecat.ch> | owner's brief, 2026-11-29; not opened from here |
| First commit | 2026-07-08 | fleet `registers/origin.json` |
| Method | Public, versioned ("Open Epistemic Method v0.1"), with a public challenge template | README, "Source of truth" and "Openness" |
| Usage numbers | Public daily counts per kind of action at `/numbers`; no person, address or article stored | README, table "What exists" |
| Languages of a report | English, German, Swiss German, French | README, `/analyze` row |
| Political labels | Never applied in its own voice | README, first section |

What a report is, in the README's words: an inventory of who speaks, what is
claimed and by whom, and which figures carry the argument; then an assessment
against a published technique catalogue. Every passage the model cites is
searched for in the text and discarded if it is not there.

## What must not be claimed

Stated by BiasLens about itself, and binding on any document Hirnli generates:

- It is **not a fact-check**. "Bias is not the same as factual inaccuracy. A
  model's summary is not a verified fact." (README)
- **Not yet delivered** (README): independent multi-source verification,
  calibrated confidence, persistent public reports and moderated discussion,
  audio/video debates, cross-outlet comparisons.
- **Teaching.** The tool can be used in a lesson as it is. An interface for
  teachers and newsrooms is an open roadmap item, not built (`ROADMAP.md`,
  unchecked; its "ready for users" plan of November 2026 in the BiasLens repository describes class codes as
  what would have to change). No school or teacher is recorded as using it.
- **The commercial side** (AI spokespeople for people who claim a profile) is
  not what a foundation funds and is left out of the foundation side entirely.

## What is missing, and why it matters

| Field | State | Why |
| --- | --- | --- |
| Legal entity | **None.** | Fleet `registers/org.json`: `legalStatus: unregistered`. BiasLens is a project of one person, not a Verein, Stiftung or company. |
| Tax exemption | None | Follows from the above. |
| Location (seat) | Not stated | No source read states one. |
| Contact email | Not stated | Not guessed. The owner enters it. |
| Team | Not stated | No source read lists one. |
| Budget, amount sought | Not stated | Not decided by the owner. |
| Impact figures | Not copied here | `/numbers` is the producer; a document reads it on the day it is written. |

**The missing legal entity is the finding that matters most.** Swiss
grant-making foundations as a rule fund legal entities with a charitable
purpose, and many require tax exemption. Until BiasLens has a carrier (its own
Verein, or an existing tax-exempt organisation that carries the project), the
candidates below are a reading list, not a pipeline. That decision is the
owner's and comes before any application.

## Entering it in Hirnli

A seeker is created at `/start` (`provisionOrganization`,
`src/lib/tenant/provision.ts`), which needs five values. Three are known:

| Field | Value |
| --- | --- |
| Name | BiasLens |
| Founded | 2026 |
| Legal form | tick "Wir haben noch keinen Rechtsträger"; that is the true answer today |
| Location | to be entered by the owner |
| Email | to be entered by the owner |

Not done from this checkout: creating the row needs the production database
and an account, and two of the five values are the owner's to give.

The Gesuch generator cannot yet write for BiasLens. A seeker's story is stored
in theme slots that are the first seeker's fields of work
(`src/lib/content/starter-content.ts`), and none of them is media literacy or
journalism. See `docs/FUNDERS.md`, "What is still foundation-shaped".

## Foundation screen

`themes.json` holds BiasLens's own themes and keywords: two core themes (media literacy;
journalism and media quality) and three adjacent ones (democracy and civic
education; digital education and critical thinking; open software and data).
They were written from the description above and have not been reviewed by the
owner.

```bash
pnpm run zefix:download
pnpm run screen:org -- --org biaslens
```

Run on 2026-11-29 against the commercial register as published on LINDAS that
day (16,781 foundations, 16,769 with a registered purpose):

| | Foundations |
| --- | --- |
| Carry one of BiasLens's keywords and read as a funder | 68 |
| of these, on a core theme | 38 |
| of these, on an adjacent theme only | 30 |
| Carry a keyword but read as running something themselves | 47 |

What this number is: foundations whose **registered purpose** contains one of
the keywords and more words about giving than about operating. It is a keyword
screen of register text. It is not the model triage
(`scripts/pipeline-graduate.ts` phase 2), which was not run: its prompt
describes another organisation, and it needs the production database and a
model key. No foundation has been researched, scored or contacted, and nothing
was written to a database. The list contains false positives a reader will
spot at once (a journalists' welfare fund, a prize, a foundation in
liquidation); it is where reading starts.

The candidate file is `research/org-screen/biaslens-<date>.json` (not
committed; it is reproducible from the two commands above).

## Investor side

`raise-profile.json` is what BiasLens would tell an investor: what is built
(each line with a link), what is not, and four values the owner has not decided
(stage, amount, seat, legal entity), each empty with its reason. Until they are
filled, the fit of every investor is mostly "offen" (unknown), which is the
true answer.

```bash
pnpm run org-content:put -- --org biaslens --key raise-profile   # dry run
pnpm run investors:import -- data/investors/seed-2026-11-29.json   # dry run
```

Both write only with `--write`, and need the organisation to exist first.

## Leads outside the keyword screen

Grant-makers named by the owner's coordinating session, each to be verified on
its own site before it is used: see `media-funders.md`.

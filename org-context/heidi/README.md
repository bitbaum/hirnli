# Heidi

Last verified: 2026-11-30

What Hirnli knows about Heidi as a seeker, where each fact was read, and what
is missing. Everything below was read on 2026-11-30 from the sources named;
nothing is inferred. Heidi is the first of our own products entered as an
organisation, and the first that would use Hirnli the way a customer does.

## What it is

Heidi helps an adult who already has German understand the Zurich German
actually spoken around them.

| Fact | Value | Read from |
| --- | --- | --- |
| Name | Heidi | `bitbaum/heidi` `README.md` at `19f3218` |
| Source code | <https://github.com/bitbaum/heidi>, MIT licence | same; `LICENSE` |
| Live at | <https://heidi.orangecat.ch> (beta) | `README.md`; fleet map, `live` |
| First commit | 2026-09-10 | fleet `registers/origin.json` |
| For whom | Adults who already have German, as individuals; and organisations whose people live and work here (care homes, hospitals recruiting from Germany, relocation firms, employers) | `HEIDI.md` §1 and §9; `ROADMAP.md` |
| How | Situations from daily life (care situations among them), a chat that explains dialect messages, practice with spaced repetition | `HEIDI.md` §5 and §9; `CHANGELOG.md` |
| Interface languages | Seven | `HEIDI.md` §5 |
| The check | Every form is checked against a rule set for Zurich German, shown on `/method`; Zurich speakers check the lines one by one (in progress) | `HEIDI.md` §6; `ROADMAP.md`, "In progress" |
| What is measured | How much of an unfamiliar Zurich speaker a learner understands, not time spent | `HEIDI.md` §1 |
| Money today | Passes (paid access for a number of days) are built; payment goes to Heidi's OrangeCat account | `docs/payments.md` |
| Mission | "Help an adult who already has German understand the Zurich German actually spoken around them, deal with the messages and speech they meet in real life, and turn those encounters into learning." | Heidi's public profile on Loki, read through `loki.orangecat.ch/api/fleet/map` |

## What must not be claimed

Heidi keeps its own list (`HEIDI.md` §8, "Overclaim register"). It binds any
document Hirnli generates for Heidi:

- Not "learn to speak like a local": listening practice transfers weakly to
  speaking.
- No pronunciation score and no claim that Heidi corrects an accent.
- Not "Heidi speaks Zurich German": a synthetic voice is Swiss Standard German,
  and Heidi says so each time.
- Not that its sound-correspondence cues are proven to help: that is Heidi's own
  hypothesis, stated as one.
- No language certificate and no "level B1". A certificate per situation is a
  roadmap item, not built.
- No numbers. Users, learning results and revenue were not read from any
  source here, so none is stated.

## What is missing, and why it matters

| Field | State | Why |
| --- | --- | --- |
| Legal entity | **None.** | Fleet `registers/org.json`: `legalStatus: unregistered`. Heidi is a product of one person, not a Verein, Stiftung or company. |
| Tax exemption | None | Follows from the above. |
| Location (seat) | Not stated | No source read states one. |
| Contact email | Not stated | Not guessed. The owner enters it. |
| Team | Not stated | No source read lists one. |
| Budget, amount sought | Not stated | Not decided by the owner. |
| What the money is for | Not stated | The roadmap names candidates (native-speaker checking, the listening lab, French); which one a funder is asked to pay for is the owner's decision. |
| Price of a pass, revenue | Not read | `docs/payments.md` says a pass needs a price set on the server; whether one is set was not read. |

**The missing legal entity decides which funders can be asked at all.** Swiss
grant-making foundations as a rule fund legal entities with a charitable
purpose, and many require tax exemption. An investor needs a company to take a
share in. Until Heidi has a carrier, both lists below are reading lists, not
pipelines. That decision is the owner's and comes before any application.

## Entering it in Hirnli

The owner signs in once on the platform and creates the organisation at
`/organisation-erstellen` (`provisionOrganization`,
`src/lib/tenant/provision.ts`). It needs five values:

| Field | Value |
| --- | --- |
| Name | Heidi |
| Founded | 2026 |
| Legal form | to be entered by the owner; today the true answer is "kein Rechtsträger" |
| Location | to be entered by the owner |
| Email | to be entered by the owner |

Then the three blocks in this folder are stored for it:

```bash
pnpm run org-content:put -- --org heidi --key themes --write
pnpm run org-content:put -- --org heidi --key triage-brief --write
pnpm run org-content:put -- --org heidi --key raise-profile --write
```

Not done from this checkout: creating the row needs the production database
and an account, and three of the five values are the owner's to give.

## Foundation screen

`themes.json` holds Heidi's own themes: three core (language learning for
adults; dialect and language culture; integration of people who moved here) and
three adjacent (adult education; care staff; digital learning). They were
written from the description above and have not been reviewed by the owner.

```bash
pnpm run zefix:download
pnpm run screen:org -- --org heidi
```

Run on 2026-11-30 against the commercial register as published on LINDAS on
2026-11-29 (16,781 foundations, 16,769 with a registered purpose):

| | Foundations |
| --- | --- |
| Carry one of Heidi's keywords and read as a funder | 70 |
| of these, on a core theme | 36 |
| of these, on an adjacent theme only | 34 |
| Carry a keyword but read as running something themselves | 68 |

What this number is: foundations whose **registered purpose** contains one of
the keywords and more words about giving than about operating. It is a keyword
match, read by nobody yet. A sample of eight on the integration theme held two
that are about language and people who moved here and several that are not (a
youth football foundation, a foundation for people with hearing loss), so the
list is where reading starts, not a shortlist. Two foundations name dialect
itself, one of them for Zurich German.

The keywords were narrowed twice on the day, and the reasons are kept in
`themes.json` (`basis`): "Zürich" alone matched 543 foundations, "Weiterbildung"
alone several hundred, and single words such as "Verständigung" matched music
and town planning.

The model triage that reads each purpose against `triage-brief.json` has not
been run for Heidi: it needs a model key this checkout does not have.

## Investors

`raise-profile.json` is what the investor pages read: what Heidi is, what is
built (each line with its source) and what is not. Stage, amount and region are
left empty with their reasons. Against the nine investors in the register
(`data/investors/seed-2026-11-29.json`) a fit can therefore only say "unknown"
on those three, which is the honest answer until the owner sets them.

## What Heidi shows about Hirnli

Using Hirnli as Heidi would, these are the places it does not yet fit a seeker
like this one:

1. **A seeker without a legal entity.** The form asks for a legal form as if
   there always were one, and nothing downstream says "this funder needs a
   legal entity and you have none". It is the first thing such a seeker needs
   to be told.
2. **What the money is for.** A raise profile describes the organisation. A
   funder pays for something specific (a year of native-speaker checking, the
   listening lab), with an amount. Hirnli has no place for that yet.
3. **Funders that are neither foundations nor investors.** For a language and
   integration product, public programmes (canton, city, federal integration
   funding) and employers who pay for their staff are likely sources. The
   register holds foundations and nine investors.
4. **The Gesuch generator** writes from stories stored in the first seeker's
   fields of work; none of them is language learning. See `docs/FUNDERS.md`,
   "What is still foundation-shaped".

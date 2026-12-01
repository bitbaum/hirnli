# Funders: from foundations to investors, lenders and donors

Last verified: 2026-11-30

Hirnli today does one thing end to end: it turns the Swiss foundation register
into a pipeline for one organisation and generates a tailored application
(Gesuch) for each foundation worth approaching. The owner's direction
(2026-11-29) is that the same machine should serve "any form of financing":
foundations, investors, lenders, donors. This document says how "funder"
generalises, what is built first, and what stays out.

It extends [`PARTIES.md`](PARTIES.md), which defines seeker and funder and the
three layers on a foundation. Nothing here changes the foundation model.

## The machine, stated once

Every kind of funder goes through the same five steps. Only the data differs.

| Step | What it is | Foundation (built) |
| --- | --- | --- |
| Register | Who exists. Shared by every seeker, owned by none. | `fundraising_foundations` |
| Assessment | What one seeker makes of one funder. Private to that seeker. | `fundraising_foundation_assessments` |
| Fit | A score with its reasons, computed from the seeker's own profile. | `src/lib/domain/fit-scoring.ts` |
| Page | One page per funder: its facts, each with a source, and the fit. | `/o/<slug>/fundraising/stiftungen/<foundation>` |
| Document | One generated document per funder, composed from the seeker's content. | Gesuch (`src/lib/domain/gesuch-composer.ts`) |

A sixth thing is deliberately **not** a step: sending. Hirnli prepares; a
person sends. See "What stays out".

## The five kinds

| | Foundation | Public programme | Investor | Lender | Donor |
| --- | --- | --- | --- | --- | --- |
| Gives | A grant, not repaid | A grant or voucher, sometimes with a share or guarantee | Money for a share of the company | Money repaid with interest | A gift, not repaid |
| Who | Grant-making foundations | Federal offices, cantons, cities, the EU | Venture funds, angel networks, private equity, corporate venture arms | Banks, guarantee cooperatives, crowdlending platforms | Companies and private persons |
| Seeker must be | Usually a tax-exempt legal entity | What the programme's page says; every programme read on 2026-12-01 asks for an organisation | A company that can issue shares | A legal entity or person that can sign a loan | Anyone who can receive money; tax-deductible only for tax-exempt entities |
| Register source | Zefix (LINDAS), ESA, ZHAW register text: complete and official | **No register.** Hand-curated rows from the operator's own pages; each fact with page, date and verbatim sentence | **No official register.** Hand-curated rows; each field carries the URL it was read from and the date | **No official register.** Hand-curated rows from the lender's own published terms | **No register, on purpose.** See below |
| Fit means | Thematic overlap with the foundation's purpose, geography, whether it funds at all | The organisation's themes in what the programme says it funds; closed when the page asks for an organisation and there is none | Stage, sector, geography and check size against the seeker's raise profile | Whether the seeker meets the published lending criteria (legal form, age, revenue, security) | Not scored |
| Generated document | Gesuch (application) | None yet; the programme's own forms | One-page memo | Loan request summary | Thank-you and report, not a pitch |
| Status | Built | First version, 2026-12-01 | First version: this change set | Not built | Not built |

### Foundations (unchanged)

The model in `PARTIES.md` stands: register, per-seeker assessment, the
foundation's own profile. The register has an official, complete source, which
is why it can hold ~16,000 rows nobody typed.

### Investors (first version)

There is no public register of investors, so the register cannot be imported
in bulk. It is **hand-curated**: a person (or an agent with a person reviewing)
opens the fund's own site or a named news report and records what it says.

- **Entity.** `fundraising_investors`, beside `fundraising_foundations`. One
  row per investor, shared by every seeker. Kind, stages, sectors, check size,
  geography and recent deals live in a validated JSON document
  (`src/lib/schemas/investor.ts`).
- **Every field is sourced.** Each fact is stored as a value together with the
  URL it was read from and the date it was read. A field nobody could source is
  absent, and the page says "nicht belegt" (not sourced) instead of showing a
  guess. The schema refuses a fact without a source; this is the data-integrity
  rule from `AGENTS.md` ("Data Integrity Rules") made structural, because the
  2026-04-07 incident (guessed URLs, 54% wrong) happened in exactly the kind of
  data an investor register is made of.
- **No contact data.** The register holds no personal names, emails or phone
  numbers. It may hold the URL of a fund's public "pitch us" page when the fund
  publishes one. Who to talk to is the seeker's own knowledge, not register
  data.
- **Import.** `scripts/investor-import.ts` reads a curated JSON file, validates
  every row, and upserts. It is a dry run unless `--write` is given. There is
  no scraper and no enrichment script, and there must not be one.
- **Raise profile.** What the seeker is raising: stage, sectors, where it is
  based, how much, and what is built. Stored per seeker in
  `org_content['raise-profile']`. A value the seeker has not decided (the
  amount, for example) is absent with a stated reason, and the fit says so.
- **Fit.** `src/lib/domain/investor-fit.ts`, a pure function. Four dimensions:
  stage, sector, geography, check size. Each returns match, no match, or
  "unknown" when either side has no sourced value. Unknown is never counted as
  a match. The score is shown with its reasons, never alone.
- **Page.** `/o/<slug>/fundraising/investoren` (list, sorted by fit for the viewing
  organisation) and `…/investoren/<investor>` (facts with sources, fit
  with reasons). Both sit behind the internal gate like the rest of
  the workspace (`/o/<slug>/fundraising`), for members of the organisation.
- **Document.** A one-page memo per investor
  (`src/lib/domain/investor-memo.ts`), composed the way a Gesuch is: from the
  seeker's own profile and raise profile, and from the investor's sourced
  facts. It states only what the seeker has recorded as true and built. It is
  rendered on the investor's page for the seeker to read, print, rework and
  send personally. There is no PDF route yet; the page prints.
- **First rows.** `data/investors/seed-2026-11-29.json`: nine investors, read
  on their own sites and in named news reports on 2026-11-29. They are in the
  repository, not in the production database: the import is run by a person.

What an investor row is **not**: a recommendation, a claim that the fund is
raising or open, or evidence the fund knows the seeker exists.

### Public programmes (first version)

Money from a federal office, a canton, a city or the EU, under published rules.
There is no register to import, so the rows are read by hand from the
operator's pages (`data/programmes/seed-*.json`, shape in
`src/lib/schemas/programme.ts`, table `fundraising_programmes`, migration
`0023`). Every fact carries the page, the day and the sentence it rests on; a
fact the page does not state is named in `notSourced` with the reason, and a
programme looked for and not entered is listed in `dropped` with the reason.

- **First load:** migration `0024` inserts the rows of
  `data/programmes/seed-2026-12-01.json` with the deploy (a test keeps the two
  identical; existing rows are never overwritten).
- **Later readings:** `pnpm exec tsx scripts/programme-import.ts <file>` (dry
  run unless `--write`).
- **Re-check:** `pnpm exec tsx scripts/programme-verify.ts <file>` reads every
  cited page again and fails when a quoted sentence is no longer on it.
  Programme rules change with each period (the canton of Zurich's integration
  funding moves from KIP 3 to KIP 4 in 2028), so a row older than a few months
  is a lead until it is read again.
- **Page:** `/o/<slug>/fundraising/programme`. Open programmes first, then those
  whose own words hit more of the organisation's themes (the same keyword rule
  as the register screen, `src/lib/domain/theme-match.ts`).

### Lenders (designed, not built)

The same shape as investors: a hand-curated register from the lender's own
published terms (product, amount range, required legal form, minimum age or
revenue, security, region), each field sourced. Fit is rule-shaped rather than
thematic: the seeker either meets a published criterion or does not, and an
unpublished criterion is unknown. The document is a loan request summary built
from the seeker's financial data, which Hirnli already holds for a seeker that
has entered it (`src/lib/data/financial.ts`).

Not built now because the owner's first use is BiasLens, which has no legal
entity and no revenue, so no lender's criteria can be met yet (fleet
`registers/org.json`, `legalStatus: unregistered`, read 2026-11-29). Build it
when a seeker on the platform can actually borrow.

### Donors (deliberately no register)

Companies that give are few and mostly give through their own foundations,
which the foundation register already covers. Private persons who give are
**people**, and a register of private persons' wealth and giving, assembled
without their knowledge, is exactly the kind of personal-data processing that
needs a legal basis this product does not have. So:

- Hirnli keeps no register of private donors and imports none.
- A seeker's own supporters are that seeker's data, entered by the seeker,
  private to the seeker, and are a customer-relationship feature (thanking,
  reporting), not a prospecting one. That is not built and is not part of this
  step.

## Rules that apply to every kind

1. **Register, assessment and own word stay separate.** A fact about a funder
   is register data and shared. A seeker's opinion of a funder is that seeker's
   and private. What a funder says about itself is the funder's. This is the
   rule from `PARTIES.md`, unchanged.
2. **Researched is not stated.** Register data is the platform's reading of
   public sources until the funder confirms it. Pages say which they show.
3. **Nothing made up.** A missing value stays empty with its reason. For
   hand-curated registers the source and read date are part of the value.
4. **No automated enrichment of contact data.** No script guesses a website,
   scrapes an address or derives an email.
5. **Sourced facts age.** A read date older than the fleet's staleness limit
   (14 days, fleet `AGENTS.md`) is shown as such; a deal or a fund's focus read
   months ago is a lead, not a fact.
6. **Hirnli prepares, a person sends.** No kind of funder is contacted by the
   platform on its own. The existing Gesuch send flow is a person pressing
   send on a document they reviewed; the investor side has no send flow at all.

## What stays out, and why

**No marketplace.** Hirnli does not list investment opportunities to the
public, does not let investors browse seekers, does not match the two sides,
and does not publish a page that invites investment. Offering investments to
the public is regulated, and whether and how to do it is a separate decision
to be taken with a lawyer (owner's review, 2026-11-29). Until that decision
exists:

- Investor pages and memos are internal (in the workspace, for members of the organisation).
  There is no public share link for a memo. The Gesuch share page
  (`/gesuch/share/[token]`) is not reused for investors.
- Investors cannot have accounts. `organizations.kind = 'funder'` and
  `claimFoundation()` remain foundation-only.
- Nothing in the code sends, submits or schedules anything to an investor.
- The memo is a document about one's own organisation for one named reader,
  written and sent by the seeker. It makes no offer and names no terms the
  seeker has not entered.

"Taking the middleman out" is the long-term idea. This step takes out a
different cost: the hours of finding who funds what and writing the same
document again for each of them.

## What is still foundation-shaped

Found while onboarding BiasLens as the second real use. Listed so nobody
assumes the generalisation is finished.

Done 2026-11-30:

- **Themes are each organisation's data.** `org_content['themes']`, authored
  in `org-context/<org>/themes.json` (`src/lib/schemas/theme.ts`). Badges,
  filters, the CSV export, fit narratives, Gesuch composition, the keyword
  classifier and the screen all read the reading organisation's vocabulary.
  The first tenant's vocabulary was moved into its own row unchanged
  (migration 0020): its classifier gives the same themes on all 16,781
  foundations of the 29 Nov register, and a test holds its story mapping to
  what the code said.
- **The triage prompts are built from the organisation's own brief**
  (`org_content['triage-brief']`) and themes, not from text about one
  organisation.
- **Phase 1 of `pipeline-graduate.ts` runs again.** It read a column migration
  0015 had dropped; it now reads the organisation's own assessments, and a
  foundation it has not assessed counts as unresearched.

Still open:

- **The starter story is written in the first tenant's five sections**
  (`src/lib/content/starter-content.ts`). A new organisation's themes default
  to sections named after themselves, so until it writes those sections a
  Gesuch says which one is missing rather than composing.
- **Schwerpunkte** (the focus variants of a Gesuch) are the first tenant's,
  in code (`src/lib/config/schwerpunkte.ts`).
- **The geographic fit dimension is centred on Zürich**
  (`src/lib/config/fit-scoring.ts`: Zürich 3, neighbouring cantons 2). Every
  organisation is scored as if it were based there.
- **A seeker is assumed to be a legal entity.** `storedTenantProfileSchema`
  requires a legal form, a founding year, a location and an email. A project
  without a legal entity can be entered, but most foundations will not fund
  it, and the onboarding should say so before any research is spent.

## Hirnli as its own product (proposal for the owner)

Not decided. Written 2026-11-29 at the owner's request, to be accepted,
changed or struck. Nothing in this section is built or promised anywhere.

**What it is.** One place where an organisation sees every way it could be
financed, each with the same three things: who exists (a register with its
sources), how well each fits (with the reasons, and with "unknown" shown as
unknown), and a document for each one worth approaching. OrangeCat is for
everything; Hirnli is for this one question.

**Who it is for.** A small organisation with real work and no fundraiser:
a Verein, a project on the way to becoming one, a young company. Someone who
today loses weeks finding out who funds what and rewriting the same text.

**What the first paying user looks like.** Proposed, not observed: a Swiss
non-profit with a legal entity, an annual report and one person who writes
applications beside their real job. It pays for the foundation side, because
that side has a complete official register and a finished document. BiasLens
is not that user yet (no legal entity), which is why it is a good test of
everything that has to work before a document is written. No price is stated
here because none has been tested.

**What must be true before the investor and lender registers are opened to
other organisations.** Each line is a condition, not a plan:

1. The owner has used the investor side for a real raise and says the fit and
   the memo saved time. Until then it is a tool for one person.
2. Every row has been read by a second reader, and rows carry a re-read date
   younger than the staleness limit, or are shown as stale.
3. There is a named person who maintains the register. A hand-curated register
   nobody maintains turns into the guessed data this product exists to avoid.
4. Themes are per-seeker data, so two organisations on the foundation side do
   not share one organisation's fields of work.
5. The legal question is answered in writing by a lawyer: what Hirnli may do
   for a third party that is raising equity or debt, without advising on or
   offering investments. Until then, other organisations get the foundation
   side only.
6. Still no marketplace. Opening the registers to more seekers changes who
   reads them. It does not let funders browse seekers, and it sends nothing.

## Order of work

1. This document.
2. BiasLens as a seeker: `org-context/biaslens/`, and a keyword screen of the
   public register with its own rules.
3. Investor register, first version: entity, import, fit, page, memo.
4. Themes as per-seeker data, so a second seeker's foundation assessments can
   be stored and its Gesuche generated. Done 2026-11-30; what remains of the
   foundation side being one seeker's is listed above.
5. Lenders, when a seeker on the platform can borrow.
6. Any public or two-sided feature: only after the legal decision.

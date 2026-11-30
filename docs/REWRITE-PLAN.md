# Rewrite plan

Last verified: 2026-11-30

Hirnli was written for one organisation and has been turned, piece by piece,
into a platform. This is the plan for finishing that as a rewrite, not as more
patches: what Hirnli is for, what a measured audit of the code found, the
target shape, and the order of work. It is a proposal for the owner until the
first phase is accepted.

The audit numbers were measured on 2026-11-30 on the branch that holds the
themes work; they are a snapshot, and the commands that produced them are
ordinary `wc`, `grep` and `git grep` over `src` and `scripts`.

## What Hirnli is for

One place where an organisation sees every way it could be financed, and gets
from "who could fund this" to a document ready to send.

- **For our own projects first.** Every project in the fleet that needs money
  is an organisation on Hirnli.
- **For customers.** Other organisations raise for their projects with the
  same tools.
- **Any funder.** Foundations, investors, lenders, public programmes. Who
  gives the money does not change the machine: a register with sources, a fit
  with reasons, a page per funder, a generated document (the funder design
  document, in review as #213).
- **Focused.** OrangeCat is where anything can be funded and paid. Hirnli does
  not rebuild that: accounts, payments and a project's public page come from
  the shared packages and from OrangeCat. Hirnli owns finding funders and
  writing to them.
- **No marketplace** until the legal decision named in the funder design is
  taken.

## What the audit found

Ordered by how much each finding distorts everything built on top of it.

| # | Finding | Measured |
| --- | --- | --- |
| 1 | One organisation's content is still the largest body of code and the runtime source of most pages | 109 files import one organisation's content modules; 7 read `org_content`. 13 of 32 organisation pages (about 8,300 of 15,838 lines) are its content. One 2,185-line file is its bookkeeping, compiled into the bundle |
| 2 | Two authorisation systems, and the tools use the weaker one | `/fundraising/**` and every data API sit behind one shared password; none checks a session. The organisation comes from the Host header, so the password opens every organisation |
| 3 | The research pipeline is a second application | 33 scripts, 12,988 lines, no tests. Its own database client, its own readers, state in JSON files outside the repository. Five write paths into one table; eight research tools, three of them for contact data |
| 4 | Shared packages are hand-rebuilt | Search (fuse.js), filters and pagination (about 1,000 lines), model calls and the AI rewrite, the content editor, a 23-file UI kit, 156 own design properties. No rate limiting anywhere |
| 5 | The data layer has drifted | The migration journal lists 15 of 21 migrations; three do not apply to an empty database; a "temporary" owner column on the shared register; one table and several functions nothing calls |
| 6 | Two translation systems covering a sliver | 61 message keys; 200 of 291 component files contain German literals |
| 7 | Tests stop at the library | No test for any component, API route, script or migration against a database |

What is sound and stays: the register / assessment / own-word split
(`docs/PARTIES.md`), the sourced-facts rule, the composer bound to its
organisation's story and themes, the guard tests that fail when one
organisation's content leaks, and the packages already adopted (accounts,
charts, dictation, dates, mail, shell).

## Target shape

1. **The code holds no organisation.** Everything an organisation says about
   itself (story, numbers, budget, team, focus variants, documents, themes,
   scoring priorities, where it is based) is its data. The first tenant's
   content moves into its own rows or leaves. Its pages are not ported one by
   one: an organisation's public site becomes a small set of blocks rendered
   from its data, and pages that only ever made sense for one organisation go.
2. **One way in.** Every tool and every data API checks membership of the
   organisation it acts for. The shared password and the public mode are
   removed. A share link stays the only way an outsider sees a document.
3. **One funder model.** `funder` with a kind (foundation, investor, lender,
   public programme), one register shape with sourced fields, one assessment
   per organisation and funder, one pipeline, one document composer with a
   template per kind. Foundations and investors stop being parallel code.
4. **The pipeline is part of the application.** Ingest, screen, triage and
   research are jobs in `src`, on the same database client and the same
   readers as the pages, with their state in tables and their runs visible in
   the product. Scripts become thin commands that start a job.
5. **Packages own what packages own.**

   | Job | Package | Replaces |
   | --- | --- | --- |
   | Header, menu, footer | sitekit | done (#215) |
   | Accounts, account menu | accountkit | done |
   | Roadmap, changelog, journal | bip-kit | the roadmap written into the product page |
   | Search boxes | searchkit | fuse.js and three hand-built inputs |
   | Lists, filters, URL state | listkit | the filter hook, filter module, pagination |
   | Model calls, fallback, own key | ai-kit | the script-side client the app imports |
   | AI help in forms | ai-forms | the hand-built section rewrite |
   | Rate limits | limitkit | nothing today |
   | Long-form editing | writingkit | the content editor |
   | Dictation, comments, chat | chatkit | the last bare text field; notes on funders |
   | Colours, type, layout | design-tokens | the app's own palette, first written as one tenant's brand |
   | Paying for Hirnli | paykit | nothing today |
   | Charts, dates, mail | chartkit, whenkit, mail-kit | done |

6. **One language system.** Every string a person reads goes through one
   message catalogue, in German, French and English.
7. **Tests where the damage would be.** Every API route (who may call it, for
   which organisation), the pipeline jobs, the migrations from an empty
   database, and a browser walk of the main journey.

## Order of work

Each phase ends with something a person can use, and removes more code than it
adds where it can. A phase is done when its exit line is true on the live
site.

**Phase 0 — in review.** Funder design and investor register (#213), themes as
data (#214), shared shell (#215), building in public (this branch).

**Phase 1 — one way in.** Move `/fundraising/**` and every data API behind
organisation membership; derive the organisation from the session and the URL,
not the host alone; add limitkit to every write and model route; delete the
password gate. Tests for every route's access rule.
_Exit: no request without a session reads or writes an organisation's data._

**Phase 2 — the code holds no organisation.** Export the first tenant's
content to its rows; replace its pages with data-driven blocks; move scoring
geography, focus variants and the starter story to per-organisation data;
delete the content modules, the bookkeeping file and the pages that do not
generalise. Rename what still carries one tenant's name.
_Exit: a new organisation's site and Gesuch contain nothing it did not write,
and `grep -ri revamp src` finds only tests that guard against it._

**Phase 3 — one funder model.** Fold foundations and investors into one
register, assessment and composer with a kind; add public programmes and
lenders as data. One list, one detail page, one pipeline board.
_Exit: BiasLens has a ranked list across kinds and a generated document for
the top of it._

**Phase 4 — the pipeline in the product.** Jobs in `src`, state in tables, a
run history an organisation can see; one ingest path, one research path, one
enrichment rule (sourced or absent). Delete the superseded scripts.
_Exit: a new organisation gets from sign-up to a triaged list without anyone
running a script._

**Phase 5 — the fleet's look and search.** design-tokens for every colour and
type role, with the design gates the leading apps run; searchkit and listkit
for the registers; ai-forms and writingkit for writing; one message catalogue.
_Exit: the fleet's composition, experience and render audits pass with no
exception left in `package-plan.json`._

**Phase 6 — customers.** Sign-up to first document as one guided path; a price
and a pass through paykit; the organisation's OrangeCat and Loki links.
_Exit: someone outside the fleet pays and sends a document._

Phases 1 and 2 are the rewrite. Everything after them is cheaper because of
them, and nothing after them should start first.

## What gets deleted

Named so the deletions are a decision, not a surprise: the password gate and
public mode; the first tenant's content modules, bookkeeping file and
single-tenant pages (hub, Bildung, pricing model, operations, the 2030 page);
the unused customisation rules feature (two routes, one engine, one table);
the hand-built roadmap; fuse.js and the hand-built filters; the script-side
database client and readers; `new-org.sh`, `set-confidence.ts`,
`foundation-screen.ts` and the duplicate ingest and enrichment scripts.

## Decisions for the owner

1. **The first tenant.** Its content is most of what Phase 2 removes. Keep it
   as a tenant with its data exported to rows, or retire it and keep a fictional
   demo organisation instead? The fleet register says it is not a client.
2. **Hirnli's public profile.** On Loki it is still `revamp-info`, "Internal
   fundraising dashboard", with the first tenant's mission. The roadmap and
   changelog pages render from that profile, so its name, problem, solution,
   mission and vision need rewriting in Loki.
3. **Language of the product.** German first with French and English, as
   today, or English first as OrangeCat is?
4. **Order.** This plan puts access (Phase 1) before content (Phase 2) because
   customers cannot be let in before it. Say so if the look should come first.

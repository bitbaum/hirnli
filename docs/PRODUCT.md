# How Hirnli works: a person, their organisations, and the funders

Last verified: 2026-11-30

The product decision behind the workspace. It says who uses Hirnli, what they
own, what is shared, and where each thing lives. The rewrite plan (pull request
216) is the order of work; the funder model (pull request 213) is what a funder
is. This file is the shape both hang on.

## What Hirnli is for

An organisation needs money for something. Hirnli finds who could give it
(foundations, investors, public programmes, lenders, donors), says how well
each fits and why, and prepares what the organisation sends. The organisation
sends it. Hirnli contacts no funder and offers no investment to the public.

Two kinds of organisation use it, and the product does not tell them apart:

- **our own** products that need funding, Heidi first;
- **other organisations**, when one asks to use it.

"Ours" is a membership, not a feature. If the code ever asks "is this one of
ours?", something that should be data has become a special case.

## The three things

| Thing | What it is | Who owns it |
| --- | --- | --- |
| **Person** | One account: an email and how they sign in. | The person. |
| **Organisation** | A seeker: who it is, what it does, what it needs money for, what it has sent to whom. | Its members. |
| **Funder** | An entry in the register: a foundation, an investor, later a programme or a lender. Facts, each with its source and the day it was read. | Nobody's. Shared by every organisation, changed only by the operator. |

Between them:

- A person is a **member** of any number of organisations, with a role in each
  (owner, admin, member). One sign-in. The owner of the platform runs Heidi's
  fundraising by being a member of Heidi, the same way a customer's fundraiser
  is a member of theirs.
- An organisation has its **own view of a funder**: the fit, the notes, the
  status of an application, the documents. Never visible to another
  organisation, and never written into the shared register.

The line that matters is the last one. A fact about a funder ("accepts
applications twice a year", with the page it was read on) helps everybody and
belongs in the register. A judgement ("a good fit for us", "they said no in
March") belongs to one organisation. Mixing them is how one seeker's opinion
becomes another's fact.

## Where things live

```
hirnli.orangecat.ch                     the platform: one host, one sign-in
├── /plattform /roadmap /changelog /blog   what Hirnli is, in public
├── /anmelden /registrieren /konto         the person
├── /start                                 my organisations
├── /organisation-erstellen                a new one
└── /o/<organisation>/…                    THE WORKSPACE: working for one of them
    ├── fundraising/…                      funders, fit, applications, documents
    ├── inhalte, mitglieder                what it says about itself; who is in it
    └── api/…                              its data, for its members only

<organisation>.hirnli.orangecat.ch      optional: the organisation's public page
```

**The organisation is in the URL.** Every page and every data route under
`/o/<organisation>/` names the organisation it acts for, and checks that the
signed-in person is a member of it (`src/lib/auth/require.ts`). Three things
follow:

- Two organisations can be open in two tabs without one leaking into the
  other. Nothing is remembered in a "current organisation" cookie.
- Signing in happens once, on one host. Before this decision the tools sat on
  each organisation's own host and the session cookie did not travel, so
  someone with five organisations would have signed in five times.
- A link to a tool page can be sent to a colleague and means the same thing
  for them, or a clear refusal.

**An organisation's own host shows only what it chose to publish.** It has no
tools and no data routes. Old links to `/fundraising/…` there are sent to the
workspace.

## Private unless published

A new organisation is **private**: it has a workspace and nothing else. Nobody
who is not a member can see that it exists.

Its members can still read its showcase pages, inside the workspace at
`/o/<organisation>/seite/…`: the same pages, rendered as a preview. Every
link on a showcase page goes through one rule (`src/lib/tenant/site-path-rule.ts`),
so the same page works on the organisation's own host and in the preview.

An organisation can be **public**: its own host then serves its showcase (who
it is, what it achieves, its numbers), written for a funder evaluating it.
Being public is a decision an owner of the organisation takes, and can take
back. It is one setting on the organisation's overview, for owners only, with a
confirmation before anything is shown (`src/app/o/[slug]/visibility-actions.ts`).

A **share link** is a third thing: one document, for one reader, behind a
signed token. It works whether the organisation is private or public, because
a private organisation still has to send its application to somebody.

Revamp-IT was the first organisation in Hirnli and its pages were public from
the start. It has shown no interest in using Hirnli, so it becomes private:
everything entered for it is kept, in its workspace, for its members; its
public pages stop being served. If it ever wants them, publishing is one
setting. It is not described as a customer anywhere, because it is not one.

## Roles

| Role | Where | Can |
| --- | --- | --- |
| member | one organisation | read and write that organisation's assessments, applications, documents |
| admin | one organisation | also invite and remove people, edit what the organisation says about itself |
| owner | one organisation | also publish or unpublish it, delete it |
| operator | the platform | change the shared register of funders; nothing inside an organisation they are not a member of |

The operator is deliberately not a super-user. Running the register does not
give a view into a customer's pipeline.

## What an organisation needs to say, and what it may leave empty

To be matched, an organisation states: what it is and does; what is built or
running today, each with a source; what it needs money for and how much; what
kind of money it can take (a gift, a loan, a share); where it is; what legal
form it has.

Any of these may be **unknown**, and unknown is stored as unknown with its
reason. It is never filled in to make a form pass, and it never counts as a
match (the funder model's rule: unknown is never a match).

Heidi is the test of this, because Heidi has no legal entity, no stated seat
and no amount yet (its profile is in `org-context/heidi/`). What using Hirnli as Heidi
shows is missing:

1. **"No legal entity" is a first-class answer** (built 2026-12-01). The form
   accepts it, and wherever funders are listed Hirnli says what stays closed
   until there is one, why, and what one would open
   (`src/lib/domain/legal-standing.ts`). It states the rule of law with its
   source and plain logic only; what one funder requires is a fact about that
   funder and belongs in the register.
2. **A raise is its own thing** (built 2026-12-01, first version). An
   organisation is not funded; something it wants to do is, for an amount, with
   one kind of money. One organisation has several. Each is written down under
   "Vorhaben" in the workspace (`src/lib/schemas/raise.ts`, stored as
   `org_content['raises']`): what it is for, the amount or why it is open, the
   kinds of money it can take, and where each kind leads. An application names
   the Vorhaben it asks money for (`fundraising_applications.raise_id`, checked
   against the organisation's own Vorhaben on every write), and the Vorhaben
   page adds up what is asked for and granted against its target. The investor
   match can be narrowed to one Vorhaben's amount, and the memo then says what
   the money is for.
3. **More kinds of funder.** Public programmes are in (first version,
   2026-12-01): seven read from the operators' own pages, each fact with its
   sentence and date. Every one of them asks for an organisation, so for Heidi
   they are a list of what a legal entity would open. Employers who pay for
   their staff are not a register yet.

Next: employers as funders; lenders.

## What Hirnli will not do

- Contact, email or submit to a funder. A person does that, from their own
  address.
- Publish a page that invites the public to invest. That is regulated and is a
  separate decision with a lawyer.
- Guess a fact. A missing value stays empty with its reason; contact data is
  never enriched automatically.
- Show one organisation another's judgement, pipeline or documents.

## Decisions taken here, and what they replaced

| Decision | Instead of | Why |
| --- | --- | --- |
| Tools and data at `/o/<organisation>/` on the platform host | Tools on each organisation's host | One sign-in for many organisations; the organisation is explicit in every request |
| Organisations private by default, public by an owner's choice | Every organisation has public pages from the first minute | A seeker that has not decided to show itself should not be shown |
| The organisation's host is public pages only | One host serving the showcase and the tools | The public page can be cached and linked freely; nothing on it needs a session |
| Own products are ordinary organisations | A separate "internal" mode | One product, used the way customers use it, is the only way to find out what it lacks |
| One shared password in the middleware: removed | Basic auth with a public mode | It could not say who was calling or for which organisation |

## Open, for the owner

- **Where Heidi's money would go**: no legal entity exists (fleet
  `registers/org.json`). A carrier is a decision before any application.
- **Heidi's form values**: legal form as it truly is, seat, contact email.
- **Which of the own products come next** after Heidi.

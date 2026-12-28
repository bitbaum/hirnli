# Changelog

What changed on Hirnli, newest first. Each entry is dated by the day it reached
`main`. Loki reads this file for the product's public profile, and the site's
changelog page renders that profile.

## 2026-12-28

### Fixed

- Members' pages no longer send their content to visitors who are not signed
  in. Since the tools moved into the workspace on 30 November, a request
  without a sign-in was answered with the redirect to the sign-in page, but
  the response still carried the page it had asked for: an organisation's
  list of foundations with what it keeps about them, its applications, and
  from 1 December the preview of its public pages, for a private organisation
  too. The check stood in one place in front of all pages, where it does not
  stop them. Now every page checks for itself, before it reads anything, that
  the caller is a member of the organisation; a request without a sign-in is
  turned away before a page is rendered; and a test refuses a page without the
  check. The data routes were not affected: they have asked for a member since
  30 November.
- The title of a workspace page names the organisation only to its members.
  It named it to anyone who asked for the address.

## 2026-12-01

### Added

- An owner can publish an organisation's pages, or make it private again, from
  the organisation's overview. Publishing asks for a confirmation first.
- Public programmes beside foundations and investors: seven federal, cantonal
  and EU programmes, read from their own pages. Each fact shows the sentence it
  rests on, the page and the day; what a page does not say is marked as such.
  Programmes that ask for an organisation are marked for an organisation that
  has no legal entity yet.
- An application names the Vorhaben it asks money for. The Vorhaben page lists
  them and adds up what has been asked for and granted against the target.
- The investor list and memo can be worked out for one Vorhaben: its amount,
  and in the memo what the money is for.
- "We have no legal entity yet" is an answer when an organisation is created.
  Hirnli then says, wherever funders are listed, what stays closed until there
  is one (foundations that require a tax exemption, shares for investors), why,
  and what a legal entity would open.

- Vorhaben: an organisation writes down what it wants money for, one entry per
  thing to be funded, with the amount (or why it is still open) and the kinds of
  money it can take. Each kind shows where it leads in Hirnli and what the
  organisation's legal standing closes on the way.

- An organisation's public pages can be read inside its workspace, as a
  preview. A private organisation's members see what its public page would
  look like; nobody else does.

### Changed

- A generated document no longer calls an organisation charitable unless the
  organisation states a tax exemption of its own.
- The workspace menu is four groups instead of one long row, which had run
  under the organisation switcher on a laptop screen.
- Links from the tools to an organisation's impact, finance and strategy pages
  lead to that preview. They pointed at pages that did not exist there.
- The organisation overview says "private" for an organisation that has no
  public page, instead of showing an address nobody can open.

### Fixed

- The Gesuch templates open again. Since the tools moved into the workspace
  on 30 November, every template page answered with an error.
- Each sign-in page has one main region, so a screen reader announces it once.

## 2026-11-30

### Added

- One sign-in for any number of organisations. Each organisation's tools and
  data are in its own workspace, for its members only.
- Organisations are private unless published. A private organisation keeps
  everything entered for it and shows no public page.
- An investor register beside the foundations: hand-curated, every fact with
  the page it was read on and the day. Hirnli contacts no investor.
- Each organisation has its own themes for matching funders, stored as its
  data.
- BiasLens and Heidi as organisations, each with a first reading list of
  foundations from the public register.
- Roadmap, changelog and journal pages, rendered by the fleet's
  building-in-public package from this file, `ROADMAP.md` and `content/blog`.
- An account menu in the platform and organisation headers: who is signed in,
  the way to the account page, and sign-out.

### Changed

- The shared password in front of the tools is gone. The way in is an account
  that is a member of the organisation.
- The header, menu and footer of all three chromes (an organisation's site, the
  product pages, the organisation area) are the fleet's shared shell. Hirnli's
  own mega menu, dropdowns and mobile accordion are gone.
- `package-plan.json` names every shared package Hirnli uses and where.

## 2026-11-15

### Changed

- Every longer text field has a microphone: dictation from the fleet's chat
  package.

## 2026-11-01

### Added

- Every way to sign in on Hirnli's own sign-in page, account mail (sign-in link,
  password recovery), and a sign-out control.

## 2026-10-30

### Added

- A web manifest and the platform icon.
- The shared bitbaum sign-in, where it is configured.

## 2026-10-29

### Changed

- Sign-in runs on the fleet's account package, with organisations and
  memberships beside it.
- Every chart is drawn by the fleet's chart package.

## 2026-10-08

### Changed

- Date fields in the fundraising forms read dates in words.

## 2026-09-07

### Added

- An organisation can write its own story and state its own budget, and people
  can be members of an organisation.

### Fixed

- Three routes served one organisation's data to every organisation.

## 2026-09-06

### Changed

- A Gesuch is composed from the applicant's own story and its figures from the
  applicant's own budget, not from whichever organisation's were in the code.

## 2026-09-05

### Added

- A second organisation can exist. Foundations became parties in their own
  right, with their own account of themselves, separate from what an
  organisation thinks of them.

### Changed

- Pages an organisation did not write no longer show another organisation's
  content.

## 2026-09-03

### Added

- Accounts, organisations, memberships and organisation-scoped pages.

### Changed

- What a foundation is and what one organisation thinks of it are stored
  separately; an organisation's identity is a row in the database, not a
  constant in the code.

## 2026-09-02

### Changed

- The platform has its own host and its own database, apart from any
  organisation's.

## 2026-07-17

### Added

- German, French and English, with a language switch.
- Three separate chromes: an organisation's site, the product pages, and
  chrome-less share pages.

### Changed

- Foundations are read from the database at request time; the build no longer
  carries a copy.

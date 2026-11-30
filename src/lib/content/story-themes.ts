/**
 * The name of a section of an organisation's story.
 *
 * A story is written in sections (`WHY.<key>`, and the HOW competency that goes
 * with it). Which section a foundation's theme draws on, which section leads
 * a Gesuch, and which competency goes with it used to be three maps here,
 * written for one organisation's five sections. They are now that
 * organisation's data: each theme in its vocabulary names its `story` and
 * `competency`, and the order of its themes is the order it leads with
 * (`src/lib/schemas/theme.ts`, `ThemeVocabulary`).
 *
 * Kept as its own module, free of any database import, because a client
 * component in the Gesuch flow needs the type.
 */

export type ThemeKey = string;

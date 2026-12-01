/**
 * Changelog fragments: one file per change, folded into CHANGELOG.md in one
 * batched pull request (changes/README.md).
 */

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fold, parseFragment } from '../../../../scripts/lib/changelog-fragments';

const fragmentFiles = readdirSync('changes').filter((f) => f.endsWith('.md') && f !== 'README.md');

describe('every fragment in changes/ parses', () => {
  it.each(fragmentFiles.length ? fragmentFiles : ['(none)'])('%s', (file) => {
    if (file === '(none)') return;
    const parsed = parseFragment(file, readFileSync(`changes/${file}`, 'utf-8'));
    expect(typeof parsed === 'string' ? parsed : 'ok').toBe('ok');
  });
});

describe('parseFragment', () => {
  const body = '---\nkind: added\n---\n\n- Eine Neuerung.\n';
  it('reads date, kind and bullets', () => {
    expect(parseFragment('2026-12-02-neu.md', body)).toEqual({
      file: '2026-12-02-neu.md',
      date: '2026-12-02',
      kind: 'added',
      bullets: '- Eine Neuerung.',
    });
  });
  it('refuses a bad name, kind or body', () => {
    expect(typeof parseFragment('neu.md', body)).toBe('string');
    expect(typeof parseFragment('2026-12-02-neu.md', body.replace('added', 'removed'))).toBe(
      'string',
    );
    expect(typeof parseFragment('2026-12-02-neu.md', '---\nkind: added\n---\n\nKein Punkt.')).toBe(
      'string',
    );
  });
});

describe('fold', () => {
  const log =
    '# Changelog\n\nIntro.\n\n## 2026-12-01\n\n### Added\n\n- Alt.\n\n### Changed\n\n- Geändert.\n';
  const f = (file: string, kind: 'added' | 'changed' | 'fixed', bullets: string) => ({
    file,
    date: file.slice(0, 10),
    kind,
    bullets,
  });

  it('adds to an existing day above what it has, keeps the header', () => {
    const out = fold(log, [
      f('2026-12-01-b.md', 'added', '- Neu B.'),
      f('2026-12-01-a.md', 'added', '- Neu A.'),
    ]);
    expect(
      out.startsWith(
        '# Changelog\n\nIntro.\n\n## 2026-12-01\n\n### Added\n\n- Neu A.\n- Neu B.\n- Alt.\n',
      ),
    ).toBe(true);
    expect(out).toContain('### Changed\n\n- Geändert.\n');
  });

  it('creates a new day on top and a missing kind in its place', () => {
    const out = fold(log, [
      f('2026-12-02-x.md', 'fixed', '- Behoben.'),
      f('2026-12-01-y.md', 'fixed', '- Auch.'),
    ]);
    expect(out.indexOf('## 2026-12-02')).toBeLessThan(out.indexOf('## 2026-12-01'));
    const day = out.slice(out.indexOf('## 2026-12-01'));
    expect(day.indexOf('### Added')).toBeLessThan(day.indexOf('### Changed'));
    expect(day.indexOf('### Changed')).toBeLessThan(day.indexOf('### Fixed'));
  });

  it('changes nothing without fragments, apart from spacing it normalises', () => {
    expect(fold(log, [])).toBe(log);
  });

  it('folding the current changelog with no fragments leaves it as it is', () => {
    const real = readFileSync('CHANGELOG.md', 'utf-8');
    expect(fold(real, [])).toBe(real);
  });
});

describe('a pull request does not edit CHANGELOG.md beside its change', () => {
  it('CHANGELOG.md changes only in a fold (fragments deleted in the same diff)', () => {
    let base = '';
    try {
      base = execSync('git merge-base HEAD origin/main', {
        encoding: 'utf-8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
    } catch {
      return; // no main to compare with (a shallow or detached checkout): nothing to hold
    }
    const changed = execSync(`git diff --name-status ${base} -- CHANGELOG.md changes`, {
      encoding: 'utf-8',
    });
    if (!/\tCHANGELOG\.md$/m.test(changed)) return;
    expect(changed, 'edit CHANGELOG.md only by folding: add a file in changes/ instead').toMatch(
      /^D\tchanges\/\d{4}-/m,
    );
  });
});

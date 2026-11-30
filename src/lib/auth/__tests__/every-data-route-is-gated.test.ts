/**
 * Every data route asks who is calling, for which organisation.
 *
 * Until 2026-11-30 the answer was one shared password in the middleware, and
 * no handler asked anything. A handler added without the check would now be
 * open to the internet, so this test reads every route file and refuses one
 * that does not start with the gate. It is a source test on purpose: the
 * failure it guards against is a line that is missing.
 *
 * The public routes are listed with the reason each is public. Adding to that
 * list is a decision somebody makes and explains.
 */

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const API_DIR = 'src/app/api';

const PUBLIC_ROUTES: Record<string, string> = {
  'auth/[...all]': 'The account system itself: sign-in has to be reachable signed out.',
  health: 'Liveness for the deploy and the fleet map. Names no organisation.',
  'health/ai': 'Model liveness. Names no organisation and returns no content.',
  'cron/data-quality': 'Outside the middleware matcher; carries its own CRON_SECRET bearer.',
  'cron/deadline-reminder': 'Outside the middleware matcher; carries its own CRON_SECRET bearer.',
  'tenant-domains/check': 'Asked by the reverse proxy before it issues a certificate.',
};

/** Handlers that change the register every organisation reads. */
const REGISTER_WRITES: Record<string, string[]> = {
  foundations: ['POST'],
  'foundations/[id]': ['PUT', 'PATCH', 'DELETE'],
  'foundations/import': ['POST'],
};

function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return routeFiles(path);
    return /^route\.tsx?$/.test(name) ? [path] : [];
  });
}

const routeName = (file: string) => file.replace(`${API_DIR}/`, '').replace(/\/?route\.tsx?$/, '');

/** method → the handler's source, from its declaration to the next one. */
function handlers(source: string): Record<string, string> {
  const starts = [
    ...source.matchAll(/^export (?:async function|const) (GET|POST|PUT|PATCH|DELETE)\b/gm),
  ];
  const out: Record<string, string> = {};
  starts.forEach((m, i) => {
    out[m[1]] = source.slice(m.index, starts[i + 1]?.index ?? source.length);
  });
  return out;
}

const files = routeFiles(API_DIR);
const gated = files.filter((f) => !(routeName(f) in PUBLIC_ROUTES));

describe('every data route is gated', () => {
  it('finds the routes it is meant to check', () => {
    expect(files.length).toBeGreaterThan(20);
    for (const name of Object.keys(PUBLIC_ROUTES)) {
      expect(files.map(routeName), `stale exemption: ${name}`).toContain(name);
    }
  });

  it('each handler starts by requiring a member of the organisation', () => {
    for (const file of gated) {
      const source = readFileSync(file, 'utf-8');
      for (const [method, body] of Object.entries(handlers(source))) {
        if (/^export const \w+ = createGesuchPdfRoute/.test(body)) {
          // Built by a factory: the gate is the factory's first statement.
          const factory = readFileSync('src/lib/pdf/gesuch-pdf-route.tsx', 'utf-8');
          expect(factory, file).toMatch(
            /async function GET\([^)]*\) \{\s*(?:\/\/.*\s*)*const caller = await requireOrgApi\(\);\s*if \(caller instanceof NextResponse\) return caller;/,
          );
          continue;
        }
        expect(body, `${file} ${method}`).toMatch(
          /\{\s*const caller = await requireOrgApi\(\);\s*if \(caller instanceof NextResponse\) return caller;/,
        );
      }
    }
  });

  it('no gated route still takes its organisation from the host alone', () => {
    for (const file of gated) {
      const source = readFileSync(file, 'utf-8');
      expect(source, file).not.toMatch(/getCurrentOrgId\(/);
    }
  });

  it('each handler that writes, or calls a model, is rate-limited per person', () => {
    for (const file of gated) {
      const source = readFileSync(file, 'utf-8');
      for (const [method, body] of Object.entries(handlers(source))) {
        if (method === 'GET') continue;
        expect(body, `${file} ${method}`).toMatch(/limit(Write|Model)\(caller\)/);
      }
    }
    const model = readFileSync(join(API_DIR, 'ai/gesuch-section/route.ts'), 'utf-8');
    expect(model).toMatch(/limitModel\(caller\)/);
  });

  it('only the operator changes the shared register', () => {
    for (const [name, methods] of Object.entries(REGISTER_WRITES)) {
      const source = readFileSync(join(API_DIR, name, 'route.ts'), 'utf-8');
      const byMethod = handlers(source);
      for (const method of methods) {
        expect(byMethod[method], `${name} ${method}`).toMatch(/requireOperator\(caller\)/);
      }
    }
  });
});

describe('the tools are members only', () => {
  it('one layout covers every page under /fundraising', () => {
    const layout = readFileSync('src/app/(tenant)/fundraising/layout.tsx', 'utf-8');
    expect(layout).toMatch(/await requireOrgPage\(\)/);
  });
});

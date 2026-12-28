/**
 * Every data route asks who is calling, for which organisation.
 *
 * Until 2026-11-30 the answer was one shared password in the middleware, and
 * no handler asked anything. A handler added without the check would now be
 * open to the internet, so this test reads every route file and refuses one
 * that does not start with the gate. It is a source test on purpose: the
 * failure it guards against is a line that is missing.
 *
 * Data routes live in the workspace, `src/app/o/[slug]/api`: the organisation
 * is in the URL and the gate reads it from there. `src/app/api` holds only the
 * routes that act for no organisation. Those are listed with the reason each
 * is public; adding to that list is a decision somebody makes and explains. A
 * data route put back under `src/app/api` would have no organisation to act
 * for, so the test refuses that too.
 */

import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Routes that act for no organisation. */
const PUBLIC_API_DIR = 'src/app/api';
/** One organisation's data: every route here is gated. */
const API_DIR = 'src/app/o/[slug]/api';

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

const routeName = (file: string) =>
  file
    .replace(`${API_DIR}/`, '')
    .replace(`${PUBLIC_API_DIR}/`, '')
    .replace(/\/?route\.tsx?$/, '');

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

const publicFiles = routeFiles(PUBLIC_API_DIR);
const gated = routeFiles(API_DIR);

describe('every data route is gated', () => {
  it('finds the routes it is meant to check', () => {
    expect(gated.length).toBeGreaterThan(15);
    for (const name of Object.keys(PUBLIC_ROUTES)) {
      expect(publicFiles.map(routeName), `stale exemption: ${name}`).toContain(name);
    }
  });

  it('nothing but the public routes is left outside the workspace', () => {
    // A route under src/app/api has no organisation in its URL, so the gate
    // answers 404 there: a data route added here would be dead, or worse,
    // written without the gate to make it work.
    const strays = publicFiles.map(routeName).filter((name) => !(name in PUBLIC_ROUTES));
    expect(strays, `data routes belong in ${API_DIR}`).toEqual([]);
  });

  it('no public route sits in the workspace', () => {
    for (const file of gated) {
      expect(routeName(file) in PUBLIC_ROUTES, file).toBe(false);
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
  it('the workspace layout asks who is calling', () => {
    // That protects the layout, not the pages under it: each page asks for
    // itself (every-workspace-page-is-gated.test.ts). This test used to say
    // one layout covered every page, which is not how Next renders them.
    const layout = readFileSync('src/app/o/[slug]/layout.tsx', 'utf-8');
    expect(layout).toMatch(/const access = await getOrgAccess\(slug\);/);
    expect(layout).toMatch(/if \(!access\) redirect\(/);
  });

  it('the tools have no pages left on an organisation’s own host', () => {
    // Only the redirect to the workspace remains, outside the public site's
    // layout so a private organisation's old links are sent on too.
    expect(existsSync('src/app/(tenant)/fundraising')).toBe(false);
    const left = readdirSync('src/app/fundraising');
    expect(left).toEqual(['[[...rest]]']);
    const page = readFileSync('src/app/fundraising/[[...rest]]/page.tsx', 'utf-8');
    expect(page).toMatch(
      /redirect\(\s*`https:\/\/\$\{PLATFORM_HOST\}\/o\/\$\{[\w.]+\}\/fundraising\//,
    );
  });
});

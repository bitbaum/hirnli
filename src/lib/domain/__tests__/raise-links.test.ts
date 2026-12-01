/**
 * Applications and investor matches tied to one Vorhaben.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { profileForRaise, raiseProgress, type RaiseApplication } from '../raise-doors';
import type { RaiseProfile } from '@/lib/schemas/investor';

const app = (over: Partial<RaiseApplication>): RaiseApplication => ({
  status: 'submitted',
  active: true,
  requestedAmount: null,
  awardedAmount: null,
  ...over,
});

describe('what a Vorhaben has been asked for and granted', () => {
  const target = { amount: { currency: 'CHF' as const, value: 100000 } };

  it('adds up what is on the table, and leaves rejected and withdrawn out of it', () => {
    const p = raiseProgress(target, [
      app({ requestedAmount: 30000 }),
      app({ status: 'rejected', active: false, requestedAmount: 50000 }),
      app({ status: 'withdrawn', active: false, requestedAmount: 20000 }),
      app({ status: 'accepted', active: false, requestedAmount: 40000, awardedAmount: 35000 }),
    ]);
    expect(p.applications).toBe(4);
    expect(p.active).toBe(1);
    expect(p.requested).toBe(70000);
    expect(p.awarded).toBe(35000);
    expect(p.covered).toBeCloseTo(0.35);
  });

  it('says how many applications on the table name no amount, instead of counting them as zero silently', () => {
    const p = raiseProgress(target, [app({}), app({ requestedAmount: 10000 })]);
    expect(p.requested).toBe(10000);
    expect(p.requestedUnknown).toBe(1);
  });

  it('counts only accepted applications as granted', () => {
    const p = raiseProgress(target, [app({ status: 'pending', awardedAmount: 99999 })]);
    expect(p.awarded).toBe(0);
  });

  it('has no share covered without a target in francs, and never more than all of it', () => {
    expect(raiseProgress({}, [app({})]).covered).toBeNull();
    expect(
      raiseProgress({ amount: { currency: 'EUR', value: 1000 } }, [app({})]).covered,
    ).toBeNull();
    expect(
      raiseProgress({ amount: { currency: 'CHF', value: 1000 } }, [
        app({ status: 'accepted', awardedAmount: 5000 }),
      ]).covered,
    ).toBe(1);
  });
});

describe('an investor match for one Vorhaben', () => {
  const profile: RaiseProfile = {
    summary: 'Beispiel',
    sectors: ['software'],
    amount: { currency: 'CHF', min: 500000, max: 2000000 },
    built: [],
    notYet: [],
    notStated: { stage: 'noch offen' },
  };

  it('takes the amount of the Vorhaben and keeps the rest of the organisation', () => {
    const p = profileForRaise(profile, { amount: { currency: 'CHF', value: 40000 } });
    expect(p.amount).toEqual({ currency: 'CHF', min: 40000, max: 40000 });
    expect(p.sectors).toEqual(['software']);
    expect(p.notStated).toEqual({ stage: 'noch offen' });
  });

  it('without an amount, the reason of the Vorhaben is what the memo prints', () => {
    const p = profileForRaise(profile, { amountOpenBecause: 'Offerten stehen aus' });
    expect(p.amount).toBeUndefined();
    expect(p.notStated.amount).toBe('Offerten stehen aus');
    expect(p.notStated.stage).toBe('noch offen');
  });

  it('does not change the organisation’s profile', () => {
    profileForRaise(profile, { amount: { currency: 'CHF', value: 1 } });
    expect(profile.amount).toEqual({ currency: 'CHF', min: 500000, max: 2000000 });
  });
});

describe('an application names only its own organisation’s Vorhaben', () => {
  it('both write routes check the raise id against the organisation of the caller', () => {
    for (const file of [
      'src/app/o/[slug]/api/applications/route.ts',
      'src/app/o/[slug]/api/applications/[id]/route.ts',
    ]) {
      const source = readFileSync(file, 'utf-8');
      expect(source, file).toMatch(/raiseId: raiseIdSchema\.optional\(\)\.nullable\(\)/);
      expect(source, file).toMatch(/await rejectUnknownRaise\(data\.raiseId, ORG_ID\)/);
    }
  });

  it('the Vorhaben page reads applications of this organisation only', () => {
    const page = readFileSync('src/app/o/[slug]/fundraising/vorhaben/page.tsx', 'utf-8');
    expect(page).toMatch(/eq\(applications\.orgId, tenant\.orgId\)/);
  });
});

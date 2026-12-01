/**
 * "No legal entity yet" is an answer, and it changes what can be asked for.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  hasLegalEntity,
  legalFormInSentence,
  legalStanding,
  NO_LEGAL_ENTITY_FORM,
  TAX_EXEMPTION_SOURCE,
} from '../legal-standing';
import { newOrganizationSchema } from '@/lib/tenant/org-naming';
import { storedTenantProfileSchema } from '@/lib/tenant/profile';

describe('legal standing', () => {
  it('an organisation entered before the field has an entity', () => {
    expect(hasLegalEntity({})).toBe(true);
    expect(legalStanding({}).closed).toEqual([]);
    expect(legalStanding({}).unlocks).toEqual([]);
  });

  it('without an entity, tax-exempt grants, programmes asking for an organisation and equity are closed, each with its reason', () => {
    const s = legalStanding({ hasLegalEntity: false });
    expect(s.hasEntity).toBe(false);
    expect(s.closed.map((c) => c.door)).toEqual([
      'tax-exempt-grants',
      'public-programmes',
      'equity',
    ]);
    for (const c of s.closed) expect(c.why.length).toBeGreaterThan(20);
    expect(s.unlocks.length).toBeGreaterThan(0);
  });

  it('nothing without an entity counts as tax-exempt, whatever the profile says', () => {
    expect(legalStanding({ hasLegalEntity: false, taxExemption: 'steuerbefreit' }).taxExempt).toBe(
      false,
    );
    expect(legalStanding({ taxExemption: 'steuerbefreit' }).taxExempt).toBe(true);
    expect(legalStanding({}).taxExempt).toBe(false);
  });

  it('the rule of law carries its source and the day it was read', () => {
    expect(TAX_EXEMPTION_SOURCE.url).toMatch(/^https:\/\/www\.fedlex\.admin\.ch\//);
    expect(TAX_EXEMPTION_SOURCE.readAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('says nothing about what funders in general require', () => {
    // That is a fact about each funder and belongs in the register.
    const source = readFileSync('src/lib/domain/legal-standing.ts', 'utf-8');
    expect(source).not.toMatch(/die meisten|in der Regel|most foundations|as a rule/i);
  });
});

describe('in a letter', () => {
  it('an organisation without an entity is a project, not «kein Rechtsträger»', () => {
    expect(legalFormInSentence({ legalForm: NO_LEGAL_ENTITY_FORM, hasLegalEntity: false })).toBe(
      'Projekt ohne eigenen Rechtsträger',
    );
  });

  it('a legal form keeps its nouns capitalised', () => {
    expect(legalFormInSentence({ legalForm: 'Gemeinnütziger Verein' })).toBe(
      'gemeinnütziger Verein',
    );
  });
});

describe('creating an organisation', () => {
  const base = { name: 'Beispiel', founded: 2026, location: 'Zürich', email: 'a@example.invalid' };

  it('accepts «no legal entity yet» without a legal form', () => {
    const parsed = newOrganizationSchema.safeParse({ ...base, noLegalEntity: true });
    expect(parsed.success).toBe(true);
  });

  it('still asks for a legal form otherwise', () => {
    const parsed = newOrganizationSchema.safeParse({ ...base, legalForm: '' });
    expect(parsed.success).toBe(false);
    expect(newOrganizationSchema.safeParse({ ...base, legalForm: 'Verein' }).success).toBe(true);
  });

  it('the profile can say so', () => {
    const profile = {
      orgId: 'beispiel',
      ...base,
      legalForm: NO_LEGAL_ENTITY_FORM,
      hasLegalEntity: false,
    };
    expect(storedTenantProfileSchema.safeParse(profile).success).toBe(true);
  });
});

describe('documents do not overstate', () => {
  it('the pitch deck prints a tax status only when the organisation states one', () => {
    const deck = readFileSync('src/lib/pdf/pitch-deck/index.tsx', 'utf-8');
    expect(deck).not.toMatch(/taxExemption \?\? 'Gemeinnützig'/);
  });
});

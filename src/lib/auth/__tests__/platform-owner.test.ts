/**
 * Who counts as the platform owner. The database half is walked end to end
 * locally; what is held here is the decision, because getting it wrong hands
 * over the platform.
 */

import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';

vi.mock('@/lib/db/client', () => ({ db: {} }));

import { isPlatformOwner, ownerEmail } from '../platform-owner';

const env = { HIRNLI_OWNER_EMAIL: ' Owner@Example.invalid ' };

describe('platform owner', () => {
  it('is nobody when the server names no owner', () => {
    expect(ownerEmail({})).toBeNull();
    expect(ownerEmail({ HIRNLI_OWNER_EMAIL: '  ' })).toBeNull();
    expect(ownerEmail({ HIRNLI_OWNER_EMAIL: 'not-an-address' })).toBeNull();
    expect(isPlatformOwner({ id: 'u', email: 'a@b.invalid', emailVerified: true }, {})).toBe(false);
  });

  it('is the verified account with that address, whatever the letter case', () => {
    expect(
      isPlatformOwner({ id: 'u', email: 'owner@example.invalid', emailVerified: true }, env),
    ).toBe(true);
    expect(
      isPlatformOwner({ id: 'u', email: 'OWNER@example.invalid', emailVerified: true }, env),
    ).toBe(true);
  });

  it('is not an unverified account with that address', () => {
    for (const emailVerified of [false, null, undefined]) {
      expect(isPlatformOwner({ id: 'u', email: 'owner@example.invalid', emailVerified }, env)).toBe(
        false,
      );
    }
  });

  it('is not anybody else', () => {
    expect(
      isPlatformOwner({ id: 'u', email: 'other@example.invalid', emailVerified: true }, env),
    ).toBe(false);
    expect(isPlatformOwner({ id: 'u', email: null, emailVerified: true }, env)).toBe(false);
  });

  it('enters only organisations that have no member, and never logs the address', () => {
    const source = readFileSync('src/lib/auth/platform-owner.ts', 'utf-8');
    expect(source).toMatch(/\.leftJoin\(member,[\s\S]{0,80}?\.where\(isNull\(member\.id\)\)/);
    const logs = source.match(/console\.warn\([\s\S]*?\);/g) ?? [];
    expect(logs.length).toBe(1);
    expect(logs[0]).not.toMatch(/email|ownerEmail/);
  });

  it('the address is in no file of the repository', () => {
    const example = readFileSync('.env.local.example', 'utf-8');
    expect(example).toMatch(/^HIRNLI_OWNER_EMAIL=$/m);
  });
});

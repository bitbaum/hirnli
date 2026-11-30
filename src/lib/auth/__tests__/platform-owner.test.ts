/**
 * The owner link: who it names, how long it lives, and what it may not be.
 * The database half is walked end to end locally; what is held here is the
 * decision, because getting it wrong hands over the platform.
 */

import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';

vi.mock('@/lib/db/client', () => ({ db: {} }));

import {
  isPlatformAdmin,
  LINK_TTL_MS,
  maskAddress,
  ownerLinkToken,
  ownerMailboxes,
  PLATFORM_ADMIN_ROLE,
  readOwnerLinkToken,
} from '../platform-owner';

const secret = 'test-only-secret';
const now = new Date('2026-11-30T12:00:00Z');

describe('the owner link', () => {
  it('names the account it was made for', () => {
    expect(readOwnerLinkToken(ownerLinkToken('user-1', now, secret), now, secret)).toBe('user-1');
  });

  it('expires after an hour', () => {
    const token = ownerLinkToken('user-1', now, secret);
    const justBefore = new Date(now.getTime() + LINK_TTL_MS);
    const justAfter = new Date(now.getTime() + LINK_TTL_MS + 1);
    expect(readOwnerLinkToken(token, justBefore, secret)).toBe('user-1');
    expect(readOwnerLinkToken(token, justAfter, secret)).toBeNull();
  });

  it('is refused when altered, signed with another secret, or empty', () => {
    const token = ownerLinkToken('user-1', now, secret);
    const [payload, mac] = token.split('.');
    const forged = Buffer.from(
      JSON.stringify({ a: 'user-2', e: now.getTime() + LINK_TTL_MS }),
    ).toString('base64url');
    expect(readOwnerLinkToken(`${forged}.${mac}`, now, secret)).toBeNull();
    expect(readOwnerLinkToken(`${payload}.${mac}x`, now, secret)).toBeNull();
    expect(readOwnerLinkToken(token, now, 'another-secret')).toBeNull();
    expect(readOwnerLinkToken(token, now, '')).toBeNull();
    for (const bad of [null, undefined, '', 'x', 'a.b.c']) {
      expect(readOwnerLinkToken(bad, now, secret)).toBeNull();
    }
  });

  it('is not a share token or any other token of this site', () => {
    const source = readFileSync('src/lib/auth/platform-owner.ts', 'utf-8');
    expect(source).toMatch(/createHmac\('sha256', `\$\{secret\}:\$\{LABEL\}`\)/);
  });
});

describe('the owner mailbox', () => {
  it('is nobody when the server names none', () => {
    expect(ownerMailboxes({})).toEqual([]);
    expect(ownerMailboxes({ OWNER_EMAILS: ' , not-an-address' })).toEqual([]);
  });

  it('takes several, normalised', () => {
    expect(ownerMailboxes({ OWNER_EMAILS: ' A@Example.invalid, b@example.invalid ' })).toEqual([
      'a@example.invalid',
      'b@example.invalid',
    ]);
  });

  it('is shown masked', () => {
    expect(maskAddress('cato@example.org')).toBe('c•••@example.org');
  });
});

describe('the rule', () => {
  const source = readFileSync('src/lib/auth/platform-owner.ts', 'utf-8');

  it('the role is the fleet’s admin, from the account package', () => {
    expect(PLATFORM_ADMIN_ROLE).toBe('admin');
    expect(isPlatformAdmin('admin')).toBe(true);
    for (const r of ['operator', 'staff', 'customer', 'owner', null, undefined]) {
      expect(isPlatformAdmin(r)).toBe(false);
    }
    expect(source).toMatch(/from '@bitbaum\/accountkit\/auth'/);
  });

  it('nobody is promoted by their own address', () => {
    // The account's address is never compared with the owner mailbox.
    expect(source).not.toMatch(/\.email\b/);
    const access = readFileSync('src/lib/auth/access.ts', 'utf-8');
    expect(access).not.toMatch(/platform-owner/);
  });

  it('the grant enters only organisations that have no member', () => {
    expect(source).toMatch(/\.leftJoin\(member,[\s\S]{0,80}?\.where\(isNull\(member\.id\)\)/);
  });

  it('the log names organisations, never an address', () => {
    const logs = source.match(/console\.warn\([\s\S]*?\);/g) ?? [];
    expect(logs.length).toBe(1);
    expect(logs[0]).not.toMatch(/mail|address/i);
  });

  it('the link is honoured only for the signed-in account it names', () => {
    const page = readFileSync('src/app/(platform)/konto/betreiber/page.tsx', 'utf-8');
    expect(page).toMatch(
      /named && named === session\.user\.id \? await grantPlatformOwner\(named\)/,
    );
  });

  it('no address is in the repository', () => {
    expect(readFileSync('.env.local.example', 'utf-8')).toMatch(/^OWNER_EMAILS=$/m);
  });
});

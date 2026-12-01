import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getOrgAccess } from '@/lib/auth/access';
import { db } from '@/lib/db/client';
import { orgDomains, orgProfiles } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { Button } from '@/components/ui/Button';
import { hasStories } from '@/lib/content/stories-source';
import { hasBudget } from '@/lib/content/budget-source';
import { getFunderProfile } from '@/lib/funder/repo';
import { getTenantById } from '@/lib/tenant/resolve';
import { getRaises } from '@/lib/content/raises-source';
import { parseVisibility } from '@/lib/tenant/visibility';
import { sitePreviewBase } from '@/lib/tenant/site-path-rule';
import { VisibilityForm } from './VisibilityForm';
import { roleAtLeast } from '@/lib/auth/roles';
import { LegalStandingNotice } from '@/components/foundation/LegalStandingNotice';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const access = await getOrgAccess(slug);
  return { title: access ? access.orgName : 'Organisation' };
}

export default async function OrgHome({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const access = await getOrgAccess(slug);
  // The layout already redirected; this satisfies the type and covers the
  // theoretical case of membership being revoked between the two calls.
  if (!access) notFound();

  // A funder has no org_profiles row and no site of its own — it speaks for a
  // register entry. Reading a seeker's profile for one would throw, so the two
  // kinds branch here rather than sharing a page that half-works for both.
  if (access.kind === 'funder') {
    const funder = access.foundationId ? await getFunderProfile(access.foundationId) : null;

    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-text-primary">{access.orgName}</h1>
        <p className="max-w-prose text-text-secondary">
          Sie verwalten den Eintrag dieser Stiftung. Was Sie hier hinterlegen, gilt gegenüber
          unserer Recherche als massgeblich — Organisationen, die ein Gesuch vorbereiten, sehen Ihre
          Angaben statt unserer.
        </p>
        <dl className="mt-2 grid gap-px overflow-hidden rounded-lg border border-border-default bg-border-default sm:grid-cols-3">
          <div className="bg-surface-base p-4">
            <dt className="text-sm text-text-muted">Registereintrag</dt>
            <dd className="mt-1 font-mono text-sm text-text-primary">{access.foundationId}</dd>
          </div>
          <div className="bg-surface-base p-4">
            <dt className="text-sm text-text-muted">Ihre Rolle</dt>
            <dd className="mt-1 text-text-primary">{access.role}</dd>
          </div>
          <div className="bg-surface-base p-4">
            <dt className="text-sm text-text-muted">Profil</dt>
            <dd className="mt-1 text-text-primary">
              {funder?.confirmed ? 'von Ihnen bestätigt' : 'noch nicht bestätigt'}
            </dd>
          </div>
        </dl>
        {!funder?.confirmed && (
          <p className="max-w-prose rounded-lg border border-border-default bg-surface-raised p-4 text-sm text-text-secondary">
            Bis Sie Ihr Profil bestätigen, zeigen wir weiterhin unsere eigene Recherche und
            kennzeichnen sie als solche. Wir schreiben Ihrer Stiftung nichts zu, was Sie nicht
            selbst gesagt haben.
          </p>
        )}
      </div>
    );
  }

  // Where this organisation's own site lives. A tenant is not usable until it
  // has a host, so showing the link is also the check that provisioning
  // completed — an org with no domain row is a half-made account.
  const [domain] = await db
    .select({ host: orgDomains.host })
    .from(orgDomains)
    .where(eq(orgDomains.orgId, access.orgSlug))
    .limit(1);

  const tenant = await getTenantById(access.orgSlug);
  const [profileRow] = await db
    .select({ visibility: orgProfiles.visibility })
    .from(orgProfiles)
    .where(eq(orgProfiles.orgId, access.orgSlug))
    .limit(1);
  const isPublic = parseVisibility(profileRow?.visibility) === 'public';
  const raises = await getRaises(access.orgSlug);
  const openRaises = raises.filter((r) => r.status === 'open');
  const [storyWritten, budgetWritten] = await Promise.all([hasStories(tenant), hasBudget(tenant)]);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight text-text-primary">{access.orgName}</h1>
      <p className="max-w-prose text-text-secondary">
        Sie arbeiten als <strong className="text-text-primary">{access.orgName}</strong>. Die
        Organisation steht in der Adresse — zwei Organisationen lassen sich damit gleichzeitig in
        zwei Tabs bearbeiten, ohne dass die eine die andere überschreibt.
      </p>

      <dl className="mt-2 grid gap-px overflow-hidden rounded-lg border border-border-default bg-border-default sm:grid-cols-3">
        <div className="bg-surface-base p-4">
          <dt className="text-sm text-text-muted">Kennung</dt>
          <dd className="mt-1 font-mono text-text-primary">{access.orgSlug}</dd>
        </div>
        <div className="bg-surface-base p-4">
          <dt className="text-sm text-text-muted">Ihre Rolle</dt>
          <dd className="mt-1 text-text-primary">{access.role}</dd>
        </div>
        <div className="bg-surface-base p-4">
          <dt className="text-sm text-text-muted">Öffentliche Seite</dt>
          <dd className="mt-1 text-sm text-text-primary">
            {/* A private organisation has a workspace and nothing else; showing
                its host here would promise a page nobody can open. */}
            {isPublic ? (
              <span className="font-mono">{domain?.host ?? 'noch keine'}</span>
            ) : (
              'Privat: nur Mitglieder sehen diese Organisation'
            )}
            <Link
              href={sitePreviewBase(access.orgSlug)}
              className="mt-1 block font-medium text-primary hover:underline"
            >
              Vorschau ansehen
            </Link>
            {roleAtLeast(access.role, 'owner') ? (
              <VisibilityForm
                orgSlug={access.orgSlug}
                isPublic={isPublic}
                host={domain?.host ?? null}
              />
            ) : null}
          </dd>
        </div>
      </dl>

      <LegalStandingNotice tenant={tenant} className="mt-2" />

      {/* A funder pays for something specific. Until the organisation has
          said what, the lists of funders have nothing to be matched against. */}
      <div className="rounded-lg border border-border-default p-4">
        <h2 className="font-semibold text-text-primary">Vorhaben</h2>
        <p className="mt-1 text-sm text-text-secondary">
          {openRaises.length > 0
            ? `${openRaises.length} offen: ${openRaises.map((r) => r.title).join(', ')}`
            : raises.length > 0
              ? `${raises.length} festgehalten, keines als offen geführt.`
              : 'Noch nicht festgehalten, wofür Sie Geld suchen.'}
        </p>
        <div className="mt-3">
          <Button href={`/o/${access.orgSlug}/fundraising/vorhaben`} variant="secondary">
            {raises.length > 0 ? 'Vorhaben ansehen' : 'Erstes Vorhaben festhalten'}
          </Button>
        </div>
      </div>

      {/* The one thing that decides whether the product works for them: a
          Gesuch is composed from the story block, and a tenant without one
          gets nothing rather than another organisation's. */}
      {!storyWritten && (
        <p className="max-w-prose rounded-lg border border-border-default bg-surface-raised p-4 text-sm text-text-secondary">
          Für Gesuche fehlt noch Ihre Erzählung — worum es {access.orgName} geht, welches Problem
          Sie adressieren und was Sie dagegen tun. Bis dahin bleiben Gesuch-Vorlagen leer; sie
          werden bewusst nicht mit den Texten einer anderen Organisation gefüllt.
        </p>
      )}

      {!budgetWritten && (
        <p className="max-w-prose rounded-lg border border-border-default bg-surface-raised p-4 text-sm text-text-secondary">
          Für Gesuche fehlt ausserdem Ihr Budget — was das Vorhaben kostet und wie viel Sie über
          drei Jahre selbst tragen. Ohne diese Angaben erscheint im Gesuch kein Budgetteil; er wird
          bewusst nicht mit den Zahlen einer anderen Organisation gefüllt.
        </p>
      )}

      <div className="mt-2 flex flex-wrap gap-3">
        <Button href={`/o/${access.orgSlug}/inhalte`}>Inhalte bearbeiten</Button>
        <Button href={`/o/${access.orgSlug}/mitglieder`} variant="secondary">
          Mitglieder
        </Button>
      </div>

      <div className="flex flex-wrap gap-3">
        {/* The tools are here in the workspace, whatever the organisation's
            own host does. Its public site is offered only when there is one. */}
        <Button href={`/o/${access.orgSlug}/fundraising/stiftungen`} variant="secondary">
          Stiftungen durchsuchen
        </Button>
        {isPublic && domain?.host ? (
          <Button href={`https://${domain.host}`} target="_blank">
            Zur eigenen Seite →
          </Button>
        ) : null}
      </div>
    </div>
  );
}

import type { Metadata } from 'next';
import PageHeader from '@/components/layout/PageHeader';
import WhyThisMatters from '@/components/layout/WhyThisMatters';
import StoryBridge from '@/components/layout/StoryBridge';
import DocumentsClient from './DocumentsClient';
import { buildDocuments } from '@/lib/config/documents';
import { STORY_BRIDGES } from '@/lib/config/story-bridges';
import { getAllFoundations } from '@/lib/db/foundations-repo';
import { getTenant } from '@/lib/tenant/resolve';
import { PLATFORM_HOST } from '@/lib/tenant/registry';
import { workspaceBase } from '@/lib/tenant/workspace-path';
import { ownsCodeContent } from '@/lib/content/page-content';

export const metadata: Metadata = {
  title: 'Dokumente',
  description: 'Gesuche, Vorlagen und Datenexporte — alle Dokumente zum Download',
};

export default async function DokumentePage() {
  const [foundations, tenant, ownsContent, ownsFinancials] = await Promise.all([
    getAllFoundations(),
    getTenant(),
    ownsCodeContent('fundraising'),
    ownsCodeContent('finanzen'),
  ]);
  const { documents, stats } = buildDocuments(
    foundations,
    tenant,
    // The documents are generated in the workspace, on the platform's host;
    // this page is on the organisation's own.
    `https://${PLATFORM_HOST}${workspaceBase(tenant.orgId)}`,
    ownsContent,
    ownsFinancials,
  );

  return (
    <>
      <PageHeader
        title="Dokumente"
        subtitle="Stiftungsgesuche, Vorlagen und Datenexporte"
        badge={`${stats.totalCount} Dokumente`}
      />

      <WhyThisMatters
        purpose="Zentraler Zugang zu allen herunterladbaren Dokumenten: Stiftungsgesuche (personalisiert), Vorlagen (nach Typ), und Datenexporte."
        connection="Gesuche basieren auf Stiftungsdaten. Exporte liefern Rohdaten für eigene Analysen. Quelldateien zeigen Datenherkunft."
      />

      <DocumentsClient documents={documents} stats={stats} />

      <StoryBridge bridges={STORY_BRIDGES.dokumente} />
    </>
  );
}

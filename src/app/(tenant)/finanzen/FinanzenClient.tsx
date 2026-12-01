/**
 * ORG-SPECIFIC: Content written for Revamp-IT.
 * To support a new org, rewrite this file's content.
 * The organisation's own identity comes from the request's tenant.
 */
'use client';

import SiteLink from '@/components/layout/SiteLink';
import PageHeader from '@/components/layout/PageHeader';
import NumberInspector from '@/components/metrics/NumberInspector';
import Card from '@/components/ui/Card';
import Tabs from '@/components/ui/Tabs';
import WhyThisMatters from '@/components/layout/WhyThisMatters';
import StoryBridge from '@/components/layout/StoryBridge';
import { STORY_BRIDGES } from '@/lib/config/story-bridges';
import ShareButton from '@/components/ui/ShareButton';
import { useFinancialData } from '@/hooks/useFinancialData';
import { useNumberInspector } from '@/hooks/useNumberInspector';
import { formatCHF, calcGrowth } from '@/lib/utils/format';
import { COMPLETE_YEARS, CURRENT_YEAR_DATA, PEAK_REVENUE, PEAK_YEAR, DATA_QUALITY } from './data';
import { FINANCIAL_YEAR_RANGE } from '@/lib/config/financial-constants';
import OverviewTab from './tabs/OverviewTab';
import MonthlyTab from './tabs/MonthlyTab';

const TABS = [
  { id: 'overview', label: 'Jahresübersicht' },
  { id: 'monthly', label: 'Monatsdetails' },
];

export default function FinanzenClient() {
  const financialData = useFinancialData();
  const inspector = useNumberInspector();
  const prevYear = useFinancialData(financialData.selectedYear - 1);
  const growth =
    prevYear.totals.total > 0 ? calcGrowth(prevYear.totals.total, financialData.totals.total) : 0;

  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-0">
        <PageHeader
          title="Finanzübersicht"
          subtitle={`Einnahmen & Aufwand — Kivitendo Buchhaltung ${FINANCIAL_YEAR_RANGE}`}
          badge="Quelldaten aus Buchhaltung"
        />
        <div className="shrink-0 pt-1">
          <ShareButton />
        </div>
      </div>

      <WhyThisMatters
        purpose="Transparente Finanzdaten zeigen unsere wirtschaftliche Entwicklung und Herausforderungen."
        connection="Zahlen erklären WARUM wir Stiftungsgelder brauchen — und warum Transformation jetzt nötig ist, nicht irgendwann."
      />

      {/* Revenue decline narrative */}
      <Card className="mb-6 border-l-4 border-l-warning bg-warning/10">
        <h3 className="heading-item mb-2">Warum jetzt? Die Ausgangslage ehrlich</h3>
        <div className="text-sm text-text-secondary space-y-2">
          <p>
            Unsere Einnahmen sind von <strong>{formatCHF(PEAK_REVENUE)}</strong> ({PEAK_YEAR}) auf{' '}
            <strong>{formatCHF(CURRENT_YEAR_DATA.revenue)}</strong> ({CURRENT_YEAR_DATA.year})
            gefallen — ein Rückgang von über 50%. Der Haupttreiber: Verlust von B2B-Hosting-Kunden
            (Dienstleistungen von{' '}
            {formatCHF(Math.max(...COMPLETE_YEARS.map((y) => y.revenueDetail.dienstleistungen)))}{' '}
            auf {formatCHF(CURRENT_YEAR_DATA.revenueDetail.dienstleistungen)}).
          </p>
          <p>
            Das aktuelle Modell — abhängig von wenigen grossen Einzelkunden — ist{' '}
            <strong>fragil</strong>. Stiftungsgelder sind keine Wachstumsinvestition, sondern
            ermöglichen die <strong>Diversifizierung</strong>, die Revamp-IT zum langfristigen
            Überleben braucht.
          </p>
          <p className="text-sm text-text-muted">
            Alle Zahlen aus Kivitendo Buchhaltung. Vollständige P&L nur für{' '}
            {DATA_QUALITY.completeRange} verfügbar. Seit 2024 wurden keine Aufwände verbucht.
          </p>
        </div>
      </Card>

      <Card className="mb-6 bg-accent-muted border-l-4 border-primary">
        <p className="text-sm">
          <strong>Diese Seite zeigt:</strong> Einnahmen & Ausgaben (woher kommt das Geld?)
          <br />
          <strong>Impact ansehen:</strong>{' '}
          <SiteLink href="/wirkung" className="text-primary hover:underline font-medium">
            Wirkungsseite
          </SiteLink>{' '}
          zeigt, was wir mit dem Geld bewirken.
        </p>
      </Card>

      <Tabs tabs={TABS} defaultTab="overview">
        {(activeTab) => (
          <>
            {activeTab === 'overview' && <OverviewTab inspector={inspector} />}
            {activeTab === 'monthly' && (
              <MonthlyTab
                data={financialData}
                prevTotals={prevYear.totals}
                growth={growth}
                inspector={inspector}
              />
            )}
          </>
        )}
      </Tabs>

      <NumberInspector isOpen={inspector.isOpen} onClose={inspector.close} data={inspector.data} />
      <StoryBridge bridges={STORY_BRIDGES.finanzen} />
    </div>
  );
}

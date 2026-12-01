import type { Metadata } from 'next';
import SiteLink from '@/components/layout/SiteLink';
import PageHeader from '@/components/layout/PageHeader';
import ContentNotPublished from '@/components/layout/ContentNotPublished';
import { getTenant } from '@/lib/tenant/resolve';
import { ownsCodeContent } from '@/lib/content/page-content';
import Card, { CardHeader, CardTitle } from '@/components/ui/Card';
import Callout from '@/components/ui/Callout';
import Badge from '@/components/ui/Badge';
import MetricGrid from '@/components/metrics/MetricGrid';
import Table from '@/components/ui/Table';
import {
  Checklist,
  TimeBadge,
  TriageSection,
  RefurbishmentStepsSection,
  WarehouseSection,
} from './components';
import {
  PROCESS_STEPS,
  INTAKE_CHECKLIST,
  INTAKE_FIELDS,
  DATA_WIPE_OPTIONS,
  QA_TESTS,
  QA_COSMETIC,
  TIME_DATA,
  TOOLS,
  type IntakeField,
  type TimeRow,
} from './data';
import WhyThisMatters from '@/components/layout/WhyThisMatters';
import StoryBridge from '@/components/layout/StoryBridge';
import { NumberWithSource } from '@/components/data/NumberWithSource';
import { STORY_BRIDGES } from '@/lib/config/story-bridges';

export const metadata: Metadata = {
  title: 'Operations & Prozesse',
  description: 'Refurbishment-Prozess, Standard Operating Procedures und Qualitätskontrolle',
};

export default async function OperationsPage() {
  const tenant = await getTenant();

  // This page is one organisation's own material. Rendering it for another
  // tenant presented those facts as theirs; see lib/content/page-content.ts.
  if (!(await ownsCodeContent('operations'))) {
    return (
      <>
        <PageHeader
          title="Operations & Prozesse"
          subtitle={`Operations & Prozesse von ${tenant.name}`}
        />
        <ContentNotPublished
          page="Operations & Prozesse"
          tenantName={tenant.name}
          describes="Hier erscheinen die dokumentierten Arbeitsabläufe der Organisation, sobald sie hinterlegt sind."
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Operations & Prozesse"
        subtitle="Refurbishment-Prozess, Standard Operating Procedures und Qualitätskontrolle"
      />

      <WhyThisMatters
        purpose="Standardisierter Refurbishment-Prozess garantiert Qualität, Effizienz und Skalierbarkeit."
        connection="Operations sind die Basis für Impact (Wirkung) und Kapazitätsplanung (Team)."
      />

      {/* Operative Kennzahlen */}
      <section className="mb-8">
        <h2 className="mb-4 heading-subsection">Operative Kennzahlen</h2>
        <MetricGrid columns={4}>
          <NumberWithSource numberKey="DEVICES_PER_MONTH_CURRENT" size="md" showLabel={true} />
          <NumberWithSource numberKey="TIME_PER_DEVICE" size="md" showLabel={true} />
          <NumberWithSource numberKey="STORAGE_DAYS_TARGET" size="md" showLabel={true} />
          <NumberWithSource numberKey="RECYCLING_RATE_TARGET" size="md" showLabel={true} />
        </MetricGrid>
        <p className="mt-2 text-sm text-text-muted">
          <Badge variant="estimated">KPI</Badge> Definiert in KMS Framework
          (C_Kennzahlen_und_Reporting)
        </p>
      </section>

      {/* Refurbishment-Prozess Übersicht */}
      <section className="mb-8">
        <h2 className="mb-4 heading-subsection">Refurbishment-Prozess Übersicht</h2>
        <Card>
          <CardHeader>
            <CardTitle className="text-center">Von Spende bis Verkauf</CardTitle>
          </CardHeader>
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-lg bg-surface-raised p-6">
            {PROCESS_STEPS.map((step, i) => (
              <div key={step.number} className="flex items-center gap-2">
                <div
                  className={`rounded-lg p-3 text-center shadow-sm ${
                    step.active ? 'bg-primary text-white' : 'bg-surface-base'
                  }`}
                >
                  <span className="block text-xl font-bold">{step.number}</span>
                  <span className="text-sm">{step.name}</span>
                </div>
                {i < PROCESS_STEPS.length - 1 && (
                  <span className="text-lg text-text-muted">&rarr;</span>
                )}
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* Step 1: Intake */}
      <section className="mb-8">
        <h2 className="mb-4 heading-subsection">1. Geräte-Intake</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Annahme-Prozess</CardTitle>
                <TimeBadge>5-10 Min/Gerät</TimeBadge>
              </div>
            </CardHeader>
            <p className="mb-3 text-sm text-text-muted">
              <strong>Wer:</strong> Empfangsmitarbeiter/in oder Werkstattleitung
            </p>
            <Checklist items={INTAKE_CHECKLIST} />
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Intake-Log Felder</CardTitle>
            </CardHeader>
            <Table<IntakeField>
              columns={[
                {
                  key: 'field',
                  header: 'Feld',
                  render: (r) => <span className="font-medium">{r.field}</span>,
                },
                { key: 'example', header: 'Beispiel' },
              ]}
              data={INTAKE_FIELDS}
              keyExtractor={(r) => r.field}
              compact
            />
          </Card>
        </div>
      </section>

      <TriageSection />

      {/* Step 3: Datenlöschung */}
      <section className="mb-8">
        <h2 className="mb-4 heading-subsection">3. Datenlöschung</h2>
        <Callout color="danger" className="mb-4">
          <strong>WICHTIG:</strong> Dieser Schritt ist OBLIGATORISCH für alle Geräte mit
          Festplatten!
        </Callout>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DATA_WIPE_OPTIONS.map((opt) => (
            <Card key={opt.title}>
              <CardHeader>
                <CardTitle>{opt.title}</CardTitle>
              </CardHeader>
              <p className="mb-3 text-sm text-text-muted">{opt.subtitle}</p>
              <Checklist items={opt.steps} />
              <div className="mt-3">
                <TimeBadge>{opt.duration}</TimeBadge>
              </div>
            </Card>
          ))}
        </div>
        <Card className="mt-4 bg-success/10">
          <h4 className="heading-detail">Dokumentation:</h4>
          <p className="mt-1 text-sm text-text-secondary">
            Lösch-Zertifikat ausdrucken und bei Gerät archivieren. Wichtig für Corporate Spender!
          </p>
        </Card>
      </section>

      <RefurbishmentStepsSection />

      {/* Step 7: QA */}
      <section className="mb-8">
        <h2 className="mb-4 heading-subsection">7. Qualitätskontrolle</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Finale Tests</CardTitle>
                <TimeBadge>10-15 Min</TimeBadge>
              </div>
            </CardHeader>
            <Checklist items={QA_TESTS} />
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Kosmetische Prüfung</CardTitle>
            </CardHeader>
            <Checklist items={QA_COSMETIC} />
            <h4 className="heading-detail mb-2 mt-4">Dokumentation:</h4>
            <div className="space-y-2 text-sm">
              {[
                'QA-Status → Pass / Fail',
                'QA-Datum → [Datum]',
                'QA-Techniker → [Name]',
                'Bemerkungen → [Notizen]',
              ].map((item) => (
                <div
                  key={item}
                  className="flex justify-between rounded bg-surface-raised px-3 py-2"
                >
                  <span className="text-text-muted">{item.split(' → ')[0]}</span>
                  <span>{item.split(' → ')[1]}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm font-medium text-danger">
              Bei FAIL: Zurück zu entsprechendem Schritt, Problem beheben, erneut testen.
            </p>
          </Card>
        </div>
      </section>

      {/* Step 8: Pricing & Listing */}
      <section className="mb-8">
        <h2 className="mb-4 heading-subsection">8. Pricing & Listing</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Preisbestimmung</CardTitle>
            </CardHeader>
            <p className="mb-3 text-sm text-text-muted">
              Basierend auf unserem{' '}
              <SiteLink href="/preismodell">Solidarischen 4-Stufen-Preismodell</SiteLink>
            </p>
            <h4 className="heading-detail mb-2">Faktoren:</h4>
            <ul className="list-disc space-y-1 pl-5 text-sm text-text-secondary">
              <li>Alter des Geräts</li>
              <li>CPU-Performance</li>
              <li>RAM-Grösse</li>
              <li>SSD vs. HDD</li>
              <li>Display-Qualität</li>
              <li>Zustand</li>
            </ul>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Webshop-Listing</CardTitle>
                <TimeBadge>15-20 Min</TimeBadge>
              </div>
            </CardHeader>
            <Checklist
              items={[
                'Fotos machen (min. 3: Front, Keyboard, Anschlüsse)',
                'Specs auflisten (CPU, RAM, Storage, Display)',
                'Beschreibung schreiben (Template)',
                'Preis festlegen (Normal + andere Stufen)',
                'In Webshop hochladen',
              ]}
            />
          </Card>
        </div>
      </section>

      {/* Zeitaufwand-Übersicht */}
      <section className="mb-8">
        <h2 className="mb-4 heading-subsection">Zeitaufwand-Übersicht</h2>
        <Card>
          <Table<TimeRow>
            columns={[
              { key: 'step', header: 'Schritt' },
              { key: 'duration', header: 'Dauer (Durchschnitt)' },
              {
                key: 'type',
                header: 'Art',
                render: (r) => (
                  <span className={r.type === 'Passiv' ? 'text-text-muted' : ''}>{r.type}</span>
                ),
              },
            ]}
            data={TIME_DATA}
            keyExtractor={(r) => r.step}
            compact
          />
          {/* Summary row */}
          <div className="mt-2 flex justify-between rounded bg-surface-raised px-3 py-3 text-sm font-bold">
            <span>TOTAL (aktiv)</span>
            <span>~2-3 Stunden</span>
          </div>
          <p className="mt-3 text-sm text-text-muted">
            <Badge variant="derived">SOP</Badge> Standard_Operating_Procedure.md, Version 1.0
          </p>
        </Card>
      </section>

      {/* Werkzeuge & Materialien */}
      <section className="mb-8">
        <h2 className="mb-4 heading-subsection">Werkzeuge & Materialien</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => (
            <Card key={tool.title} className="border-l-4 border-l-primary">
              <h4 className="heading-item mb-3">
                {tool.icon} {tool.title}
              </h4>
              <ul className="list-disc space-y-1 pl-5 text-sm text-text-secondary">
                {tool.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </section>

      <WarehouseSection />

      <StoryBridge bridges={STORY_BRIDGES.operations} />
    </>
  );
}

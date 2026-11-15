import { DictationField } from '@bitbaum/chatkit/react';
import { useId } from 'react';
import { FORM_INPUT_CLASS, FORM_LABEL_CLASS, FORM_GRID_2COL_CLASS } from '@/lib/utils/form-classes';
import type { ApplicationStatusId } from '@/lib/config/application-statuses';
import { DateInput } from '@/components/ui/date-input';

type ApplicationDateField = 'contactDate' | 'submissionDate' | 'decisionExpected' | 'decisionDate';
type ApplicationOutcomeField = 'successFactors' | 'rejectionReason';

interface ApplicationDateFieldsProps {
  contactDate: string;
  submissionDate: string;
  decisionExpected: string;
  decisionDate: string;
  onChange: (field: ApplicationDateField, value: string) => void;
}

export function ApplicationDateFields({
  contactDate,
  submissionDate,
  decisionExpected,
  decisionDate,
  onChange,
}: ApplicationDateFieldsProps) {
  const id = useId();
  return (
    <div className={FORM_GRID_2COL_CLASS}>
      <div>
        <label htmlFor={`${id}-contact-date`} className={FORM_LABEL_CLASS}>
          Kontaktdatum
        </label>
        <DateInput
          id={`${id}-contact-date`}
          type="date"
          value={contactDate}
          onChange={(e) => onChange('contactDate', e.target.value)}
          className={FORM_INPUT_CLASS}
        />
      </div>
      <div>
        <label htmlFor={`${id}-submission-date`} className={FORM_LABEL_CLASS}>
          Eingereicht am
        </label>
        <DateInput
          id={`${id}-submission-date`}
          type="date"
          value={submissionDate}
          onChange={(e) => onChange('submissionDate', e.target.value)}
          className={FORM_INPUT_CLASS}
        />
      </div>
      <div>
        <label htmlFor={`${id}-decision-expected`} className={FORM_LABEL_CLASS}>
          Entscheidung erwartet
        </label>
        <DateInput
          id={`${id}-decision-expected`}
          type="date"
          value={decisionExpected}
          onChange={(e) => onChange('decisionExpected', e.target.value)}
          className={FORM_INPUT_CLASS}
        />
      </div>
      <div>
        <label htmlFor={`${id}-decision-date`} className={FORM_LABEL_CLASS}>
          Entscheidung erhalten
        </label>
        <DateInput
          id={`${id}-decision-date`}
          type="date"
          value={decisionDate}
          onChange={(e) => onChange('decisionDate', e.target.value)}
          className={FORM_INPUT_CLASS}
        />
      </div>
    </div>
  );
}

interface ApplicationOutcomeFieldsProps {
  status: ApplicationStatusId;
  successFactors: string;
  rejectionReason: string;
  onChange: (field: ApplicationOutcomeField, value: string) => void;
  rows?: number;
}

export function ApplicationOutcomeFields({
  status,
  successFactors,
  rejectionReason,
  onChange,
  rows = 2,
}: ApplicationOutcomeFieldsProps) {
  const id = useId();
  return (
    <>
      {status === 'accepted' && (
        <div>
          <DictationField
            id={`${id}-success-factors`}
            label="Erfolgsfaktoren"
            value={successFactors}
            onValueChange={(v) => onChange('successFactors', v)}
            rows={rows}
            placeholder="Was hat zum Erfolg beigetragen?"
          />
        </div>
      )}
      {status === 'rejected' && (
        <div>
          <DictationField
            id={`${id}-rejection-reason`}
            label="Ablehnungsgrund"
            value={rejectionReason}
            onValueChange={(v) => onChange('rejectionReason', v)}
            rows={rows}
            placeholder="Warum wurde das Gesuch abgelehnt?"
          />
        </div>
      )}
    </>
  );
}

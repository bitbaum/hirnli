import Callout from '@/components/ui/Callout';
import { legalStanding, TAX_EXEMPTION_SOURCE } from '@/lib/domain/legal-standing';
import type { Tenant } from '@/lib/tenant/profile';

/**
 * Shown wherever funders are listed, while the organisation has no legal
 * entity: what is closed until there is one, why, and what one would open.
 */
export function LegalStandingNotice({
  tenant,
  only,
  className = 'mb-6',
}: {
  tenant: Pick<Tenant, 'name' | 'hasLegalEntity' | 'taxExemption'>;
  /** Show one kind of funding only, on a page that lists that kind. */
  only?: 'tax-exempt-grants' | 'public-programmes' | 'equity';
  className?: string;
}) {
  const standing = legalStanding(tenant);
  if (standing.hasEntity) return null;
  const closed = only ? standing.closed.filter((c) => c.door === only) : standing.closed;

  return (
    <Callout color="warning" className={className}>
      <p className="font-semibold">{tenant.name} hat noch keinen Rechtsträger.</p>
      <p className="mt-1">Solange das so ist, bleibt verschlossen:</p>
      <ul className="mt-1 list-disc pl-5">
        {closed.map((c) => (
          <li key={c.door}>
            <strong>{c.label}.</strong> {c.why}
            {c.door === 'tax-exempt-grants' ? (
              <>
                {' '}
                (
                <a href={TAX_EXEMPTION_SOURCE.url} className="underline" rel="noreferrer">
                  {TAX_EXEMPTION_SOURCE.label}
                </a>
                )
              </>
            ) : null}
          </li>
        ))}
      </ul>
      {only === 'tax-exempt-grants' || !only ? (
        <p className="mt-2">
          Ob eine einzelne Stiftung einen Rechtsträger oder eine Steuerbefreiung verlangt, steht in
          ihren Richtlinien. Die Listen hier sind bis dahin Leselisten.
        </p>
      ) : null}
      <p className="mt-2">Ein Rechtsträger würde möglich machen:</p>
      <ul className="mt-1 list-disc pl-5">
        {standing.unlocks.map((u) => (
          <li key={u}>{u}</li>
        ))}
      </ul>
    </Callout>
  );
}

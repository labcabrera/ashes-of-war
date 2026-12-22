/**
 * CompanySlots - how a company covers the slots of its type. It warns but never blocks.
 */
import { Chip, Stack, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { companiesById } from '../../data/catalogue';
import { checkCompany, type SlotCheck } from '../../domain/army/company';
import type { Army, ArmyNode } from '../../domain/army/types';

const colours: Record<SlotCheck['status'], 'warning' | 'default' | 'error'> = {
  missing: 'warning',
  ok: 'default',
  exceeded: 'error',
};
const tooltips = { missing: 'army.company.missing', ok: 'army.company.ok', exceeded: 'army.company.exceededSlot' };

export default function CompanySlots({ army, company }: { army: Army; company: ArmyNode }) {
  const { t } = useTranslation();
  const type = companiesById.get(company.companyTypeId ?? '');
  if (!type) return null;

  return (
    <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap' }} aria-label={type.name}>
      {checkCompany(army, company.id, type).map(({ id, count, min, max, status }) => (
        <Tooltip key={id} title={t(tooltips[status], { min, max })}>
          <Chip
            size="small"
            variant="outlined"
            color={colours[status]}
            label={`${t(`companies.catalogue.${type.id}.slots.${id}`)}: ${count}/${count < min ? min : max}`}
          />
        </Tooltip>
      ))}
    </Stack>
  );
}

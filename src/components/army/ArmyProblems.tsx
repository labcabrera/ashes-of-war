/**
 * ArmyProblems - what is missing or wrong in the companies of a list, with links to each slot.
 */
import { Alert, Box, Link } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { catalogue } from '../../data/catalogue';
import { armyProblems } from '../../domain/army/company';
import type { Army } from '../../domain/army/types';
import { companyName, positionName, problemText, slotAnchor } from './companyText';

function goTo(anchor: string) {
  const slot = document.getElementById(anchor);
  slot?.scrollIntoView({ block: 'center' });
  slot?.querySelector('button')?.focus({ preventScroll: true });
}

export default function ArmyProblems({ army }: { army: Army }) {
  const { t } = useTranslation();
  const problems = armyProblems(army, catalogue);
  const missing = problems.filter(({ reason }) => reason === 'missing');
  const misfits = problems.filter(({ reason }) => reason !== 'missing');

  if (problems.length === 0 && army.nodes.some(({ companyTypeId }) => companyTypeId)) {
    return <Alert severity="success" sx={{ mt: 2 }}>{t('army.problems.none')}</Alert>;
  }

  return (
    <>
      {[missing, misfits].map((group, index) => group.length > 0 && (
        <Alert key={index} severity={index === 0 ? 'error' : 'warning'} sx={{ mt: 2 }}>
          {t(index === 0 ? 'army.problems.missingCount' : 'army.problems.misfitCount', { count: group.length })}
          <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2.5, maxHeight: 180, overflowY: 'auto' }}>
            {group.map((problem) => {
              const { company, type, path, position } = problem;
              const anchor = slotAnchor(position);
              const place = [
                companyName(company, t),
                ...[...path, position].map((item) => positionName(type.id, item, t)),
              ].join(' › ');
              return (
                <li key={anchor}>
                  <Link component="button" type="button" color="inherit" sx={{ textAlign: 'left' }} onClick={() => goTo(anchor)}>
                    {index === 0 ? place : `${place}: ${problemText(problem, t)}`}
                  </Link>
                </li>
              );
            })}
          </Box>
        </Alert>
      ))}
    </>
  );
}

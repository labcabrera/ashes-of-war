/**
 * UnitRoster - the units of both sides in lists, which also choose them without a pointer.
 */
import { Box, List, ListItemButton, ListSubheader, Paper, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { battleRules } from '../../data/battle';
import { profileOf } from '../../domain/battle/field';
import type { Battle, Side } from '../../domain/battle/types';
import { sideName, stateTexts, unitName } from '../../utils/battleText';
import NatoSymbol from '../symbols/NatoSymbol';
import PendingIcon from './PendingIcon';

interface Props {
  battle: Battle;
  selectedId?: string;
  pending?: ReadonlySet<string>;
  onSelect: (id: string) => void;
  /** Takes all the height of its place, instead of its own. */
  isTall?: boolean;
}

export default function UnitRoster({ battle, selectedId, pending, onSelect, isTall }: Props) {
  const { t } = useTranslation();
  const sides: Side[] = battle.active === 0 ? [0, 1] : [1, 0];
  return (
    <Paper component="section" aria-label={t('battle.units.title')} sx={{ p: 0, ...(isTall && { height: '100%', display: 'flex', flexDirection: 'column' }) }}>
      <Typography variant="h5" component="h2" sx={{ px: 2, pt: 2, pb: 1 }}>{t('battle.units.title')}</Typography>
      <Box sx={{ ...(!isTall && { maxHeight: 340 }), overflowY: 'auto' }}>
        {sides.map((side) => (
          <List
            key={side}
            dense
            component="div"
            aria-label={sideName(battle, side, t)}
            subheader={<ListSubheader component="div" sx={{ bgcolor: 'background.paper', lineHeight: 2.2, color: 'secondary.main' }}>{sideName(battle, side, t)}</ListSubheader>}
          >
            {battle.units.filter((unit) => unit.side === side).map((unit) => (
              <ListItemButton
                key={unit.id}
                component="button"
                aria-pressed={unit.id === selectedId}
                selected={unit.id === selectedId}
                onClick={() => onSelect(unit.id)}
                sx={{ width: '100%', font: 'inherit', textAlign: 'left', gap: 1.25, ...(unit.status !== 'ready' && { color: 'text.secondary' }) }}
              >
                <NatoSymbol symbol={profileOf(unit, battleRules).type} width={30} />
                <Box component="span" sx={{ minWidth: 0 }}>
                  <Typography component="span" sx={{ display: 'block', fontWeight: 600, overflowWrap: 'anywhere' }}>
                    {unitName(unit)}
                    {pending?.has(unit.id) && (
                      <Box component="svg" viewBox="0 0 24 24" aria-hidden sx={{ width: 16, height: 16, ml: 0.75, verticalAlign: '-2px' }}><PendingIcon phase={battle.phase} /></Box>
                    )}
                  </Typography>
                  <Typography component="span" variant="body2" color="text.secondary" sx={{ display: 'block' }}>
                    {[...stateTexts(unit, battle, t), ...(pending?.has(unit.id) ? [t('battle.units.pending')] : [])].join('. ')}
                  </Typography>
                </Box>
              </ListItemButton>
            ))}
          </List>
        ))}
      </Box>
    </Paper>
  );
}

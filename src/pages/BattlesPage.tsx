/**
 * BattlesPage - battles in progress and preparation of a new one.
 */
import { Alert, Box, Button, Card, Stack, Typography, useMediaQuery } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import BattleNotices from '../components/battle/BattleNotices';
import BattleSetup from '../components/battle/BattleSetup';
import ConfirmDialog from '../components/common/ConfirmDialog';
import PageHeading from '../components/common/PageHeading';
import PageLink from '../components/common/PageLink';
import { battleRules } from '../data/battle';
import { pointsOf, turnsOf } from '../domain/battle/objectives';
import { computerOf, computerSideOf } from '../domain/battle/players';
import { roundOf } from '../domain/battle/orders';
import type { Battle } from '../domain/battle/types';
import { useArmyList } from '../hooks/useArmyList';
import { useBattles } from '../hooks/useBattles';
import { useMaps } from '../hooks/useMaps';

export default function BattlesPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isLarge = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const battles = useBattles();
  const { armies } = useArmyList();
  const { maps } = useMaps();
  const [deleting, setDeleting] = useState<Battle>();

  const nameOf = ({ forces: [a, b] }: Battle) => t('battle.versus', { a: a.name, b: b.name });
  const stateOf = (battle: Battle) => {
    const phase = t(`battle.phase.${battle.phase}`);
    const isPlaying = battle.playerTurn > 0 && battle.phase !== 'finished';
    return isPlaying ? `${t('battle.turnOf', { turn: roundOf(battle), total: turnsOf(battle, battleRules) })}, ${phase.toLowerCase()}` : phase;
  };
  const opponentOf = (battle: Battle) => {
    const side = computerSideOf(battle);
    const computer = side !== undefined && computerOf(battle, side);
    return computer ? t('battle.computer.against', { level: t(`battle.computer.levels.${computer.level}`) }) : undefined;
  };
  const sorted = [...battles.battles].sort((a, b) => b.savedAt.localeCompare(a.savedAt));

  return (
    <Box sx={{ maxWidth: 1360 }}>
      <PageHeading title={t('battle.title')} intro={t('battle.intro')} />
      <BattleNotices battles={battles} />

      <Typography variant="h2" sx={{ mb: 2 }}>{t('battle.inProgress')}</Typography>
      {sorted.length === 0 && <Typography color="text.secondary" sx={{ mb: 4 }}>{t('battle.none')}</Typography>}
      <Stack spacing={1.5} sx={{ mb: 4 }}>
        {sorted.map((battle) => (
          <Card key={battle.id} component="article" aria-label={nameOf(battle)} sx={{ p: 2, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
              <Typography variant="h5" component="h3" sx={{ overflowWrap: 'anywhere' }}>{nameOf(battle)}</Typography>
              <Typography variant="body2" color="text.secondary">
                {[battle.map.name, opponentOf(battle), stateOf(battle), battle.objectives && battle.playerTurn > 0 && t('battle.score.open', { a: pointsOf(battle)[0], b: pointsOf(battle)[1] }), new Date(battle.savedAt).toLocaleDateString(i18n.resolvedLanguage)].filter(Boolean).join(' · ')}
              </Typography>
            </Box>
            <Button variant="outlined" component={PageLink} to={`/battles/${battle.id}`}>
              {t(isLarge && battle.phase !== 'finished' ? 'battle.continue' : 'battle.view')}
            </Button>
            <Button color="error" onClick={() => setDeleting(battle)}>{t('battle.delete')}</Button>
          </Card>
        ))}
      </Stack>

      {!battles.isBlocked && (
        <>
          <Typography variant="h2" sx={{ mb: 2 }}>{t('battle.setup.title')}</Typography>
          {isLarge || armies.length === 0 ? (
            <BattleSetup
              armies={armies}
              maps={maps}
              onStart={(battle) => {
                // Another page would not find it if it could not be saved.
                if (battles.addBattle(battle)) navigate(`/battles/${battle.id}`, { viewTransition: true });
              }}
            />
          ) : (
            <Alert severity="info">{t('battle.smallSetup')}</Alert>
          )}
        </>
      )}

      {deleting && (
        <ConfirmDialog
          title={t('battle.deleteTitle')}
          text={t('battle.deleteText', { name: nameOf(deleting) })}
          confirmLabel={t('battle.delete')}
          onConfirm={() => battles.deleteBattle(deleting.id)}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </Box>
  );
}

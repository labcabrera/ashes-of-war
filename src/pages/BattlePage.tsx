/**
 * BattlePage - a battle: played on large screens, and only shown on small ones.
 */
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Alert, Box, Button, Typography, useMediaQuery } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import BattleGame from '../components/battle/BattleGame';
import BattleNotices from '../components/battle/BattleNotices';
import BattleResultPanel from '../components/battle/BattleResultPanel';
import PageHeading from '../components/common/PageHeading';
import PageLink from '../components/common/PageLink';
import { ruleset } from '../data/catalogue';
import { useBattles } from '../hooks/useBattles';
import { usePageTitle } from '../hooks/usePageTitle';

const HIDDEN = { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' };

export default function BattlePage() {
  const { battleId } = useParams();
  const { t } = useTranslation();
  const isLarge = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const battles = useBattles();
  const [isNoticeClosed, setIsNoticeClosed] = useState(false);
  const battle = battles.battles.find(({ id }) => id === battleId);

  const [a, b] = battle?.forces ?? [];
  const title = battle ? t('battle.versus', { a: a?.name, b: b?.name }) : t('battle.notFound');
  usePageTitle(title);

  const back = <Button component={PageLink} to="/battles" startIcon={<ArrowBackIcon />} sx={{ mb: 1 }}>{t('battle.back')}</Button>;
  if (!battle) {
    return (
      <Box>
        {back}
        <BattleNotices battles={battles} />
        <PageHeading title={title} intro={t('battle.notFoundHint')} />
      </Box>
    );
  }
  return (
    <Box {...(isLarge && { 'data-fills-window': true, sx: { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' } })}>
      {/* The name takes no room on the screen: it is only read aloud. */}
      <Typography variant="h1" sx={HIDDEN}>{title}</Typography>
      {battle.phase === 'finished' && <Box>{back}</Box>}
      <BattleNotices battles={battles} />
      {battle.rulesetVersion !== ruleset.version && !isNoticeClosed && <Alert severity="info" onClose={() => setIsNoticeClosed(true)} sx={isLarge ? undefined : { mb: 2 }}>{t('battle.rulesChanged')}</Alert>}
      {!isLarge && battle.phase !== 'finished' && <Alert severity="info" sx={{ mb: 2 }}>{t('battle.smallScreen')}</Alert>}
      {battle.result && <BattleResultPanel battle={battle} result={battle.result} />}
      <BattleGame key={battle.id} battle={battle} onChange={battles.saveBattle} isPlayable={isLarge} />
    </Box>
  );
}

/**
 * BattlePage - a battle: played on large screens, and only shown on small ones.
 */
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Alert, Box, Button, useMediaQuery } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import BattleGame from '../components/battle/BattleGame';
import BattleNotices from '../components/battle/BattleNotices';
import BattleResultPanel from '../components/battle/BattleResultPanel';
import PageHeading from '../components/common/PageHeading';
import PageLink from '../components/common/PageLink';
import { ruleset } from '../data/catalogue';
import { useBattles } from '../hooks/useBattles';

export default function BattlePage() {
  const { battleId } = useParams();
  const { t } = useTranslation();
  const isLarge = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const battles = useBattles();
  const battle = battles.battles.find(({ id }) => id === battleId);

  const back = <Button component={PageLink} to="/battles" startIcon={<ArrowBackIcon />} sx={{ mb: 1 }}>{t('battle.back')}</Button>;
  if (!battle) {
    return (
      <Box>
        {back}
        <BattleNotices battles={battles} />
        <PageHeading title={t('battle.notFound')} intro={t('battle.notFoundHint')} />
      </Box>
    );
  }
  const [a, b] = battle.forces;
  return (
    <Box>
      {back}
      <PageHeading title={t('battle.versus', { a: a.name, b: b.name })} intro={battle.map.name} />
      <BattleNotices battles={battles} />
      {battle.rulesetVersion !== ruleset.version && <Alert severity="info" sx={{ mb: 2 }}>{t('battle.rulesChanged')}</Alert>}
      {!isLarge && battle.phase !== 'finished' && <Alert severity="info" sx={{ mb: 2 }}>{t('battle.smallScreen')}</Alert>}
      {battle.result && <BattleResultPanel battle={battle} result={battle.result} />}
      <BattleGame key={battle.id} battle={battle} onChange={battles.saveBattle} isPlayable={isLarge} />
    </Box>
  );
}

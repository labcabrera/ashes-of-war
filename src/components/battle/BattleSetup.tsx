/**
 * BattleSetup - chooses the map and the two lists of a new battle.
 */
import { Alert, Box, Button, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { v4 as uuidv4 } from 'uuid';
import { battleValues } from '../../data/battle';
import { companiesById, ruleset, unitsById } from '../../data/catalogue';
import { presetMaps } from '../../data/maps';
import { objectiveLayouts } from '../../data/objectives';
import type { Army } from '../../domain/army/types';
import { createBattle, muster } from '../../domain/battle/force';
import { LEVELS, type Level } from '../../domain/battle/opponent/types';
import { placeLayout } from '../../domain/battle/objectives';
import type { Battle, Side } from '../../domain/battle/types';
import type { BattleMap } from '../../domain/map/types';
import PageLink from '../common/PageLink';
import MapDrawing from '../maps/MapDrawing';
import ObjectiveMarks from './ObjectiveMarks';

/** Above this difference of points, the preparation warns. */
const EVEN_SHARE = 0.1;
const CATALOGUE = { units: unitsById, companies: companiesById };

interface Props {
  armies: Army[];
  maps: BattleMap[];
  onStart: (battle: Battle) => void;
}

export default function BattleSetup({ armies, maps, onStart }: Props) {
  const { t } = useTranslation();
  const allMaps = useMemo<BattleMap[]>(
    () => [...presetMaps.map((map) => ({ ...map, name: t(`maps.presets.${map.id}.name`), savedAt: '' })), ...maps],
    [maps, t],
  );
  const [mapId, setMapId] = useState(presetMaps[0]!.id);
  const [layoutId, setLayoutId] = useState(objectiveLayouts[0]!.id);
  const [turns, setTurns] = useState(battleValues.turns);
  /** The computer plays one side at most. */
  const [computer, setComputer] = useState<{ side: Side; level: Level }>();
  const [armyIds, setArmyIds] = useState<[string, string]>(['', '']);

  if (armies.length === 0) {
    return (
      <Alert severity="info" action={<Button color="inherit" size="small" component={PageLink} to="/army-builder">{t('battle.setup.toBuilder')}</Button>}>
        {t('battle.setup.noLists')}
      </Alert>
    );
  }

  const map = allMaps.find(({ id }) => id === mapId) ?? allMaps[0]!;
  const layout = objectiveLayouts.find(({ id }) => id === layoutId) ?? objectiveLayouts[0]!;
  const chosen = armyIds.map((armyId) => armies.find(({ id }) => id === armyId));
  const musters = chosen.map((army) => army && muster(army, CATALOGUE));
  const [costA = 0, costB = 0] = musters.map((force) => force?.cost);
  const isReady = musters.every((force) => force && force.units.length > 0);
  const isUneven = isReady && Math.abs(costA - costB) > EVEN_SHARE * Math.max(costA, costB);

  const levelOf = (side: Side) => (computer?.side === side ? computer.level : undefined);

  const start = () => {
    const [seed = 1] = crypto.getRandomValues(new Uint32Array(1));
    onStart(createBattle({
      id: uuidv4(),
      map,
      layout,
      turns,
      armies: chosen as [Army, Army],
      computers: [levelOf(0), levelOf(1)],
      dice: seed,
      rulesetVersion: ruleset.version,
    }, CATALOGUE));
  };

  return (
    <Paper sx={{ p: 2.5, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 340px', gap: 3 }}>
      <Stack spacing={2.5}>
        <TextField select label={t('battle.setup.map')} value={map.id} onChange={(event) => setMapId(event.target.value)}>
          {allMaps.map(({ id, name }) => <MenuItem key={id} value={id}>{name}</MenuItem>)}
        </TextField>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <TextField select label={t('battle.setup.layout')} value={layout.id} onChange={(event) => setLayoutId(event.target.value)}>
            {objectiveLayouts.map(({ id }) => <MenuItem key={id} value={id}>{t(`battle.objectives.layouts.${id}`)}</MenuItem>)}
          </TextField>
          <TextField select label={t('battle.setup.turns')} value={turns} onChange={(event) => setTurns(Number(event.target.value))}>
            {battleValues.turnOptions.map((count) => <MenuItem key={count} value={count}>{t('battle.setup.turnsOption', { count })}</MenuItem>)}
          </TextField>
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          {([0, 1] as const).map((side) => {
            const force = musters[side];
            return (
              <Box key={side} sx={{ minWidth: 0 }}>
                <TextField
                  select
                  fullWidth
                  label={t(`battle.setup.list${side}`)}
                  value={chosen[side]?.id ?? ''}
                  onChange={(event) => setArmyIds(side === 0 ? [event.target.value, armyIds[1]] : [armyIds[0], event.target.value])}
                >
                  {armies.map(({ id, name }) => <MenuItem key={id} value={id}>{name}</MenuItem>)}
                </TextField>
                <TextField
                  select
                  fullWidth
                  label={t(`battle.setup.player${side}`)}
                  value={levelOf(side) ?? 'person'}
                  onChange={({ target: { value } }) => {
                    const level = LEVELS.find((option) => option === value);
                    if (level) setComputer({ side, level });
                    else if (computer?.side === side) setComputer(undefined);
                  }}
                  sx={{ mt: 2 }}
                >
                  <MenuItem value="person">{t('battle.setup.person')}</MenuItem>
                  {LEVELS.map((level) => <MenuItem key={level} value={level}>{t('battle.computer.withLevel', { level: t(`battle.computer.levels.${level}`) })}</MenuItem>)}
                </TextField>
                {force && (
                  <Box sx={{ mt: 1 }}>
                    <Typography>{t('battle.setup.points', { cost: force.cost, units: force.units.length })}</Typography>
                    {force.units.length === 0 && <Alert severity="warning" sx={{ mt: 1 }}>{t('battle.setup.empty')}</Alert>}
                    {force.leftOut.length > 0 && (
                      <Alert severity="info" sx={{ mt: 1 }}>
                        {t('battle.setup.leftOut')}
                        <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                          {force.leftOut.map(({ unitId, count, reason }) => (
                            <li key={unitId}>{`${count} × ${unitsById.get(unitId)?.name ?? unitId}: ${t(`battle.setup.reasons.${reason}`)}`}</li>
                          ))}
                        </Box>
                      </Alert>
                    )}
                  </Box>
                )}
              </Box>
            );
          })}
        </Box>
        {isUneven && <Alert severity="warning">{t('battle.setup.uneven')}</Alert>}
        <Box>
          <Button variant="contained" disabled={!isReady} onClick={start}>{t('battle.setup.start')}</Button>
        </Box>
      </Stack>
      <Box sx={{ alignSelf: 'start', bgcolor: 'background.default', p: 1, '& svg': { display: 'block', width: '100%', height: 'auto' } }}>
        <MapDrawing map={map} zoneNames={['1', '2']}>
          <ObjectiveMarks objectives={placeLayout(layout, map)} table={map} hasRange />
        </MapDrawing>
      </Box>
    </Paper>
  );
}

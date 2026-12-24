/**
 * ComputerControls - how the turn of the computer is followed: its speed, a pause, and one order at a time.
 */
import PauseIcon from '@mui/icons-material/Pause';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SkipNextIcon from '@mui/icons-material/SkipNext';
import { Box, Button, MenuItem, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useDisplaySettings } from '../../hooks/useDisplaySettings';
import { COMPUTER_SPEEDS, type ComputerSpeed } from '../../utils/computerSpeed';

interface Props {
  isPaused: boolean;
  onPause: () => void;
  onStep: () => void;
}

export default function ComputerControls({ isPaused, onPause, onStep }: Props) {
  const { t } = useTranslation();
  const { computerSpeed, setComputerSpeed } = useDisplaySettings();
  return (
    <Box role="group" aria-label={t('battle.computer.controls')} sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
      <TextField
        select
        size="small"
        label={t('battle.computer.speed')}
        value={computerSpeed}
        onChange={(event) => setComputerSpeed(event.target.value as ComputerSpeed)}
        sx={{ width: 110 }}
      >
        {COMPUTER_SPEEDS.map((speed) => <MenuItem key={speed} value={speed}>{t(`battle.computer.speeds.${speed}`)}</MenuItem>)}
      </TextField>
      <Button variant="outlined" startIcon={isPaused ? <PlayArrowIcon /> : <PauseIcon />} onClick={onPause}>
        {t(isPaused ? 'battle.computer.resume' : 'battle.computer.pause')}
      </Button>
      <Button variant="outlined" startIcon={<SkipNextIcon />} onClick={onStep}>{t('battle.computer.step')}</Button>
    </Box>
  );
}

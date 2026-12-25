/**
 * TableTools - buttons at one side of the table, and what they open over the other side: the units, the log and the keys.
 */
import AdjustIcon from '@mui/icons-material/Adjust';
import CloseIcon from '@mui/icons-material/Close';
import CropLandscapeIcon from '@mui/icons-material/CropLandscape';
import FlagIcon from '@mui/icons-material/Flag';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import HistoryIcon from '@mui/icons-material/History';
import LabelIcon from '@mui/icons-material/LabelOutlined';
import KeyboardIcon from '@mui/icons-material/KeyboardOutlined';
import PhotoIcon from '@mui/icons-material/PhotoOutlined';
import SkipNextIcon from '@mui/icons-material/SkipNext';
import SmartToyIcon from '@mui/icons-material/SmartToyOutlined';
import RadarIcon from '@mui/icons-material/Radar';
import TourIcon from '@mui/icons-material/TourOutlined';
import VisibilityIcon from '@mui/icons-material/VisibilityOutlined';
import UndoIcon from '@mui/icons-material/Undo';
import WifiTetheringIcon from '@mui/icons-material/WifiTethering';
import { Box, Divider, IconButton, Paper } from '@mui/material';
import type { ReactNode, RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { useDisplaySettings } from '../../hooks/useDisplaySettings';
import { CameraButtons, type MapCamera } from '../maps/MapFrame';

export type Drawer = 'units' | 'log' | 'keys';
export const DRAWER_WIDTH = 330;
/** Room of the buttons, with their distance to the edge. */
export const TOOLS_WIDTH = 60;
const ON = { bgcolor: 'secondary.main', color: 'secondary.contrastText', '&:hover': { bgcolor: 'secondary.light' } };

interface Props {
  zoom: number;
  camera: RefObject<MapCamera | null>;
  drawer?: Drawer;
  onDrawer: (drawer?: Drawer) => void;
  /** Without them, the battle is only looked at. */
  play?: { canUndo: boolean; onUndo: () => void; hasPending: boolean; onNextUnit: () => void };
  hasObjectives: boolean;
  onConcede?: () => void;
  /** Takes over the side of the computer, or gives it back. */
  handOver?: { isTaken: boolean; onChange: () => void };
}

export default function TableTools({ zoom, camera, drawer, onDrawer, play, hasObjectives, onConcede, handOver }: Props) {
  const { t } = useTranslation();
  const { battleView, setBattleView, hasUnitNames, setHasUnitNames, hasCommandAuras, setHasCommandAuras, hasObjectiveMarks, setHasObjectiveMarks, hasObjectiveRanges, setHasObjectiveRanges, hasSightZone, setHasSightZone, hasFiringArcs, setHasFiringArcs } = useDisplaySettings();
  const button = (label: string, icon: ReactNode, act: () => void, isDisabled = false) => (
    <IconButton aria-label={label} title={label} disabled={isDisabled} onClick={act}>{icon}</IconButton>
  );
  const toggle = (label: string, icon: ReactNode, isOn: boolean, change: (isOn: boolean) => void, isDisabled = false) => (
    <IconButton aria-label={label} title={label} aria-pressed={isOn} disabled={isDisabled} onClick={() => change(!isOn)} sx={isOn && !isDisabled ? ON : undefined}>{icon}</IconButton>
  );
  const opener = (name: Drawer, label: string, icon: ReactNode) => (
    <IconButton
      aria-label={label}
      title={label}
      aria-expanded={drawer === name}
      onClick={() => onDrawer(drawer === name ? undefined : name)}
      sx={drawer === name ? ON : undefined}
    >
      {icon}
    </IconButton>
  );
  const isPhotos = battleView === 'photos';
  return (
    <Paper
      role="group"
      aria-label={t('maps.editor.tools')}
      elevation={4}
      sx={{ position: 'absolute', zIndex: 2, top: 8, left: 8, maxHeight: 'calc(100% - 16px)', overflowY: 'auto', display: 'flex', flexDirection: 'column', p: 0.25, '& .MuiIconButton-root': { p: 0.9, borderRadius: 1 } }}
    >
      {play && button(t('battle.undo'), <UndoIcon />, play.onUndo, !play.canUndo)}
      {play && button(t('battle.units.next'), <SkipNextIcon />, play.onNextUnit, !play.hasPending)}
      {play && <Divider sx={{ my: 0.25 }} />}
      <CameraButtons zoom={zoom} camera={camera} />
      {button(t(isPhotos ? 'battle.unitView.symbols' : 'battle.unitView.photos'), isPhotos ? <CropLandscapeIcon /> : <PhotoIcon />, () => setBattleView(isPhotos ? 'symbols' : 'photos'))}
      {toggle(t('battle.unitView.names'), <LabelIcon />, hasUnitNames, setHasUnitNames)}
      {toggle(t('battle.unitView.auras'), <WifiTetheringIcon />, hasCommandAuras, setHasCommandAuras)}
      {toggle(t('battle.unitView.arcs'), <RadarIcon />, hasFiringArcs, setHasFiringArcs)}
      {toggle(t('battle.unitView.sight'), <VisibilityIcon />, hasSightZone, setHasSightZone)}
      {hasObjectives && toggle(t('battle.unitView.objectives'), <TourIcon />, hasObjectiveMarks, setHasObjectiveMarks)}
      {/* Without the objectives there is no range to show. */}
      {hasObjectives && toggle(t('battle.unitView.ranges'), <AdjustIcon />, hasObjectiveRanges, setHasObjectiveRanges, !hasObjectiveMarks)}
      <Divider sx={{ my: 0.25 }} />
      {opener('units', t('battle.units.title'), <FormatListBulletedIcon />)}
      {opener('log', t('battle.log.title'), <HistoryIcon />)}
      {onConcede && opener('keys', t('battle.help'), <KeyboardIcon />)}
      {(onConcede || handOver) && <Divider sx={{ my: 0.25 }} />}
      {handOver && toggle(t('battle.computer.takeOver'), <SmartToyIcon />, handOver.isTaken, handOver.onChange)}
      {onConcede && button(t('battle.concede'), <FlagIcon />, onConcede)}
    </Paper>
  );
}

/** What a button has opened. */
export function TableDrawer({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <Box sx={{ position: 'absolute', zIndex: 2, top: 8, right: 8, width: DRAWER_WIDTH, height: 'calc(100% - 16px)', pointerEvents: 'none', '& > *': { pointerEvents: 'auto' } }}>
      {children}
      <IconButton size="small" aria-label={t('common.close')} onClick={onClose} sx={{ position: 'absolute', top: 8, right: 8 }}><CloseIcon /></IconButton>
    </Box>
  );
}

/**
 * ZoomFrame - shows a drawing whole, or larger and with scroll.
 */
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import { Box, IconButton } from '@mui/material';
import { forwardRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

const ZOOMS = [1, 1.5, 2, 3, 4];

export function ZoomButtons({ zoom, onChange }: { zoom: number; onChange: (zoom: number) => void }) {
  const { t } = useTranslation();
  const index = ZOOMS.indexOf(zoom);
  const button = (label: string, target: number | undefined, icon: ReactNode) => (
    <IconButton aria-label={t(label)} title={t(label)} disabled={target === undefined} onClick={() => onChange(target ?? zoom)}>
      {icon}
    </IconButton>
  );
  return (
    <>
      {button('maps.editor.zoomOut', ZOOMS[index - 1], <ZoomOutIcon />)}
      {button('maps.editor.zoomIn', ZOOMS[index + 1], <ZoomInIcon />)}
    </>
  );
}

interface Props {
  zoom: number;
  /** Width of the drawing for each unit of height. */
  ratio: number;
  label: string;
  children: ReactNode;
}

/** It takes the focus, so that it can be moved with the keyboard. */
const ZoomFrame = forwardRef<HTMLDivElement, Props>(function ZoomFrame({ zoom, ratio, label, children }, ref) {
  return (
    <Box
      ref={ref}
      role="region"
      aria-label={label}
      tabIndex={0}
      sx={{
        overflow: 'auto',
        maxHeight: '76vh',
        '& [data-chosen]': { cursor: 'grab' },
        '& > svg': { display: 'block', mx: 'auto', width: `calc(min(100%, 74vh * ${ratio}) * ${zoom})`, height: 'auto' },
      }}
    >
      {children}
    </Box>
  );
});

export default ZoomFrame;

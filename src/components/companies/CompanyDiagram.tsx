/**
 * CompanyDiagram - the structure of a company as a tree of connected boxes. It is a nested list, so
 * its hierarchy also reaches screen readers. Used for company types and for the companies of a list.
 */
import { Box, ButtonBase, Stack, Typography } from '@mui/material';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Unit } from '../../domain/types';
import { slotStyles } from '../../theme';
import UnitImage from '../units/UnitImage';
import NatoSymbol, { type SymbolId } from '../symbols/NatoSymbol';

export interface DiagramItem {
  key: string;
  /** Id of the element, to link to it. */
  anchor?: string;
  title: string;
  details?: string;
  symbol?: SymbolId;
  symbolLabel?: string;
  mandatory: boolean;
  /** Unit in the slot. Its photograph is what tells a filled slot from an empty one. */
  unit?: Unit;
  /** Shown in the box, as an error or as a warning. */
  problem?: { severity: 'error' | 'warning'; text: string };
  onClick?: () => void;
  /** Controls next to the box, which cannot be inside its button. */
  actions?: ReactNode;
  /** Present, even if empty, in groups. */
  children?: DiagramItem[];
}

const LINE = '2px solid';
const lineColour = 'primary.main';

function DiagramBox({ item }: { item: DiagramItem }) {
  const { t } = useTranslation();
  const { title, details, symbol, symbolLabel, mandatory, problem, onClick, actions, anchor, unit } = item;
  const isMissing = problem?.severity === 'error';
  const text = (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', width: '100%', p: 1, pr: actions && !unit ? 4.5 : 1, textAlign: 'left', color: 'text.primary' }}>
      {symbol && !unit && <NatoSymbol symbol={symbol} width={36} label={symbolLabel} />}
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.2, overflowWrap: 'anywhere' }}>
          {title}
        </Typography>
        <Typography variant="caption" component="div" sx={{ lineHeight: 1.3 }}>
          {[t(mandatory ? 'companies.mandatory' : 'companies.optional'), details].filter(Boolean).join(' · ')}
        </Typography>
        {problem && (
          <Typography variant="caption" component="div" sx={{ display: 'flex', gap: 0.5, fontWeight: 700, lineHeight: 1.3 }}>
            {isMissing ? <ErrorOutlineIcon fontSize="inherit" /> : <WarningAmberIcon fontSize="inherit" />}
            {problem.text}
          </Typography>
        )}
      </Box>
    </Stack>
  );
  const content = (
    <Box sx={{ width: '100%' }}>
      {unit && (
        <Box sx={{ position: 'relative', height: 76, overflow: 'hidden', '& img': { transition: 'transform 0.3s ease' } }}>
          <UnitImage unit={unit} sx={{ height: '100%' }} />
          <Box sx={{ position: 'absolute', inset: 0, boxShadow: 'inset 0 -28px 24px -12px rgba(13,17,21,0.75)' }} />
          <Box sx={{ position: 'absolute', left: 6, bottom: 6, display: 'grid', p: 0.4, borderRadius: 0.5, bgcolor: 'rgba(13,17,21,0.8)' }}>
            {symbol && <NatoSymbol symbol={symbol} width={30} label={symbolLabel} />}
          </Box>
          <Typography
            variant="caption"
            sx={{ position: 'absolute', right: 6, bottom: 6, px: 0.75, borderRadius: 0.5, fontWeight: 700, bgcolor: 'rgba(13,17,21,0.8)' }}
          >
            {unit.cost} {t('units.sidebar.costUnit')}
          </Typography>
        </Box>
      )}
      {text}
    </Box>
  );

  return (
    <Box
      id={anchor}
      data-slot={mandatory ? 'mandatory' : 'optional'}
      sx={{
        ...slotStyles[isMissing ? 'missing' : mandatory ? 'mandatory' : 'optional'],
        position: 'relative',
        overflow: 'hidden',
        width: { xs: '100%', md: 200 },
        borderRadius: 1,
        scrollMarginTop: 96,
        '&:focus-within': { boxShadow: '0 0 0 2px #edf0ec' },
      }}
    >
      {onClick ? (
        <ButtonBase onClick={onClick} sx={{ width: '100%', color: 'text.primary', '&:hover': { bgcolor: 'action.hover' }, '&:hover img': { transform: 'scale(1.05)' } }}>
          {content}
        </ButtonBase>
      ) : (
        content
      )}
      {actions && (
        <Box sx={{ position: 'absolute', top: 4, right: 4, borderRadius: '50%', bgcolor: 'rgba(13,17,21,0.7)' }}>{actions}</Box>
      )}
    </Box>
  );
}

/** Boxes one below another, joined by a line on their left. On a phone it can continue to the next column. */
function Branch({ items, isTop = false, continues = false }: { items: DiagramItem[]; isTop?: boolean; continues?: boolean }) {
  if (items.length === 0) return null;
  return (
    <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, pl: isTop ? { xs: 2.5, md: 0 } : 2.5 }}>
      {items.map((item) => (
        <Box
          component="li"
          key={item.key}
          sx={{
            position: 'relative',
            pt: 1,
            // Vertical line down to the next box, and a short one to this box.
            '&::before, &::after': { content: '""', position: 'absolute', left: -12, borderColor: lineColour },
            '&::before': { top: 0, bottom: 0, borderLeft: LINE },
            '&:last-of-type::before': continues ? { bottom: { xs: 0, md: 'auto' }, height: { md: 32 } } : { bottom: 'auto', height: 32 },
            '&::after': { top: 32, width: 12, borderTop: LINE },
          }}
        >
          <DiagramBox item={item} />
          <Branch items={item.children ?? []} />
        </Box>
      ))}
    </Box>
  );
}

interface Props {
  title: string;
  items: DiagramItem[];
}

export default function CompanyDiagram({ title, items }: Props) {
  const { t } = useTranslation();
  const slots = items.filter(({ children }) => !children);
  // Slots of the company itself share the first column, so that its groups fit side by side.
  const columns = [
    [...slots.filter(({ mandatory }) => mandatory), ...slots.filter(({ mandatory }) => !mandatory)],
    ...items.filter(({ children }) => children).map((group) => [group]),
  ].filter((column) => column.length > 0);

  return (
    <Box>
      <Stack direction="row" spacing={2} useFlexGap sx={{ mb: 2, flexWrap: 'wrap' }}>
        {(['mandatory', 'optional'] as const).map((kind) => (
          <Stack key={kind} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
            <Box aria-hidden sx={{ ...slotStyles[kind], width: 28, height: 16, borderRadius: 0.5 }} />
            <Typography variant="caption">{t(`companies.${kind}`)}</Typography>
          </Stack>
        ))}
      </Stack>
      <Box
        tabIndex={0}
        role="group"
        aria-label={t('companies.structure', { name: title })}
        sx={{ overflowX: 'auto', pb: 1 }}
      >
        <Box sx={{ width: { md: 'max-content' }, minWidth: { md: '100%' } }}>
          <Typography
            variant="subtitle2"
            component="p"
            sx={{ display: 'inline-block', px: 2, py: 1, fontWeight: 800, border: LINE, borderColor: lineColour, borderRadius: 1 }}
          >
            {title}
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' } }}>
            {columns.map((column, index) => (
              <Box
                key={column[0]!.key}
                sx={{
                  position: 'relative',
                  pr: { md: 2 },
                  pt: { md: 4 },
                  pl: { md: 2.5 },
                  // Line along the top that joins the columns, and down to the boxes of each one.
                  '&::before, &::after': { content: { xs: 'none', md: '""' }, position: 'absolute', left: 8, borderColor: lineColour },
                  '&::before': { top: index === 0 ? 0 : 16, height: index === 0 ? 32 : 16, borderLeft: LINE },
                  '&::after': { top: 16, right: -10, borderTop: index < columns.length - 1 ? LINE : 0 },
                }}
              >
                <Branch items={column} isTop continues={index < columns.length - 1} />
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

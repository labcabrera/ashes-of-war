/**
 * CompanyDiagram - the structure of a company as a tree of connected boxes. It is a nested list, so
 * its hierarchy also reaches screen readers. Used for company types and for the companies of a list.
 */
import { Box, ButtonBase, Stack, Typography, useTheme } from '@mui/material';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Unit } from '../../domain/types';
import { motion } from '../../theme';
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

/** Line that joins the boxes. */
const useLine = () => `2px solid ${useTheme().colours.blue}`;

const contentKey = ({ key, unit }: DiagramItem) => `${key} ${unit?.id}`;
const allItems = (items: DiagramItem[]): DiagramItem[] => items.flatMap((item) => [item, ...allItems(item.children ?? [])]);

function DiagramBox({ item, isNew }: { item: DiagramItem; isNew: boolean }) {
  const { t } = useTranslation();
  const { colours, slotStyles, veil } = useTheme();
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
    <Box key={unit?.id} sx={{ width: '100%', ...(isNew && { animation: `drop ${motion.slow}` }) }}>
      {unit && (
        <Box sx={{ position: 'relative', height: 76, overflow: 'hidden', '& img': { transition: `transform ${motion.slow}` } }}>
          <UnitImage unit={unit} sx={{ height: '100%' }} />
          <Box sx={{ position: 'absolute', left: 6, bottom: 6, display: 'grid', p: 0.4, borderRadius: 0.5, bgcolor: veil }}>
            {symbol && <NatoSymbol symbol={symbol} width={30} label={symbolLabel} />}
          </Box>
          <Typography
            variant="caption"
            sx={{ position: 'absolute', right: 6, bottom: 6, px: 0.75, borderRadius: 0.5, fontWeight: 700, bgcolor: veil }}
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
        '&:focus-within': { boxShadow: `0 0 0 3px ${colours.blue}` },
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
        <Box sx={{ position: 'absolute', top: 4, right: 4, borderRadius: '50%', bgcolor: veil }}>{actions}</Box>
      )}
    </Box>
  );
}

/** Boxes one below another, joined by a line on their left. On a phone it can continue to the next column. */
interface BranchProps {
  items: DiagramItem[];
  /** What was in the diagram when it was opened: the rest drops into its place. */
  initial: ReadonlySet<string>;
  isTop?: boolean;
  continues?: boolean;
}

function Branch({ items, initial, isTop = false, continues = false }: BranchProps) {
  const line = useLine();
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
            '&::before, &::after': { content: '""', position: 'absolute', left: -12 },
            '&::before': { top: 0, bottom: 0, borderLeft: line, transformOrigin: 'top', animation: `grow-down ${motion.slow} backwards` },
            '&:last-of-type::before': continues ? { bottom: { xs: 0, md: 'auto' }, height: { md: 32 } } : { bottom: 'auto', height: 32 },
            '&::after': { top: 32, width: 12, borderTop: line, transformOrigin: 'left', animation: `grow ${motion.quick} 0.2s backwards` },
          }}
        >
          <DiagramBox item={item} isNew={Boolean(item.unit) && !initial.has(contentKey(item))} />
          <Branch items={item.children ?? []} initial={initial} />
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
  const { slotStyles } = useTheme();
  const line = useLine();
  const [initial] = useState(() => new Set(allItems(items).map(contentKey)));
  const slots = items.filter(({ children }) => !children);
  // Slots of the company itself, its support, share the last column, after the headquarters and the platoons.
  const columns = [
    ...items.filter(({ children }) => children).map((group) => [group]),
    [...slots.filter(({ mandatory }) => mandatory), ...slots.filter(({ mandatory }) => !mandatory)],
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
            component="p"
            sx={{ display: 'inline-block', px: 2, py: 0.75, typography: 'h6', border: line, borderRadius: 1 }}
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
                  '&::before, &::after': { content: { xs: 'none', md: '""' }, position: 'absolute', left: 8 },
                  '&::before': { top: index === 0 ? 0 : 16, height: index === 0 ? 32 : 16, borderLeft: line, transformOrigin: 'top', animation: `grow-down ${motion.quick} backwards` },
                  '&::after': { top: 16, right: -10, borderTop: index < columns.length - 1 ? line : 0, transformOrigin: 'left', animation: `grow ${motion.slow} backwards` },
                }}
              >
                <Branch items={column} initial={initial} isTop continues={index < columns.length - 1} />
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

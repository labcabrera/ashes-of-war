/**
 * RulesetEditor - one numeric input for every coefficient of a ruleset.
 */
import { Accordion, AccordionDetails, AccordionSummary, Box, TextField, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Ruleset } from '../../domain/types';

type Path = Array<string | number>;

interface Props {
  ruleset: Ruleset;
  published: Ruleset;
  /** Returns the problems of the new ruleset; when there are any, it is not applied. */
  onChange: (ruleset: unknown) => string[];
}

const GROUPS = ['movement', 'armour', 'penetration', 'toHit', 'damage', 'hitPoints', 'cost', 'resources'] as const;

function numericPaths(value: unknown, path: Path = []): Path[] {
  if (typeof value === 'number') return [path];
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, child]) =>
    numericPaths(child, [...path, Array.isArray(value) ? Number(key) : key]),
  );
}

const valueAt = (value: unknown, path: Path) =>
  path.reduce<unknown>((current, key) => (current as Record<string | number, unknown> | undefined)?.[key], value);

function withValue(ruleset: Ruleset, path: Path, value: number): Ruleset {
  const copy = structuredClone(ruleset);
  const parent = valueAt(copy, path.slice(0, -1)) as Record<string | number, unknown>;
  parent[path[path.length - 1]!] = value;
  return copy;
}

function CoefficientField({ label, value, published, onChange }: {
  label: string;
  value: number;
  published: unknown;
  onChange: (value: number) => string[];
}) {
  const { t } = useTranslation();
  const [text, setText] = useState(String(value));
  const [invalid, setInvalid] = useState(false);
  // A coefficient replaced from outside (import, discard) wins over what was typed.
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    if (Number(text) !== value) {
      setText(String(value));
      setInvalid(false);
    }
  }

  return (
    <TextField
      size="small"
      type="number"
      label={label}
      value={text}
      error={invalid}
      color={value === published ? undefined : 'secondary'}
      focused={value === published ? undefined : true}
      helperText={
        invalid
          ? t('balance.invalidValue')
          : value === published
            ? ' '
            : t('balance.publishedValue', { value: published ?? '-' })
      }
      onChange={(event) => {
        const next = event.target.value;
        setText(next);
        setInvalid(next.trim() === '' || onChange(Number(next)).length > 0);
      }}
      slotProps={{ htmlInput: { step: 'any' } }}
    />
  );
}

export default function RulesetEditor({ ruleset, published, onChange }: Props) {
  const { t } = useTranslation();

  function label([group, ...path]: Path): string {
    if (path[0] === 'vehicleBands' || path[0] === 'towedBands') {
      return t(`balance.fields.toHit.${path[0]}.${path[2]}`, { number: Number(path[1]) + 1 });
    }
    if (path[0] === 'calibreBands') {
      return t(`balance.fields.damage.band.${path[2]}`, { number: Number(path[1]) + 1 });
    }
    if (group === 'resources') {
      const resource = t(`army.resources.${path[path.length - 1]}`);
      const faction = path[0] === 'factions' ? t(`factions.${path[1]}`) : t('balance.fields.resources.common');
      return `${faction}: ${resource}`;
    }
    return t(`balance.fields.${[group, ...path].join('.')}`);
  }

  return (
    <Box>
      {GROUPS.map((group) => (
        <Accordion key={group} disableGutters defaultExpanded={group !== 'resources'}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography sx={{ fontWeight: 700 }}>{t(`balance.groups.${group}`)}</Typography>
          </AccordionSummary>
          <AccordionDetails
            sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 1.5, pt: 1 }}
          >
            {numericPaths(ruleset[group], [group]).map((path) => (
              <CoefficientField
                key={path.join('.')}
                label={label(path)}
                value={valueAt(ruleset, path) as number}
                published={valueAt(published, path)}
                onChange={(value) => onChange(withValue(ruleset, path, value))}
              />
            ))}
          </AccordionDetails>
        </Accordion>
      ))}
    </Box>
  );
}

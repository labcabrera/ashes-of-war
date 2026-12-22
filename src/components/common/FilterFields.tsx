/**
 * Text and number inputs for filters kept in the page address. While focused they show what is
 * being typed, because the address changes a moment later.
 */
import { TextField } from '@mui/material';
import { useState, type ReactNode } from 'react';

interface SearchFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

export function SearchField({ label, placeholder, value, onChange }: SearchFieldProps) {
  const [draft, setDraft] = useState<string>();

  return (
    <TextField
      fullWidth
      size="small"
      type="search"
      placeholder={placeholder}
      value={draft ?? value}
      onFocus={() => setDraft(value)}
      onBlur={() => setDraft(undefined)}
      onChange={(event) => {
        setDraft(event.target.value);
        onChange(event.target.value);
      }}
      slotProps={{ htmlInput: { 'aria-label': label } }}
    />
  );
}

interface LimitFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  endAdornment?: ReactNode;
  width: number;
  /** Called with a value inside the limits, when leaving the field or pressing Enter. */
  onCommit: (value: number) => void;
}

export function LimitField({ label, value, min, max, endAdornment, width, onCommit }: LimitFieldProps) {
  const [draft, setDraft] = useState<string>();

  function commit() {
    setDraft(undefined);
    if (!draft?.trim()) return;
    const next = Math.min(max, Math.max(min, Number(draft)));
    if (next !== value) onCommit(next);
  }

  return (
    <TextField
      size="small"
      type="number"
      value={draft ?? value}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => event.key === 'Enter' && commit()}
      slotProps={{ htmlInput: { min, max, 'aria-label': label }, input: { endAdornment } }}
      sx={{ width }}
    />
  );
}

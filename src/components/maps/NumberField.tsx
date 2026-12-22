/**
 * NumberField - a number that is applied when the user finishes writing it, with Enter or on leaving the field.
 */
import { TextField } from '@mui/material';
import { useState } from 'react';

interface Props {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}

export default function NumberField({ label, value, min, max, onChange }: Props) {
  /** Undefined while nobody is writing. */
  const [text, setText] = useState<string>();
  const apply = () => {
    const number = Number(text);
    if (text !== undefined && text.trim() !== '' && Number.isFinite(number) && number !== value) onChange(number);
    setText(undefined);
  };
  return (
    <TextField
      label={label}
      type="number"
      size="small"
      value={text ?? value}
      onChange={(event) => setText(event.target.value)}
      onBlur={apply}
      onKeyDown={(event) => event.key === 'Enter' && apply()}
      slotProps={{ htmlInput: { min, max, step: 1 } }}
    />
  );
}

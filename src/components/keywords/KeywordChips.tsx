/**
 * KeywordChips - keywords of a unit. Each one opens a dialog with its rule.
 */
import { Chip, Stack } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { UnitKeyword } from '../../domain/types';
import { formatUnitKeyword } from '../../utils/unitKeywords';
import KeywordDialog from './KeywordDialog';

interface Props {
  keywords: UnitKeyword[];
}

export default function KeywordChips({ keywords }: Props) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  // Kept while the dialog closes.
  const [keyword, setKeyword] = useState<UnitKeyword>();
  return (
    <>
      <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 1 }}>
        {keywords.map((option) => (
          <Chip
            key={option}
            label={formatUnitKeyword(option, t)}
            color="warning"
            aria-haspopup="dialog"
            onClick={() => {
              setKeyword(option);
              setIsOpen(true);
            }}
          />
        ))}
      </Stack>
      {keyword && (
        <KeywordDialog
          open={isOpen}
          initial={keyword}
          keywords={keywords}
          onClose={() => setIsOpen(false)}
          onExited={() => setKeyword(undefined)}
        />
      )}
    </>
  );
}

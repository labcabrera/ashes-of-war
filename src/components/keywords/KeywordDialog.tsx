/**
 * KeywordDialog - rule of a keyword, taken from the Keywords chapter, with the other keywords of the unit at hand.
 */
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { useRef, useState, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { keywordFamily, parseKeyword } from '../../domain/keywords';
import type { UnitKeyword } from '../../domain/types';
import { KEYWORDS_CHAPTER, useKeywordRules } from '../../hooks/useKeywordRules';
import { availableKeywords } from '../../hooks/useUnitData';
import { asciidocSx } from '../../utils/asciidocStyles';
import { formatUnitKeyword } from '../../utils/unitKeywords';
import LanguageNotice from '../common/LanguageNotice';
import PageLink from '../common/PageLink';

interface Props {
  open: boolean;
  /** Keyword to show first. */
  initial: UnitKeyword;
  /** All the ones of the unit. */
  keywords: UnitKeyword[];
  onClose: () => void;
  onExited: () => void;
}

const withoutValue = (title: string) => title.replace(/ X$/, '');

export default function KeywordDialog({ open, initial, keywords, onClose, onExited }: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { rules, failed } = useKeywordRules();
  const [shown, setShown] = useState(initial);
  /** Keywords read before the current one, when a link leads to one that the unit does not have. */
  const [trail, setTrail] = useState<UnitKeyword[]>([]);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const { family, values } = parseKeyword(shown);
  const isOfUnit = keywords.includes(shown);
  const rule = rules?.find(family);
  const name = isOfUnit || !rule ? formatUnitKeyword(shown, t) : withoutValue(rule.title);
  const ruleName = rule && withoutValue(rule.title).toLowerCase() !== formatUnitKeyword(family, t).toLowerCase() && isOfUnit
    ? rule.title
    : undefined;
  const usesValue = Boolean(rule && / X$/.test(rule.title));

  const show = (keyword: UnitKeyword, nextTrail: UnitKeyword[] = []) => {
    setShown(keyword);
    setTrail(nextTrail);
  };
  /** The link that was used disappears, so the focus goes to the new title. */
  const follow = (keyword: UnitKeyword, nextTrail?: UnitKeyword[]) => {
    show(keyword, nextTrail);
    titleRef.current?.focus();
  };

  const handleLink = (event: MouseEvent) => {
    const href = (event.target as Element).closest('a')?.getAttribute('href');
    if (!href || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (href.startsWith('#')) {
      event.preventDefault();
      const target = decodeURIComponent(href.slice(1));
      const ofUnit = keywords.find((keyword) => keywordFamily(keyword) === target);
      if (ofUnit) follow(ofUnit);
      else if (rules?.find(target)) follow(target, [...trail, shown]);
    } else if (href.startsWith('/')) {
      event.preventDefault();
      navigate(href, { viewTransition: true });
    }
  };

  const content = () => {
    if (failed) return <Alert severity="error">{t('keywordDialog.error')}</Alert>;
    if (!rules) return <CircularProgress aria-label={t('common.loading')} sx={{ m: 2 }} />;
    if (!rule?.html) return <Alert severity="info">{t('keywordDialog.pending')}</Alert>;
    return (
      <>
        <LanguageNotice language={rules.language} />
        {isOfUnit && usesValue && (
          <Typography sx={{ mb: 2, fontWeight: 700 }}>
            {values.length > 0 ? t('keywordDialog.value', { value: values.join('/') }) : t('keywordDialog.noValue')}
          </Typography>
        )}
        <Box
          lang={rules.language}
          onClick={handleLink}
          sx={{ ...asciidocSx, fontSize: '1.06rem', '& .sectionbody > :first-child p': { mt: 0 }, '& .sectionbody > :last-child, & .sectionbody > :last-child p': { mb: 0 } }}
          dangerouslySetInnerHTML={{ __html: rule.html }}
        />
      </>
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby="keyword-title"
      fullWidth
      slotProps={{ transition: { onExited } }}
      sx={{
        // On a phone it comes up to the thumb.
        '& .MuiDialog-container': { alignItems: { xs: 'flex-end', sm: 'center' } },
        '& .MuiDialog-paper': {
          m: { xs: 0, sm: 4 },
          width: { xs: '100%', sm: 'calc(100% - 64px)' },
          maxHeight: { xs: '80dvh', sm: 'calc(100% - 64px)' },
        },
      }}
    >
      <Stack direction="row" sx={{ alignItems: 'flex-start', gap: 1, pl: { xs: 2, sm: 3 }, pr: 1, pt: 1.5, pb: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0, pt: 0.5 }}>
          <Typography id="keyword-title" ref={titleRef} tabIndex={-1} variant="h4" component="h2" sx={{ overflowWrap: 'anywhere', '&:focus': { outline: 0 } }}>
            {name}
          </Typography>
          {ruleName && <Typography variant="body2" color="text.secondary">{t('keywordDialog.ruleName', { name: ruleName })}</Typography>}
        </Box>
        <IconButton onClick={onClose} aria-label={t('common.close')}><CloseIcon /></IconButton>
      </Stack>
      {keywords.length > 1 && (
        <Stack
          direction="row"
          useFlexGap
          role="group"
          aria-label={t('keywordDialog.ofUnit')}
          sx={{ flexWrap: 'wrap', gap: 1, px: { xs: 2, sm: 3 }, pb: 1.5 }}
        >
          {keywords.map((keyword) => (
            <Chip
              key={keyword}
              label={formatUnitKeyword(keyword, t)}
              color="warning"
              variant={keyword === shown ? 'filled' : 'outlined'}
              icon={keyword === shown ? <CheckIcon /> : undefined}
              aria-pressed={keyword === shown}
              onClick={() => show(keyword)}
            />
          ))}
        </Stack>
      )}
      {/* The key takes the next rule to its beginning. */}
      <DialogContent key={shown} dividers sx={{ px: { xs: 2, sm: 3 } }}>
        {trail.length > 0 && (
          <Button
            size="small"
            startIcon={<ArrowBackIcon />}
            onClick={() => follow(trail[trail.length - 1]!, trail.slice(0, -1))}
            sx={{ mb: 1.5 }}
          >
            {t('keywordDialog.back')}
          </Button>
        )}
        {content()}
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', justifyContent: 'flex-start', gap: 1, px: { xs: 2, sm: 3 }, '& > :not(style) ~ :not(style)': { ml: 0 } }}>
        {rule && (
          <Button component={PageLink} to={`/rules/${KEYWORDS_CHAPTER}#${encodeURIComponent(family)}`}>{t('keywordDialog.inRules')}</Button>
        )}
        {availableKeywords.includes(family) && (
          <Button component={PageLink} to={`/units?keyword=${encodeURIComponent(family)}`}>{t('keywordDialog.units')}</Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

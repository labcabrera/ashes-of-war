/**
 * LanguageNotice - says that a text is not available in the language of the user.
 */
import { Alert } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { TextLanguage } from '../../utils/content';

export default function LanguageNotice({ language }: { language: TextLanguage }) {
  const { t, i18n } = useTranslation();
  if (language === (i18n.resolvedLanguage ?? 'en')) return null;
  return <Alert severity="info" sx={{ mb: 3 }}>{t(`common.onlyIn.${language}`)}</Alert>;
}

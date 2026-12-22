/**
 * BalancePage - design tool to try out ruleset coefficients and see their effect on the
 * catalogue before adopting them.
 */
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material';
import { useMemo, useState, type ChangeEvent } from 'react';
import PageHeading from '../components/common/PageHeading';
import { useTranslation } from 'react-i18next';
import ChangesTable from '../components/balance/ChangesTable';
import RulesetEditor from '../components/balance/RulesetEditor';
import { allUnits, allWeapons, ruleset as published, unitEntries, weaponEntries } from '../data/catalogue';
import { compareCatalogues } from '../domain/ruleset/compare';
import { deriveCatalogue } from '../domain/ruleset/derive';
import { useRulesetDraft } from '../hooks/useRulesetDraft';
import { downloadJson } from '../utils/files';

export default function BalancePage() {
  const { t } = useTranslation();
  const { draft, saveFailed, replace, discard } = useRulesetDraft();
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [version, setVersion] = useState<string>();
  const versionInvalid = version !== undefined && version !== draft.version;

  const changes = useMemo(
    () =>
      compareCatalogues(
        { units: allUnits, weapons: allWeapons },
        deriveCatalogue({ units: unitEntries, weapons: weaponEntries }, draft),
      ),
    [draft],
  );

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    let errors: string[];
    try {
      errors = replace(JSON.parse(await file.text()));
    } catch {
      errors = [t('balance.notJson')];
    }
    input.value = '';
    setImportErrors(errors);
    if (errors.length === 0) setVersion(undefined);
  }

  return (
    <Box>
      <PageHeading title={t('balance.title')} />
      <Alert severity="info" sx={{ mb: 2 }}>
        {t('balance.description')}
      </Alert>
      {saveFailed && <Alert severity="error" sx={{ mb: 2 }}>{t('balance.saveFailed')}</Alert>}
      {importErrors.length > 0 && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setImportErrors([])}>
          {t('balance.importFailed')}
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {importErrors.map((error) => <li key={error}>{error}</li>)}
          </Box>
        </Alert>
      )}

      <Stack direction="row" spacing={1.5} useFlexGap sx={{ mb: 3, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <TextField
          size="small"
          label={t('balance.version')}
          value={version ?? draft.version}
          error={versionInvalid}
          helperText={versionInvalid ? t('balance.invalidValue') : t('balance.publishedValue', { value: published.version })}
          onChange={(event) => {
            setVersion(event.target.value);
            replace({ ...draft, version: event.target.value });
          }}
        />
        <Button variant="contained" onClick={() => downloadJson('ruleset.json', draft)}>
          {t('common.export')}
        </Button>
        <Button component="label" variant="outlined">
          {t('common.import')}
          <input hidden type="file" accept=".json,application/json" onChange={handleImport} aria-label={t('common.import')} />
        </Button>
        <Button
          color="error"
          disabled={draft === published}
          onClick={() => {
            discard();
            setVersion(undefined);
          }}
        >
          {t('balance.discard')}
        </Button>
      </Stack>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: '420px minmax(0, 1fr)' }, gap: 3, alignItems: 'start' }}>
        <RulesetEditor ruleset={draft} published={published} onChange={replace} />
        <Stack spacing={3}>
          {(['units', 'weapons'] as const).map((kind) => (
            <Box key={kind} component="section" aria-label={t(`catalogue.tabs.${kind}`)}>
              <Typography variant="h6" gutterBottom>
                {t(`catalogue.tabs.${kind}`)}
              </Typography>
              <ChangesTable kind={kind} changes={changes[kind]} />
            </Box>
          ))}
        </Stack>
      </Box>
    </Box>
  );
}

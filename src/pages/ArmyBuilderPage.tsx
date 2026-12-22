/**
 * ArmyBuilderPage - composes army lists and keeps them in the browser. The open list is part of
 * the address, so it is still open after visiting another page.
 */
import { Alert, Box, Button, Paper, Snackbar, Stack, Typography } from '@mui/material';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import FileUploadIcon from '@mui/icons-material/FileUpload';
import PrintIcon from '@mui/icons-material/Print';
import { useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import ArmyBudgetBar from '../components/army/ArmyBudgetBar';
import ArmyHierarchyEditor from '../components/army/ArmyHierarchyEditor';
import ArmySaveManager from '../components/army/ArmySaveManager';
import ArmySettingsDialog from '../components/army/ArmySettingsDialog';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { ruleset, unitsById } from '../data/catalogue';
import { armyBudget } from '../domain/army/budget';
import { useArmyList } from '../hooks/useArmyList';

type Severity = 'success' | 'warning' | 'error';

export default function ArmyBuilderPage() {
  const { t } = useTranslation();
  const list = useArmyList();
  const { armies } = list;
  const [searchParams, setSearchParams] = useSearchParams();
  const [settingsOpen, setSettingsOpen] = useState<'new' | 'edit' | null>(null);
  const [discarding, setDiscarding] = useState(false);
  const [message, setMessage] = useState<{ severity: Severity; key: string } | null>(null);
  const [messageOpen, setMessageOpen] = useState(false);

  const army = armies.find(({ id }) => id === searchParams.get('army'));
  const openArmy = (id?: string) => setSearchParams(id ? { army: id } : {}, { replace: true });

  function notify(severity: Severity, key: string) {
    setMessage({ severity, key });
    setMessageOpen(true);
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const { imported, rejected } = await list.importFile(file);
      openArmy(imported[0]?.id);
      notify(rejected > 0 ? 'warning' : 'success', rejected > 0 ? 'army.import.partial' : 'army.import.success');
    } catch {
      notify('error', 'army.import.error');
    }
    input.value = '';
  }

  const unreadableNotice = (list.isBlocked || list.unreadableCount > 0) && (
    <Alert
      severity="warning"
      sx={{ mb: 2 }}
      action={
        <>
          <Button color="inherit" size="small" onClick={list.downloadUnreadable}>
            {t('army.unreadable.download')}
          </Button>
          <Button color="inherit" size="small" onClick={() => setDiscarding(true)}>
            {t('army.unreadable.discard')}
          </Button>
        </>
      }
    >
      {list.isBlocked ? t('army.unreadable.store') : t('army.unreadable.lists', { count: list.unreadableCount })}
    </Alert>
  );

  return (
    <Box>
      <Stack direction="row" useFlexGap sx={{ mb: 2, flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
        <Typography variant="h4" sx={{ flexGrow: 1 }}>
          {t('army.title')}
        </Typography>
        {!list.isBlocked && (
          <>
            {army && (
              <>
                <Button component={RouterLink} to={`/army-builder/print/${army.id}`} size="small" startIcon={<PrintIcon />}>
                  {t('army.print.button')}
                </Button>
                <Button size="small" startIcon={<FileDownloadIcon />} onClick={() => list.exportArmy(army)}>
                  {t('army.export.button')}
                </Button>
              </>
            )}
            <Button
              size="small"
              variant="outlined"
              startIcon={<FileDownloadIcon />}
              disabled={armies.length === 0}
              onClick={list.exportAll}
            >
              {t('army.export.all')}
            </Button>
            <Button component="label" size="small" variant="outlined" startIcon={<FileUploadIcon />}>
              {t('army.import.button')}
              <input
                hidden
                type="file"
                accept=".json,application/json"
                aria-label={t('army.import.button')}
                onChange={handleImport}
              />
            </Button>
          </>
        )}
      </Stack>

      {unreadableNotice}
      {list.saveFailed && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => (army ? list.exportArmy(army) : list.exportAll())}>
              {t(army ? 'army.export.button' : 'army.export.all')}
            </Button>
          }
        >
          {t('army.save.failed')}
        </Alert>
      )}
      {army && army.rulesetVersion !== ruleset.version && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {t('army.ruleset.changed')}
        </Alert>
      )}

      {!list.isBlocked && (
        <Stack direction={{ xs: 'column', lg: 'row' }} spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Paper sx={{ p: 2, width: { xs: '100%', lg: 320 }, flexShrink: 0 }}>
            <ArmySaveManager
              armies={armies}
              selectedId={army?.id}
              onSelect={({ id }) => openArmy(id)}
              onCreate={() => setSettingsOpen('new')}
              onDuplicate={(original) =>
                openArmy(list.duplicateArmy(original, t('army.save.copyName', { name: original.name })).id)
              }
              onDelete={list.deleteArmy}
            />
          </Paper>

          <Stack spacing={2} sx={{ flex: 1, width: '100%', minWidth: 0 }}>
            {army ? (
              <>
                <Paper sx={{ p: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    {t('army.budget.title')}
                  </Typography>
                  <ArmyBudgetBar budget={armyBudget(army, unitsById, ruleset)} />
                </Paper>
                <Paper sx={{ p: 2 }}>
                  <ArmyHierarchyEditor
                    key={army.id}
                    army={army}
                    onEditSettings={() => setSettingsOpen('edit')}
                    onAddFormation={(parentId, { kind, label, companyTypeId }) =>
                      list.addFormation(army.id, parentId, { kind, label, companyTypeId })
                    }
                    onAddUnit={(parentId, unitId) => list.addUnit(army.id, parentId, unitId)}
                    onUpdateNode={(nodeId, values) => list.updateNode(army.id, nodeId, values)}
                    onDeleteNode={(nodeId) => list.deleteNode(army.id, nodeId)}
                  />
                </Paper>
              </>
            ) : (
              <Paper sx={{ p: 4, textAlign: 'center' }}>
                <Typography color="text.secondary">{t('army.graph.createPrompt')}</Typography>
              </Paper>
            )}
          </Stack>
        </Stack>
      )}

      {settingsOpen && (
        <ArmySettingsDialog
          army={settingsOpen === 'edit' ? army : undefined}
          onClose={() => setSettingsOpen(null)}
          onSave={(settings, faction) => {
            if (settingsOpen === 'edit' && army) list.changeSettings(army.id, settings);
            else openArmy(list.createArmy(faction, settings).id);
            setSettingsOpen(null);
          }}
        />
      )}
      {discarding && (
        <ConfirmDialog
          title={t('army.unreadable.discard')}
          text={t('army.unreadable.discardPrompt')}
          confirmLabel={t('army.unreadable.discard')}
          onConfirm={list.discardUnreadable}
          onClose={() => setDiscarding(false)}
        />
      )}
      <Snackbar open={messageOpen} autoHideDuration={4000} onClose={() => setMessageOpen(false)}>
        <Alert severity={message?.severity} onClose={() => setMessageOpen(false)}>
          {message && t(message.key)}
        </Alert>
      </Snackbar>
    </Box>
  );
}

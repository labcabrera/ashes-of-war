/**
 * ArmyEditor - the contents of a list: its units, in free mode, or its companies.
 */
import { Alert, Box, Button, Chip, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { catalogue, companiesById } from '../../data/catalogue';
import { armyProblems } from '../../domain/army/company';
import type { ArmyNode, Army } from '../../domain/army/types';
import type { useArmyList } from '../../hooks/useArmyList';
import ConfirmDialog from '../common/ConfirmDialog';
import AddCompanyDialog from './AddCompanyDialog';
import ArmyNodeDialog from './ArmyNodeDialog';
import ArmyProblems from './ArmyProblems';
import CompanySlotsEditor from './CompanySlotsEditor';
import { companyName } from './companyText';
import FreeCompanyUnits from './FreeCompanyUnits';

interface Props {
  army: Army;
  list: ReturnType<typeof useArmyList>;
  onEditSettings: () => void;
}

export default function ArmyEditor({ army, list, onEditSettings }: Props) {
  const { t } = useTranslation();
  const [isAdding, setIsAdding] = useState(false);
  const [renaming, setRenaming] = useState<ArmyNode | null>(null);
  const [deleting, setDeleting] = useState<ArmyNode | null>(null);
  const isFree = army.mode === 'free';
  const companies = army.nodes.filter(({ kind }) => kind === 'company');
  const incomplete = new Set(
    armyProblems(army, catalogue).filter(({ reason }) => reason === 'missing').map(({ company }) => company.id),
  );

  const freeUnits = (companyId: string) => (
    <FreeCompanyUnits
      army={army}
      companyId={companyId}
      onAddUnit={(unitId) => list.addUnit(army.id, companyId, unitId)}
      onUpdate={(nodeId, changes) => list.updateNode(army.id, nodeId, changes)}
      onDelete={(nodeId) => list.deleteNode(army.id, nodeId)}
    />
  );

  function companyContents(company: ArmyNode) {
    const type = companiesById.get(company.companyTypeId ?? '');
    if (!type) {
      return (
        <>
          {company.companyTypeId && <Alert severity="warning" sx={{ mb: 1 }}>{t('army.company.unknownType')}</Alert>}
          {freeUnits(company.id)}
        </>
      );
    }
    return (
      <CompanySlotsEditor
        army={army}
        companyId={company.id}
        type={type}
        name={type.name}
        onAddGroup={(parentId, slotId) => list.addGroup(army.id, parentId, slotId)}
        onFill={(slot, unitId) => list.fillSlot(army.id, slot, unitId)}
        onDelete={(nodeId) => list.deleteNode(army.id, nodeId)}
      />
    );
  }

  return (
    <Box>
      <Stack direction="row" useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 2 }}>
        <Typography variant="h6" component="h2">{army.name}</Typography>
        <Chip size="small" label={t(`army.mode.${army.mode}`)} />
        <Tooltip title={t('army.settings.edit')}>
          <IconButton size="small" onClick={onEditSettings} aria-label={t('army.settings.edit')}>
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        {isFree ? (
          <Tooltip describeChild title={t('army.mode.convertHelp')}>
            <Button size="small" onClick={() => list.toCompanies(army.id)} sx={{ ml: 'auto' }}>
              {t('army.mode.convert')}
            </Button>
          </Tooltip>
        ) : (
          <Button size="small" variant="contained" startIcon={<AddIcon />} onClick={() => setIsAdding(true)} sx={{ ml: 'auto' }}>
            {t('army.company.add')}
          </Button>
        )}
      </Stack>

      {isFree && companies[0] && freeUnits(companies[0].id)}
      {!isFree && (
        <>
          <ArmyProblems army={army} />
          {companies.length === 0 && <Typography color="text.secondary">{t('army.company.none')}</Typography>}
          <Stack spacing={2}>
            {companies.map((company) => {
              const name = companyName(company, t);
              const type = companiesById.get(company.companyTypeId ?? '');
              return (
                <Paper key={company.id} component="section" aria-label={name} variant="outlined" sx={{ p: 2 }}>
                  <Stack direction="row" useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
                    <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>{name}</Typography>
                    {type && (
                      <Chip
                        size="small"
                        color={incomplete.has(company.id) ? 'error' : 'success'}
                        variant="outlined"
                        label={t(incomplete.has(company.id) ? 'army.company.incomplete' : 'army.company.complete')}
                      />
                    )}
                    <Box sx={{ ml: 'auto' }}>
                      <Tooltip title={t('army.graph.edit')}>
                        <IconButton size="small" onClick={() => setRenaming(company)} aria-label={`${t('army.graph.edit')}: ${name}`}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title={t('common.delete')}>
                        <IconButton size="small" onClick={() => setDeleting(company)} aria-label={`${t('common.delete')}: ${name}`}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Stack>
                  {companyContents(company)}
                </Paper>
              );
            })}
          </Stack>
        </>
      )}

      {isAdding && (
        <AddCompanyDialog
          faction={army.faction}
          onClose={() => setIsAdding(false)}
          onAdd={(companyTypeId) => {
            list.addCompany(army.id, companyTypeId);
            setIsAdding(false);
          }}
        />
      )}
      {renaming && (
        <ArmyNodeDialog
          node={renaming}
          placeholder={companyName({ ...renaming, label: '' }, t)}
          onClose={() => setRenaming(null)}
          onSave={(changes) => {
            list.updateNode(army.id, renaming.id, changes);
            setRenaming(null);
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={t('army.graph.deleteTitle')}
          text={t('army.company.deletePrompt', { name: companyName(deleting, t) })}
          confirmLabel={t('common.delete')}
          onConfirm={() => list.deleteNode(army.id, deleting.id)}
          onClose={() => setDeleting(null)}
        />
      )}
    </Box>
  );
}

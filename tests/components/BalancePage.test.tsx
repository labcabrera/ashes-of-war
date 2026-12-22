import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { allUnits, ruleset } from '../../src/data/catalogue';
import { rulesetSchema } from '../../src/domain/schema/ruleset';
import { DRAFT_KEY } from '../../src/hooks/useRulesetDraft';
import i18n from '../../src/i18n';
import BalancePage from '../../src/pages/BalancePage';
import { downloadJson } from '../../src/utils/files';

vi.mock('../../src/utils/files', () => ({ downloadJson: vi.fn() }));

const scale = () => screen.getByLabelText('Millimetres per point', { selector: 'input' });
const units = () => screen.getByRole('region', { name: 'Units' });
const importFile = (text: string) =>
  fireEvent.change(screen.getByLabelText('Import', { selector: 'input' }), {
    target: { files: [new File([text], 'ruleset.json')] },
  });

describe('BalancePage', () => {
  beforeEach(async () => {
    localStorage.clear();
    await i18n.changeLanguage('en');
  });

  it('starts without changes', () => {
    render(<BalancePage />);
    expect(screen.getByText('No unit changes.')).toBeInTheDocument();
    expect(screen.getByText('No weapon changes.')).toBeInTheDocument();
  });

  it('shows the effect of a coefficient without changing the catalogue, and keeps the draft', () => {
    const before = JSON.stringify(allUnits);
    const { unmount } = render(<BalancePage />);
    fireEvent.change(scale(), { target: { value: '20' } });
    expect(within(units()).getByText('Tiger I', { selector: 'td, th, td *, th *' })).toBeInTheDocument();
    expect(JSON.stringify(allUnits)).toBe(before);

    unmount();
    render(<BalancePage />);
    expect(scale()).toHaveValue(20);
    fireEvent.click(screen.getByRole('button', { name: 'Discard draft' }));
    expect(scale()).toHaveValue(ruleset.armour.mmPerPoint);
    expect(localStorage.getItem(DRAFT_KEY)).toBeNull();
  });

  it('does not apply an invalid coefficient', () => {
    render(<BalancePage />);
    fireEvent.change(scale(), { target: { value: '0' } });
    expect(screen.getByText('Not valid: not applied')).toBeInTheDocument();
    expect(screen.getByText('No unit changes.')).toBeInTheDocument();
  });

  it('exports a valid ruleset and imports it back', async () => {
    render(<BalancePage />);
    fireEvent.change(scale(), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    const [filename, exported] = vi.mocked(downloadJson).mock.calls[0]!;
    expect(filename).toBe('ruleset.json');
    expect(rulesetSchema.parse(exported).armour.mmPerPoint).toBe(12);

    fireEvent.click(screen.getByRole('button', { name: 'Discard draft' }));
    importFile(JSON.stringify(exported));
    await waitFor(() => expect(scale()).toHaveValue(12));
  });

  it.each([['{"version":"1.0.0"}', /ruleset: movement/], ['not json', /not a valid ruleset/]])(
    'keeps the draft when importing %s',
    async (text, problem) => {
      render(<BalancePage />);
      fireEvent.change(scale(), { target: { value: '12' } });
      importFile(text);
      expect((await screen.findAllByText(problem)).length).toBeGreaterThan(0);
      expect(scale()).toHaveValue(12);
    },
  );
});

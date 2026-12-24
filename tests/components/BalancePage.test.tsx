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

  it.each([
    ['en', 'Towed, band 1: up to (t)', 'Towed, band 2: to-hit', 'Heavier towed weapons'],
    ['es', 'Remolcadas, tramo 1: hasta (t)', 'Remolcadas, tramo 2: to-hit', 'Armas remolcadas más pesadas'],
  ])('names the bands of towed weapons in %s', async (language, weight, value, heavier) => {
    await i18n.changeLanguage(language);
    render(<BalancePage />);
    const [first, second] = ruleset.toHit.towedBands;
    expect(screen.getByLabelText(weight)).toHaveValue(first!.maxTons);
    expect(screen.getByLabelText(value)).toHaveValue(second!.value);
    expect(screen.getByLabelText(heavier)).toHaveValue(ruleset.toHit.heavierTowed);
  });

  it('shows the to-hit of the PaK 40 with another weight for the first band', () => {
    render(<BalancePage />);
    fireEvent.change(screen.getByLabelText('Towed, band 1: up to (t)'), { target: { value: '2' } });
    const row = within(units()).getByText(allUnits.find(({ id }) => id === 'german-7.5-cm-pak-40')!.name).closest('tr')!;
    expect(within(row).getAllByRole('cell').map(({ textContent }) => textContent).slice(-3)).toEqual(['5', '6', '+1']);
  });

  describe('with a ruleset from when all the towed weapons had the same to-hit', () => {
    const { towedBands, heavierTowed, ...toHit } = ruleset.toHit;
    const old = { ...ruleset, version: '0.5.0', armour: { mmPerPoint: 12 }, toHit: { ...toHit, infantry: 9, towed: 7 } };
    const expected = { ...old, toHit: { ...toHit, infantry: 9, towedBands, heavierTowed } };
    const exported = () => {
      vi.mocked(downloadJson).mockClear();
      fireEvent.click(screen.getByRole('button', { name: 'Export' }));
      return vi.mocked(downloadJson).mock.calls[0]![1];
    };

    it('keeps the rest of the draft', () => {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(old));
      render(<BalancePage />);
      expect(exported()).toEqual(expected);
    });

    it('imports the file', async () => {
      render(<BalancePage />);
      importFile(JSON.stringify(old));
      await waitFor(() => expect(scale()).toHaveValue(12));
      expect(exported()).toEqual(expected);
    });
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

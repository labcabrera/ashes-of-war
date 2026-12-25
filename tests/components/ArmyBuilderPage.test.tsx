import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { allUnits, companiesById, ruleset } from '../../src/data/catalogue';
import { addCompany, createArmy, fillSlot } from '../../src/domain/army/edit';
import { catalogue } from '../../src/data/catalogue';
import { armyProblems } from '../../src/domain/army/company';
import { unitFitsSlot } from '../../src/domain/army/slots';
import type { Army } from '../../src/domain/army/types';
import { DisplaySettingsProvider } from '../../src/hooks/useDisplaySettings';
import { ARMIES_KEY } from '../../src/hooks/useArmyList';
import i18n from '../../src/i18n';
import ArmyBuilderPage from '../../src/pages/ArmyBuilderPage';

const settings = { name: 'Barbarossa', pointBudget: 500, year: 1941 };
const make = (army: Army): Army => ({ ...army, id: 'army', rulesetVersion: ruleset.version });
const free = make(createArmy('german', settings, 'free'));
const infantry = companiesById.get('german-infantry-company')!;
const companies = make(addCompany(createArmy('german', { ...settings, year: 1943 }, 'companies'), infantry));

function open(value?: object) {
  if (value) localStorage.setItem(ARMIES_KEY, JSON.stringify({ _version: 5, armies: [value] }));
  else localStorage.removeItem(ARMIES_KEY);
  return render(
    <MemoryRouter initialEntries={['/army-builder?army=army']}>
      <DisplaySettingsProvider><ArmyBuilderPage /></DisplaySettingsProvider>
    </MemoryRouter>,
  );
}
const stored = (): Army[] => JSON.parse(localStorage.getItem(ARMIES_KEY)!).armies;
const units = () => stored()[0]!.nodes.filter(({ kind }) => kind === 'unit');
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const dialog = () => within(screen.getByRole('dialog'));
const pick = (name: string) => fireEvent.click(dialog().getByRole('button', { name: `Add ${name}` }));

beforeEach(async () => {
  await i18n.changeLanguage('en');
});

describe('creating a list', () => {
  it.each([['Free', 'free', 2], ['Companies', 'companies', 1]] as const)('in %s mode', (label, mode, nodes) => {
    open();
    click('New army');
    fireEvent.change(dialog().getByLabelText(/Army Name/), { target: { value: 'Force' } });
    fireEvent.click(dialog().getByRole('radio', { name: new RegExp(`^${label}`) }));
    fireEvent.click(dialog().getByRole('button', { name: 'Save' }));
    expect(stored()[0]).toMatchObject({ name: 'Force', mode });
    expect(stored()[0]!.nodes).toHaveLength(nodes);
  });
});

describe('a free list', () => {
  it('offers the units of the year, by name and type, and adds several in a row', () => {
    open(free);
    click('Add units');
    const offered = () => dialog().getAllByRole('button', { name: /^Add / }).length;
    expect(offered()).toBe(allUnits.filter((unit) => unit.faction === 'german' && unit.from <= 1941 && unit.to >= 1941).length);
    expect(dialog().queryByRole('button', { name: 'Add Tiger I' })).toBeNull();

    fireEvent.change(dialog().getByRole('searchbox'), { target: { value: 'panzer iv' } });
    const first = dialog().getAllByRole('button', { name: /^Add Panzer IV/ })[0]!;
    fireEvent.click(first);
    fireEvent.click(first);
    expect(dialog().getByText('2 in the company')).toBeInTheDocument();
    expect(units()).toMatchObject([{ quantity: 2 }]);
  });

  it('changes and removes units, and shows nothing about companies', () => {
    const unit = { id: 'u', kind: 'unit', label: '', parentId: free.nodes[1]!.id, unitId: 'german-tiger-i', quantity: 1 };
    open({ ...free, nodes: [...free.nodes, unit] });
    expect(screen.queryByRole('button', { name: 'Add company' })).toBeNull();
    expect(screen.queryByText('Free company')).toBeNull();
    click('One more: Tiger I');
    expect(units()).toMatchObject([{ quantity: 2 }]);
    click('One fewer: Tiger I');
    expect(screen.getByRole('button', { name: 'One fewer: Tiger I' })).toBeDisabled();
    click('Edit: Tiger I');
    fireEvent.change(dialog().getByLabelText('Element name'), { target: { value: 'Ace' } });
    fireEvent.click(dialog().getByRole('button', { name: 'Save' }));
    expect(units()).toMatchObject([{ label: 'Ace', quantity: 1 }]);
    click('Remove: Ace');
    expect(units()).toEqual([]);
  });

  it('becomes a list of companies with its units in a free company', () => {
    open(free);
    click('Change to companies');
    expect(stored()[0]!.mode).toBe('companies');
    expect(screen.getByRole('region', { name: 'Free company' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add company' })).toBeInTheDocument();
  });
});

describe('a list of companies', () => {
  it('adds companies of its faction, repeated or free', () => {
    open({ ...companies, nodes: companies.nodes.slice(0, 1) });
    for (const name of [/^Panzerkompanie/, /^Panzerkompanie/, /^Free company/]) {
      click('Add company');
      expect(dialog().queryByText('Tankovaya rota')).toBeNull();
      fireEvent.click(dialog().getByRole('button', { name }));
    }
    expect(stored()[0]!.nodes.filter(({ kind }) => kind === 'company').map(({ companyTypeId }) => companyTypeId))
      .toEqual(['german-tank-company', 'german-tank-company', undefined]);
    expect(screen.getAllByRole('region')).toHaveLength(3);
  });

  it('shows the missing mandatory slots in the summary, the company and the slot, and leads to them', () => {
    Element.prototype.scrollIntoView = vi.fn();
    open(companies);
    expect(screen.getByText('5 mandatory units are missing:')).toBeInTheDocument();
    expect(screen.getByText('Incomplete')).toBeInTheDocument();
    expect(screen.getAllByText('Unit missing')).toHaveLength(5);
    click('Infanteriekompanie › Rifle platoon 2 › Rifle squad 1');
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    expect(document.activeElement).toHaveTextContent('Rifle squad 1');
  });

  it('offers in a slot only the units that fit and were available, then replaces and removes them', () => {
    open(companies);
    click(/Machine gun 1/);
    expect(dialog().getAllByRole('button', { name: /^Add / })).toHaveLength(1);
    pick('MG42 Team');
    expect(units()).toMatchObject([{ slotId: 'machine-gun-support', quantity: 1 }]);
    expect(screen.queryByRole('dialog')).toBeNull();
    click('Remove: MG42 Team');
    expect(units()).toEqual([]);
  });

  it('says when no unit was available', () => {
    open({ ...companies, year: 1900 });
    click(/Machine gun 1/);
    expect(dialog().getByText('No suitable unit was available in 1900.')).toBeInTheDocument();
  });

  it('adds and removes optional groups, asking first if they have units', () => {
    open(companies);
    expect(screen.queryByRole('button', { name: /^Remove: Rifle platoon/ })).toBeNull();
    click(/Add: Rifle platoon/);
    expect(screen.getByText('7 mandatory units are missing:')).toBeInTheDocument();
    click('Remove: Rifle platoon 3');
    expect(screen.queryByText('Rifle platoon 3')).toBeNull();

    click(/Add: Rifle platoon/);
    fireEvent.click(screen.getAllByRole('button', { name: /^.*Rifle squad 1/ }).at(-1)!);
    pick('Wehrmacht Grenadier Squad');
    click('Remove: Rifle platoon 3');
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel' }));
    expect(units()).toHaveLength(1);
    click('Remove: Rifle platoon 3');
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
    expect(units()).toHaveLength(0);
  });

  it('says what is missing, and when nothing is', () => {
    const { unmount } = open(companies);
    expect(screen.getByText(/mandatory units are missing/)).toBeInTheDocument();
    unmount();

    let complete = companies;
    for (let problem = armyProblems(complete, catalogue)[0]; problem; problem = armyProblems(complete, catalogue)[0]) {
      const { parentId, rule } = problem.position;
      const unit = allUnits.find((candidate) => unitFitsSlot(candidate, rule, 'german') && candidate.from <= 1943 && candidate.to >= 1943);
      complete = fillSlot(complete, { parentId, slotId: rule.id }, unit!.id, catalogue);
    }
    open(complete);
    expect(screen.getByText('The companies have all their mandatory units.')).toBeInTheDocument();
    expect(screen.queryByText(/missing/)).toBeNull();
  });

  it('warns about a unit that does not fit', () => {
    const headquarters = companies.nodes.find(({ slotId }) => slotId === 'company-hq')!.id;
    open(fillSlot(companies, { parentId: headquarters, slotId: 'company-command-stand' }, 'german-sniper-01', catalogue));
    expect(screen.getByText('1 unit should not be in its slot:')).toBeInTheDocument();
    expect(screen.getAllByText(/does not fit this slot/)).toHaveLength(2);
  });

  it('keeps the units of a company of an unknown type', () => {
    const nodes = companies.nodes.slice(0, 2).map((node) => (node.kind === 'company' ? { ...node, companyTypeId: 'gone' } : node));
    const unit = { id: 'u', kind: 'unit', label: 'Old', parentId: nodes[1]!.id, unitId: 'german-tiger-i', quantity: 1 };
    open({ ...companies, nodes: [...nodes, unit] });
    expect(screen.getByText(/no longer exists/)).toBeInTheDocument();
    expect(screen.getByText('Old')).toBeInTheDocument();
  });

  it('asks before deleting a company', () => {
    open(companies);
    click('Delete: Infanteriekompanie');
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
    expect(stored()[0]!.nodes).toHaveLength(1);
  });
});

describe('saved lists', () => {
  it('ask before being deleted', () => {
    open(free);
    click('Delete: Barbarossa');
    click('Cancel');
    expect(stored()).toHaveLength(1);
    click('Delete: Barbarossa');
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
    expect(stored()).toHaveLength(0);
  });

  it('can be duplicated', () => {
    open(free);
    click('Duplicate: Barbarossa');
    expect(stored().map(({ name }) => name)).toEqual(['Barbarossa', 'Barbarossa (copy)']);
  });

  it('do not warn when they use the current ruleset', () => {
    open(free);
    expect(screen.queryByText(/other game values/)).toBeNull();
  });

  it.each([undefined, '0.0.1'])('warn when they use ruleset %s', (rulesetVersion) => {
    open({ ...free, rulesetVersion });
    expect(screen.getByText(/other game values/)).toBeInTheDocument();
  });

  it('warn and keep their units when the catalogue was corrected after ruleset 0.2.0', () => {
    const tanks = { id: 'u', kind: 'unit', label: 'Tanks', parentId: free.nodes[1]!.id, unitId: 'soviet-union-t-34-76-1941', quantity: 3 };
    open({ ...free, faction: 'soviet-union', rulesetVersion: '0.2.0', nodes: [...free.nodes, tanks] });
    expect(screen.getByText(/other game values/)).toBeInTheDocument();
    expect(units()).toMatchObject([{ unitId: 'soviet-union-t-34-76-1941', quantity: 3 }]);
  });

  it('mark exceeded points', () => {
    const tigers = { id: 'u', kind: 'unit', label: 'Tigers', parentId: free.nodes[1]!.id, unitId: 'german-tiger-i', quantity: 50 };
    open({ ...free, nodes: [...free.nodes, tigers] });
    expect(screen.getAllByText('Exceeded').length).toBeGreaterThan(1);
  });
});

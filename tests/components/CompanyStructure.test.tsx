import { render, screen } from '@testing-library/react';
import { afterAll, expect, it } from 'vitest';
import CompanyStructure from '../../src/components/companies/CompanyStructure';
import { DisplaySettingsProvider } from '../../src/hooks/useDisplaySettings';
import { allCompanies } from '../../src/data/catalogue';
import i18n from '../../src/i18n';

afterAll(() => i18n.changeLanguage('en'));

it.each(['en', 'es'])('shows the name of every slot in %s', async (language) => {
  await i18n.changeLanguage(language);
  for (const company of allCompanies) {
    const { container, unmount } = render(
      <DisplaySettingsProvider>
        <CompanyStructure company={company} />
      </DisplaySettingsProvider>,
    );
    expect(screen.getAllByText(i18n.t(`companies.catalogue.${company.id}.slots.company-hq`)).length).toBeGreaterThan(0);
    expect(container.textContent).not.toMatch(/companies\./);
    unmount();
  }
});

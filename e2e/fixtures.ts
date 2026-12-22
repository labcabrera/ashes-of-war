/**
 * Base of the browser tests: chooses the language and fails the test if the page logs an error.
 */
import { test as base, type Page } from '@playwright/test';

export { expect } from '@playwright/test';

export type Language = 'en' | 'es';

export const ARMIES_KEY = 'aow:armies';

export const test = base.extend<{ language: Language; pageErrors: string[] }>({
  language: ['en', { option: true }],
  pageErrors: [
    async ({ page, language }, use) => {
      const errors: string[] = [];
      // The browser gives up an animation when another page change starts, which is what should happen.
      const isInterruption = (text: string) => /^Transition was (aborted|skipped)/.test(text);
      page.on('pageerror', ({ message }) => !isInterruption(message) && errors.push(message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      // Only the first time: a test can change the language afterwards.
      await page.addInitScript((value) => {
        if (!localStorage.getItem('aow:i18n-locale')) localStorage.setItem('aow:i18n-locale', value);
      }, language);
      await use(errors);
      base.expect(errors, 'errors logged by the page').toEqual([]);
    },
    { auto: true },
  ],
});

export const storedArmies = (page: Page) => page.evaluate((key) => localStorage.getItem(key), ARMIES_KEY);

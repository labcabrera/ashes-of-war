/**
 * useRulesetDraft - ruleset being tried out on the balance page. It is kept in the browser and
 * never affects the published ruleset used by the rest of the app.
 */
import { useState } from 'react';
import { ruleset as published } from '../data/catalogue';
import { rulesetSchema, type Ruleset } from '../domain/schema/ruleset';
import { schemaErrors } from '../domain/schema/validate';

export const DRAFT_KEY = 'aow:ruleset-draft';

/** Drafts and files from before weapons had damage take the published one. */
const completed = (value: unknown): unknown =>
  value && typeof value === 'object' && !('damage' in value) ? { ...value, damage: published.damage } : value;

function readDraft(): Ruleset | undefined {
  try {
    const result = rulesetSchema.safeParse(completed(JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null')));
    return result.success ? result.data : undefined;
  } catch {
    return undefined;
  }
}

export function useRulesetDraft() {
  const [draft, setDraft] = useState<Ruleset>(() => readDraft() ?? published);
  const [saveFailed, setSaveFailed] = useState(false);

  /** Replaces the draft, or returns the problems and keeps the current one. */
  function replace(given: unknown): string[] {
    const value = completed(given);
    const result = rulesetSchema.safeParse(value);
    if (!result.success) return schemaErrors(rulesetSchema, value, 'ruleset');
    setDraft(result.data);
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(result.data));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
    return [];
  }

  function discard() {
    localStorage.removeItem(DRAFT_KEY);
    setDraft(published);
    setSaveFailed(false);
  }

  return { draft, saveFailed, replace, discard };
}

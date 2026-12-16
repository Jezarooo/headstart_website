import { describe, expect, it } from 'vitest';
import { dictionaries, numberLocales, translate } from './i18n';
import { locales } from './types';

describe('translations', () => {
  it('has the same complete key set in all twelve languages', () => {
    const englishKeys = Object.keys(dictionaries.en).sort();
    expect(locales).toHaveLength(12);
    for (const locale of locales) expect(Object.keys(dictionaries[locale]).sort()).toEqual(englishKeys);
  });

  it('switches without mixing locale text and falls back to English at runtime', () => {
    expect(translate('es', 'addChild')).toBe('Añadir hijo');
    expect(translate('de', 'addChild')).toBe('Kind hinzufügen');
    expect(translate('tlh', 'addChild')).toBe('puq yIchel');
    expect(translate('qya', 'addChild')).toBe('Á panyë hína');
    expect(translate('pirate', 'addChild')).toBe('Add a deckhand');
    expect(translate('la', 'addChild')).toBe('Adde puerum');
    expect(translate('hv', 'addChild')).toBe('Hatch a dragon');
    expect(translate('xx' as never, 'addChild')).toBe(dictionaries.en.addChild);
  });

  it('formats THB without decimals for every locale', () => {
    for (const locale of locales) {
      const formatted = new Intl.NumberFormat(numberLocales[locale], { style: 'currency', currency: 'THB', currencyDisplay: 'code', maximumFractionDigits: 0 }).format(5000);
      expect(formatted).toContain('THB');
      expect(formatted).not.toMatch(/[.,]00(?:\D|$)/);
    }
  });
});

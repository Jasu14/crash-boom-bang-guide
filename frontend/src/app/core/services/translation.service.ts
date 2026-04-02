import { Injectable, signal, computed } from '@angular/core';
import en from '../i18n/en.json';
import es from '../i18n/es.json';

export type Language = 'en' | 'es';

const STORAGE_KEY = 'cbb-language';

const TRANSLATIONS: Record<Language, Record<string, unknown>> = { en, es };

@Injectable({ providedIn: 'root' })
export class TranslationService {
  private readonly _language = signal<Language>(this.loadLanguage());

  readonly language = this._language.asReadonly();
  readonly languageLabel = computed(() => this._language() === 'en' ? 'English' : 'Español');

  setLanguage(lang: Language): void {
    this._language.set(lang);
    localStorage.setItem(STORAGE_KEY, lang);
  }

  t(key: string, params?: Record<string, string>): string {
    const keys = key.split('.');
    let value: unknown = TRANSLATIONS[this._language()];
    for (const k of keys) {
      if (value && typeof value === 'object') {
        value = (value as Record<string, unknown>)[k];
      } else {
        return key;
      }
    }
    if (typeof value !== 'string') return key;
    if (!params) return value;
    return Object.entries(params).reduce(
      (result, [param, replacement]) => result.replace(`{${param}}`, replacement),
      value,
    );
  }

  localized(record: Record<string, string> | undefined): string {
    if (!record) return '';
    return record[this._language()] ?? record['en'] ?? '';
  }

  private loadLanguage(): Language {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'en' || stored === 'es') return stored;
    return 'en';
  }
}

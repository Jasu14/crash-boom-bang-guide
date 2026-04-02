import { Component, inject } from '@angular/core';
import { TranslationService, Language } from '../../core/services/translation.service';

@Component({
  selector: 'app-language-switcher',
  template: `
    <div class="lang-switcher">
      @for (lang of languages; track lang.code) {
        <button
          class="lang-btn"
          [class.active]="lang.code === translation.language()"
          (click)="translation.setLanguage(lang.code)"
        >
          {{ lang.label }}
        </button>
      }
    </div>
  `,
  styles: [`
    .lang-switcher {
      display: flex;
      gap: 0.25rem;
      background: rgba(0, 0, 0, 0.2);
      border-radius: 6px;
      padding: 3px;
    }
    .lang-btn {
      padding: 0.35rem 0.75rem;
      border-radius: 4px;
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--text-secondary);
      background: transparent;
    }
    .lang-btn:hover {
      color: var(--text-primary);
    }
    .lang-btn.active {
      background: var(--color-orange);
      color: #fff;
    }
  `],
})
export class LanguageSwitcherComponent {
  protected readonly translation = inject(TranslationService);

  readonly languages: { code: Language; label: string }[] = [
    { code: 'en', label: 'EN' },
    { code: 'es', label: 'ES' },
  ];
}

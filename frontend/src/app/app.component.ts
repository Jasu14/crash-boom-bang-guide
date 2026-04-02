import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LanguageSwitcherComponent } from './shared/components/language-switcher.component';
import { TranslatePipe } from './shared/pipes/translate.pipe';
import { TranslationService } from './core/services/translation.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, LanguageSwitcherComponent, TranslatePipe],
  template: `
    <div class="app-shell">
      <header class="app-header">
        <div class="header-left">
          <img src="favicon.ico" alt="" class="header-logo" />
          <h1 class="header-title">{{ 'app.title' | translate }}</h1>
        </div>
        <app-language-switcher />
      </header>
      <main class="app-main">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [`
    .app-shell {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background: var(--bg-primary);
    }
    .app-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.75rem 1.5rem;
      background: var(--bg-header);
      border-bottom: 3px solid var(--color-orange);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .header-logo {
      width: 32px;
      height: 32px;
    }
    .header-title {
      font-size: 1.25rem;
      font-weight: 700;
      color: var(--color-orange);
      margin: 0;
      text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.5);
    }
    .app-main {
      flex: 1;
      padding: 1.5rem;
    }
  `],
})
export class AppComponent {
  protected readonly translation = inject(TranslationService);
}

import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { GameStateService } from '../../core/services/game-state.service';
import { GameMode } from '../../core/models/game-state.model';

@Component({
  selector: 'app-setup',
  imports: [FormsModule, TranslatePipe],
  template: `
    <div class="setup-container">
      <div class="setup-header">
        <h2 class="setup-title">{{ 'setup.title' | translate }}</h2>
        <p class="setup-subtitle">{{ 'setup.subtitle' | translate }}</p>
      </div>

      <div class="mode-cards">
        <button
          class="mode-card"
          [class.selected]="selectedMode() === 'new-file'"
          (click)="selectMode('new-file')"
        >
          <div class="mode-icon">&#127918;</div>
          <h3>{{ 'setup.newFile' | translate }}</h3>
          <p>{{ 'setup.newFileSub' | translate }}</p>
        </button>

        <button
          class="mode-card"
          [class.selected]="selectedMode() === 'new-game-plus'"
          (click)="selectMode('new-game-plus')"
        >
          <div class="mode-icon">&#11088;</div>
          <h3>{{ 'setup.newGamePlus' | translate }}</h3>
          <p>{{ 'setup.newGamePlusSub' | translate }}</p>
        </button>
      </div>

      @if (selectedMode() === 'new-game-plus') {
        <div class="card ng-plus-panel">
          <h3 class="card-title">{{ 'setup.itemsCarryOver' | translate }}</h3>
          <div class="item-inputs">
            <div class="item-row">
              <label>
                <span class="item-icon">&#128269;</span>
                {{ 'setup.magnifyingGlasses' | translate }}
              </label>
              <span class="item-hint">{{ 'setup.magnifyingGlassesHint' | translate }}</span>
              <input
                type="number"
                [ngModel]="magnifyingGlasses()"
                (ngModelChange)="magnifyingGlasses.set($event)"
                min="0"
                max="99"
              />
            </div>
            <div class="item-row">
              <label>
                <span class="item-icon">&#129483;</span>
                {{ 'setup.spatulas' | translate }}
              </label>
              <span class="item-hint">{{ 'setup.spatulasHint' | translate }}</span>
              <input
                type="number"
                [ngModel]="spatulas()"
                (ngModelChange)="spatulas.set($event)"
                min="0"
                max="99"
              />
            </div>
          </div>
        </div>
      }

      <div class="start-section">
        <button
          class="btn-primary start-btn"
          [disabled]="!selectedMode()"
          (click)="startRun()"
        >
          {{ 'setup.startRun' | translate }}
        </button>
        <button class="btn-secondary editor-btn" (click)="openEditor()">
          {{ 'editor.title' | translate }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .setup-container {
      max-width: 700px;
      margin: 0 auto;
    }
    .setup-header {
      text-align: center;
      margin-bottom: 2rem;
    }
    .setup-title {
      font-size: 2rem;
      font-weight: 800;
      color: var(--color-orange);
      text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
    }
    .setup-subtitle {
      color: var(--text-secondary);
      margin-top: 0.5rem;
    }
    .mode-cards {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    .mode-card {
      background: var(--bg-card);
      border: 2px solid transparent;
      border-radius: var(--border-radius);
      padding: 1.5rem;
      text-align: center;
      transition: all var(--transition);
      box-shadow: var(--shadow);
    }
    .mode-card:hover {
      background: var(--bg-card-hover);
      border-color: var(--color-orange);
      transform: translateY(-2px);
    }
    .mode-card.selected {
      border-color: var(--color-orange);
      background: rgba(255, 123, 0, 0.1);
      box-shadow: 0 0 20px rgba(255, 123, 0, 0.2);
    }
    .mode-icon {
      font-size: 2.5rem;
      margin-bottom: 0.75rem;
    }
    .mode-card h3 {
      font-size: 1.1rem;
      font-weight: 700;
      color: var(--text-primary);
      margin-bottom: 0.5rem;
    }
    .mode-card p {
      font-size: 0.85rem;
      color: var(--text-secondary);
    }
    .ng-plus-panel {
      margin-bottom: 1.5rem;
      animation: slideDown 0.3s ease;
    }
    @keyframes slideDown {
      from { opacity: 0; transform: translateY(-10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .item-inputs {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .item-row {
      display: grid;
      grid-template-columns: 1fr auto;
      grid-template-rows: auto auto;
      align-items: center;
      gap: 0.25rem 1rem;
    }
    .item-row label {
      font-weight: 600;
      color: var(--text-primary);
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .item-icon {
      font-size: 1.2rem;
    }
    .item-hint {
      font-size: 0.8rem;
      color: var(--text-muted);
      grid-column: 1;
    }
    .item-row input {
      grid-row: 1 / 3;
      grid-column: 2;
    }
    .start-section {
      text-align: center;
      margin-top: 1rem;
    }
    .start-btn {
      font-size: 1.2rem;
      padding: 1rem 3rem;
    }
    .editor-btn {
      margin-top: 0.75rem;
    }
  `],
})
export class SetupComponent {
  private readonly gameState = inject(GameStateService);
  private readonly router = inject(Router);

  readonly selectedMode = signal<GameMode | null>(null);
  readonly magnifyingGlasses = signal(0);
  readonly spatulas = signal(0);

  selectMode(mode: GameMode): void {
    this.selectedMode.set(mode);
  }

  startRun(): void {
    const mode = this.selectedMode();
    if (!mode) return;

    const lupes = mode === 'new-game-plus' ? this.magnifyingGlasses() : 0;
    const spats = mode === 'new-game-plus' ? this.spatulas() : 0;

    this.gameState.initGame(mode, lupes, spats);
    this.router.navigate(['/board']);
  }

  openEditor(): void {
    this.router.navigate(['/editor']);
  }
}

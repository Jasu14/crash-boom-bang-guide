import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';
import { GameStateService } from '../../core/services/game-state.service';

@Component({
  selector: 'app-level-complete',
  imports: [TranslatePipe],
  template: `
    <div class="complete-container">
      <div class="complete-card card">
        <div class="trophy">&#127942;</div>
        <h2>{{ 'levelComplete.title' | translate }}</h2>
        <p class="level-name">
          {{ 'levelComplete.levelCleared' | translate:{ level: currentLevelName() } }}
        </p>

        @if (gameState.isLastLevel()) {
          <div class="all-complete">
            <p>{{ 'levelComplete.allComplete' | translate }}</p>
            <button class="btn-primary" (click)="backToSetup()">
              {{ 'levelComplete.backToSetup' | translate }}
            </button>
          </div>
        } @else {
          <button class="btn-primary" (click)="nextLevel()">
            {{ 'levelComplete.nextLevel' | translate }}
          </button>
        }
      </div>
    </div>
  `,
  styles: [`
    .complete-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 60vh;
    }
    .complete-card {
      text-align: center;
      max-width: 450px;
      width: 100%;
      padding: 3rem 2rem;
    }
    .trophy {
      font-size: 4rem;
      margin-bottom: 1rem;
    }
    h2 {
      font-size: 1.75rem;
      font-weight: 800;
      color: var(--color-orange);
      margin-bottom: 0.5rem;
    }
    .level-name {
      font-size: 1.1rem;
      color: var(--text-secondary);
      margin-bottom: 2rem;
    }
    .all-complete p {
      font-size: 1.1rem;
      color: var(--color-yellow);
      margin-bottom: 1.5rem;
    }
  `],
})
export class LevelCompleteComponent {
  protected readonly gameState = inject(GameStateService);
  private readonly router = inject(Router);
  private readonly translation = inject(TranslationService);

  currentLevelName(): string {
    const levelId = this.gameState.currentLevelId();
    return this.translation.t(`levels.${levelId}`);
  }

  nextLevel(): void {
    this.gameState.advanceLevel();
    this.router.navigate(['/board']);
  }

  backToSetup(): void {
    this.gameState.resetGame();
    this.router.navigate(['/setup']);
  }
}

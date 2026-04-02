import { Component, input, inject } from '@angular/core';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';
import { Recommendation, RiskAssessment, RiskLevel } from '../../core/models/strategy.model';
import { ForcedMoveItems } from '../../core/models/game-state.model';

@Component({
  selector: 'app-strategy-panel',
  imports: [TranslatePipe],
  template: `
    <div class="card strategy">
      <h3 class="card-title">{{ 'strategy.title' | translate }}</h3>

      @if (recommendation(); as rec) {
        <!-- Risk table -->
        <div class="risk-table">
          <div class="risk-header">
            <span>{{ 'strategy.distance' | translate }}</span>
            <span>{{ 'strategy.risk' | translate }}</span>
          </div>
          @for (risk of rec.risks; track risk.distance) {
            <div class="risk-row" [class]="'risk-' + risk.classification">
              <span class="distance-num">{{ risk.distance }}</span>
              <span class="risk-label">{{ getRiskLabel(risk.classification) }}</span>
              <span class="tile-names">
                @for (path of risk.safePaths.concat(risk.dangerousPaths); track $index) {
                  <span class="tile-tag" [class.danger-tag]="isDangerPath(path, risk)">
                    {{ path.terminalTile.id }}
                  </span>
                }
              </span>
            </div>
          }
        </div>

        <!-- Recommendation -->
        <div class="recommendation" [class]="'rec-' + rec.action">
          <div class="rec-label">{{ 'strategy.recommendation' | translate }}</div>
          <div class="rec-text">
            @if (rec.action === 'roll') {
              {{ 'strategy.roll' | translate }}
            } @else {
              {{ 'strategy.useItem' | translate }}:
              {{ 'strategy.items.move' + rec.item | translate }}
              ({{ rec.item }} {{ 'strategy.steps' | translate }})
            }
          </div>
          @if (rec.goalReachableAt) {
            <div class="rec-goal">
              {{ 'strategy.goalReachable' | translate }} {{ rec.goalReachableAt }}!
            </div>
          }
        </div>

        <!-- Available items -->
        <div class="items-available">
          <div class="item-slot" [class.has-item]="items().move1 > 0">
            {{ 'strategy.items.move1' | translate }}: {{ items().move1 }}
          </div>
          <div class="item-slot" [class.has-item]="items().move3 > 0">
            {{ 'strategy.items.move3' | translate }}: {{ items().move3 }}
          </div>
          <div class="item-slot" [class.has-item]="items().move6 > 0">
            {{ 'strategy.items.move6' | translate }}: {{ items().move6 }}
          </div>
        </div>
      } @else {
        <p class="no-rec">{{ 'board.noPosition' | translate }}</p>
      }
    </div>
  `,
  styles: [`
    .strategy { font-size: 0.9rem; }
    .risk-table {
      display: flex;
      flex-direction: column;
      gap: 2px;
      margin-bottom: 1rem;
    }
    .risk-header {
      display: grid;
      grid-template-columns: 50px 1fr;
      gap: 0.5rem;
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--text-muted);
      text-transform: uppercase;
      padding: 0 0.5rem 0.25rem;
    }
    .risk-row {
      display: grid;
      grid-template-columns: 50px 1fr auto;
      gap: 0.5rem;
      align-items: center;
      padding: 0.4rem 0.5rem;
      border-radius: 4px;
      background: var(--bg-secondary);
    }
    .distance-num {
      font-weight: 800;
      font-size: 1rem;
      text-align: center;
    }
    .risk-safe { border-left: 3px solid var(--color-green); }
    .risk-safe .distance-num { color: var(--color-green); }
    .risk-avoidable-danger { border-left: 3px solid var(--color-yellow); }
    .risk-avoidable-danger .distance-num { color: var(--color-yellow); }
    .risk-forced-danger { border-left: 3px solid var(--color-red); }
    .risk-forced-danger .distance-num { color: var(--color-red); }
    .risk-label {
      font-size: 0.8rem;
      font-weight: 600;
    }
    .tile-names {
      display: flex;
      flex-wrap: wrap;
      gap: 3px;
    }
    .tile-tag {
      font-size: 0.7rem;
      padding: 1px 5px;
      border-radius: 3px;
      background: rgba(67, 160, 71, 0.2);
      color: var(--color-green-light);
    }
    .danger-tag {
      background: rgba(229, 57, 53, 0.2);
      color: var(--color-red);
    }
    .recommendation {
      padding: 0.75rem;
      border-radius: 6px;
      margin-bottom: 0.75rem;
    }
    .rec-roll {
      background: rgba(67, 160, 71, 0.15);
      border: 1px solid rgba(67, 160, 71, 0.3);
    }
    .rec-use-item {
      background: rgba(255, 215, 0, 0.1);
      border: 1px solid rgba(255, 215, 0, 0.3);
    }
    .rec-label {
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--text-muted);
      text-transform: uppercase;
      margin-bottom: 0.25rem;
    }
    .rec-text {
      font-weight: 700;
      font-size: 0.95rem;
    }
    .rec-goal {
      margin-top: 0.35rem;
      font-size: 0.85rem;
      color: var(--color-yellow);
      font-weight: 700;
    }
    .items-available {
      display: flex;
      gap: 0.5rem;
    }
    .item-slot {
      flex: 1;
      text-align: center;
      padding: 0.4rem;
      border-radius: 4px;
      background: var(--bg-secondary);
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--text-muted);
    }
    .item-slot.has-item {
      color: var(--color-orange);
      border: 1px solid rgba(255, 123, 0, 0.3);
    }
    .no-rec {
      color: var(--text-muted);
      text-align: center;
      padding: 1rem 0;
      font-style: italic;
    }
  `],
})
export class StrategyPanelComponent {
  private readonly translation = inject(TranslationService);

  readonly recommendation = input<Recommendation | null>(null);
  readonly items = input.required<ForcedMoveItems>();

  getRiskLabel(classification: RiskLevel): string {
    const keyMap: Record<RiskLevel, string> = {
      safe: 'strategy.safe',
      'avoidable-danger': 'strategy.avoidableDanger',
      'forced-danger': 'strategy.forcedDanger',
    };
    return this.translation.t(keyMap[classification]);
  }

  isDangerPath(
    path: { terminalTile: { id: string; type: string } },
    risk: RiskAssessment,
  ): boolean {
    return risk.dangerousPaths.some((dp) => dp.terminalTile.id === path.terminalTile.id);
  }
}

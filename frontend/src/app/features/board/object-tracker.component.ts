import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';
import { KeyObjectState } from '../../core/models/game-state.model';
import { BoardMap, allTiles } from '../../core/models/tile.model';
import { inject } from '@angular/core';

@Component({
  selector: 'app-object-tracker',
  imports: [TranslatePipe],
  template: `
    <div class="card tracker">
      <h3 class="card-title">{{ 'board.keyObjects' | translate }}</h3>

      <div class="item-counts">
        <div class="item-count">
          <span class="item-emoji">&#128269;</span>
          <span>{{ magnifyingGlasses() }}</span>
          <button
            class="btn-small"
            [disabled]="magnifyingGlasses() <= 0"
            (click)="useLupa.emit()"
          >{{ 'board.useLupa' | translate }}</button>
        </div>
        <div class="item-count">
          <span class="item-emoji">&#129483;</span>
          <span>{{ spatulas() }}</span>
          <span class="label">{{ 'board.spatulasLeft' | translate }}</span>
        </div>
      </div>

      <div class="object-list">
        @for (obj of keyObjects(); track obj.tileId) {
          <div class="object-row" [class]="'status-' + obj.status">
            <button class="obj-btn" (click)="cycleObject.emit(obj.tileId)">
              <span class="obj-tile">{{ getTileLabel(obj.tileId) }}</span>
              <span class="obj-status-badge">
                {{ 'board.object' + capitalize(obj.status) | translate }}
              </span>
            </button>

            @if (obj.needsFlip) {
              <button
                class="btn-flip"
                [disabled]="spatulas() <= 0"
                (click)="flipTile.emit(obj.tileId)"
              >
                {{ 'board.flipTile' | translate }}
              </button>
            }

            @if (!obj.needsFlip && getTileType(obj.tileId) === 'minigame') {
              <span class="flipped-badge">{{ 'board.flipped' | translate }}</span>
            }
          </div>
        }

        @if (keyObjects().length === 0) {
          <p class="empty">No key object spawn tiles on this board.</p>
        }

        @if (allCollected()) {
          <div class="all-collected">
            {{ 'board.allObjectsCollected' | translate }}
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .tracker {
      font-size: 0.9rem;
    }
    .item-counts {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-bottom: 1rem;
      padding-bottom: 1rem;
      border-bottom: 1px solid rgba(255, 123, 0, 0.15);
    }
    .item-count {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .item-emoji { font-size: 1.2rem; }
    .item-count .label {
      font-size: 0.8rem;
      color: var(--text-muted);
    }
    .btn-small {
      font-size: 0.75rem;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      background: var(--color-orange);
      color: #fff;
      font-weight: 600;
    }
    .btn-small:disabled {
      background: var(--text-muted);
      cursor: not-allowed;
    }
    .object-list {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    .object-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .obj-btn {
      flex: 1;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.5rem 0.75rem;
      border-radius: 6px;
      background: var(--bg-secondary);
      color: var(--text-primary);
      font-size: 0.85rem;
    }
    .obj-btn:hover {
      background: var(--bg-card-hover);
    }
    .obj-tile {
      font-weight: 600;
    }
    .obj-status-badge {
      font-size: 0.75rem;
      font-weight: 600;
      padding: 0.15rem 0.5rem;
      border-radius: 4px;
    }
    .status-possible .obj-status-badge {
      background: rgba(112, 112, 144, 0.3);
      color: var(--text-muted);
    }
    .status-confirmed .obj-status-badge {
      background: rgba(255, 215, 0, 0.2);
      color: var(--color-yellow);
    }
    .status-collected .obj-status-badge {
      background: rgba(67, 160, 71, 0.2);
      color: var(--color-green);
    }
    .btn-flip {
      font-size: 0.7rem;
      padding: 0.2rem 0.4rem;
      border-radius: 4px;
      background: var(--color-purple);
      color: #fff;
      font-weight: 600;
      white-space: nowrap;
    }
    .btn-flip:disabled {
      background: var(--text-muted);
      cursor: not-allowed;
    }
    .flipped-badge {
      font-size: 0.7rem;
      color: var(--color-green-light);
      font-weight: 600;
    }
    .empty {
      color: var(--text-muted);
      font-size: 0.85rem;
      text-align: center;
      padding: 1rem 0;
    }
    .all-collected {
      text-align: center;
      padding: 0.75rem;
      background: rgba(67, 160, 71, 0.15);
      border-radius: 6px;
      color: var(--color-green);
      font-weight: 700;
      margin-top: 0.5rem;
    }
  `],
})
export class ObjectTrackerComponent {
  private readonly translation = inject(TranslationService);

  readonly keyObjects = input.required<KeyObjectState[]>();
  readonly spatulas = input.required<number>();
  readonly magnifyingGlasses = input.required<number>();
  readonly board = input.required<BoardMap>();

  readonly cycleObject = output<string>();
  readonly flipTile = output<string>();
  readonly useLupa = output<void>();

  allCollected(): boolean {
    const objs = this.keyObjects();
    const boardData = this.board();
    if (!boardData.keyObjectCount || objs.length === 0) return false;
    const collected = objs.filter((o) => o.status === 'collected').length;
    return collected >= boardData.keyObjectCount;
  }

  getTileLabel(tileId: string): string {
    const tile = allTiles(this.board()).find((t) => t.id === tileId);
    if (tile?.label) {
      return this.translation.localized(tile.label);
    }
    return tileId;
  }

  getTileType(tileId: string): string {
    return allTiles(this.board()).find((t) => t.id === tileId)?.type ?? 'normal';
  }

  capitalize(s: string): string {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
}

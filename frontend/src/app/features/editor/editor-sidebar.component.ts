import { Component, input, output, inject, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';
import { BoardMap, Tile, TileType } from '../../core/models/tile.model';

export interface BoardMetaUpdate {
  field: string;
  value: string | number;
}
export interface TileUpdate {
  tileId: string;
  field: string;
  value: unknown;
}

@Component({
  selector: 'app-editor-sidebar',
  imports: [FormsModule, TranslatePipe],
  template: `
    <div class="sidebar-scroll">
      <!-- Board Settings -->
      <section class="card sidebar-section">
        <h3 class="card-title">{{ 'editor.boardSettings' | translate }}</h3>
        <div class="field">
          <label>{{ 'editor.id' | translate }}</label>
          <input [ngModel]="board().id" (ngModelChange)="metaUpdate.emit({field:'id',value:$event})" />
        </div>
        <div class="field">
          <label>{{ 'editor.nameEn' | translate }}</label>
          <input [ngModel]="board().name['en']||''" (ngModelChange)="metaUpdate.emit({field:'name.en',value:$event})" />
        </div>
        <div class="field">
          <label>{{ 'editor.nameEs' | translate }}</label>
          <input [ngModel]="board().name['es']||''" (ngModelChange)="metaUpdate.emit({field:'name.es',value:$event})" />
        </div>
        <div class="field">
          <label>{{ 'editor.winCondition' | translate }}</label>
          <select [ngModel]="board().winCondition" (ngModelChange)="metaUpdate.emit({field:'winCondition',value:$event})">
            <option value="goal">{{ 'editor.winConditions.goal' | translate }}</option>
            <option value="collect">{{ 'editor.winConditions.collect' | translate }}</option>
            <option value="manual">{{ 'editor.winConditions.manual' | translate }}</option>
          </select>
        </div>
        <div class="field">
          <label>{{ 'editor.startTile' | translate }}</label>
          <select [ngModel]="board().startTileId" (ngModelChange)="metaUpdate.emit({field:'startTileId',value:$event})">
            <option value="">--</option>
            @for (t of board().tiles; track t.id) {
              <option [value]="t.id">{{ t.id }}</option>
            }
          </select>
        </div>
        @if (board().winCondition === 'goal') {
          <div class="field">
            <label>{{ 'editor.goalTile' | translate }}</label>
            <select [ngModel]="board().goalTileId||''" (ngModelChange)="metaUpdate.emit({field:'goalTileId',value:$event})">
              <option value="">--</option>
              @for (t of board().tiles; track t.id) {
                <option [value]="t.id">{{ t.id }}</option>
              }
            </select>
          </div>
        }
        <div class="field">
          <label>{{ 'editor.keyObjects' | translate }}</label>
          <input type="number" min="0" [ngModel]="board().keyObjectCount||0"
            (ngModelChange)="metaUpdate.emit({field:'keyObjectCount',value:$event})" />
        </div>
      </section>

      <!-- Tile Properties -->
      <section class="card sidebar-section">
        <h3 class="card-title">{{ 'editor.tileProperties' | translate }}</h3>
        @if (selectedTile(); as tile) {
          <div class="field">
            <label>{{ 'editor.id' | translate }}</label>
            <input [ngModel]="tile.id" (ngModelChange)="tileUpdate.emit({tileId:tile.id,field:'id',value:$event})" />
          </div>
          <div class="field">
            <label>{{ 'editor.type' | translate }}</label>
            <select [ngModel]="tile.type" (ngModelChange)="tileUpdate.emit({tileId:tile.id,field:'type',value:$event})">
              @for (tt of tileTypes; track tt) {
                <option [value]="tt">{{ 'board.tileTypes.' + tt | translate }}</option>
              }
            </select>
          </div>
          <div class="field-row">
            <label class="checkbox-label">
              <input type="checkbox" [ngModel]="tile.isKeySpawn"
                (ngModelChange)="tileUpdate.emit({tileId:tile.id,field:'isKeySpawn',value:$event})" />
              {{ 'editor.keySpawn' | translate }}
            </label>
            <label class="checkbox-label">
              <input type="checkbox" [ngModel]="tile.bidirectional !== false"
                (ngModelChange)="tileUpdate.emit({tileId:tile.id,field:'bidirectional',value:$event})" />
              {{ 'editor.bidirectional' | translate }}
            </label>
          </div>
          <div class="field">
            <label>{{ 'editor.labelEn' | translate }}</label>
            <input [ngModel]="tile.label?.['en']||''"
              (ngModelChange)="tileUpdate.emit({tileId:tile.id,field:'label.en',value:$event})" />
          </div>
          <div class="field">
            <label>{{ 'editor.labelEs' | translate }}</label>
            <input [ngModel]="tile.label?.['es']||''"
              (ngModelChange)="tileUpdate.emit({tileId:tile.id,field:'label.es',value:$event})" />
          </div>
          <div class="field">
            <label>{{ 'editor.descEn' | translate }}</label>
            <input [ngModel]="tile.description?.['en']||''"
              (ngModelChange)="tileUpdate.emit({tileId:tile.id,field:'description.en',value:$event})" />
          </div>
          <div class="field">
            <label>{{ 'editor.descEs' | translate }}</label>
            <input [ngModel]="tile.description?.['es']||''"
              (ngModelChange)="tileUpdate.emit({tileId:tile.id,field:'description.es',value:$event})" />
          </div>
          <div class="field">
            <label>{{ 'editor.connections' | translate }}</label>
            <div class="conn-list">
              @for (nid of tile.next; track nid) {
                <span class="conn-chip">
                  {{ nid }}
                  <button class="conn-remove" (click)="tileUpdate.emit({tileId:tile.id,field:'removeNext',value:nid})">x</button>
                </span>
              }
              @if (tile.next.length === 0) {
                <span class="no-conn">--</span>
              }
            </div>
          </div>
          <div class="field coords">
            x: {{ tile.x }}, y: {{ tile.y }}
          </div>
        } @else {
          <p class="no-sel">{{ 'editor.noSelection' | translate }}</p>
        }
      </section>

      <!-- Hints -->
      <div class="hints">
        <p>{{ 'editor.connectHint' | translate }}</p>
        <p>{{ 'editor.disconnectHint' | translate }}</p>
        <p>{{ 'editor.deleteHint' | translate }}</p>
      </div>
    </div>
  `,
  styles: [`
    .sidebar-scroll { display: flex; flex-direction: column; gap: 0.75rem; max-height: 600px; overflow-y: auto; }
    .sidebar-section { padding: 1rem; font-size: 0.85rem; }
    .field { display: flex; flex-direction: column; gap: 2px; margin-bottom: 0.5rem; }
    .field label { font-size: 0.75rem; color: var(--text-muted); font-weight: 600; text-transform: uppercase; }
    .field input, .field select {
      font-family: inherit; font-size: 0.85rem; padding: 0.35rem 0.5rem;
      border-radius: 4px; border: 1px solid rgba(255,123,0,0.2);
      background: var(--bg-secondary); color: var(--text-primary); width: 100%;
    }
    .field select { cursor: pointer; }
    .field input:focus, .field select:focus { outline: none; border-color: var(--color-orange); }
    .field-row { display: flex; gap: 1rem; margin-bottom: 0.5rem; }
    .checkbox-label { display: flex; align-items: center; gap: 0.35rem; font-size: 0.85rem; color: var(--text-primary); cursor: pointer; }
    .conn-list { display: flex; flex-wrap: wrap; gap: 4px; }
    .conn-chip {
      display: flex; align-items: center; gap: 3px;
      background: rgba(255,123,0,0.15); color: var(--color-orange);
      padding: 2px 8px; border-radius: 4px; font-size: 0.8rem; font-weight: 600;
    }
    .conn-remove {
      background: none; color: var(--color-red); font-size: 0.75rem;
      font-weight: 800; padding: 0 2px; line-height: 1;
    }
    .no-conn { color: var(--text-muted); font-size: 0.8rem; }
    .coords { color: var(--text-muted); font-size: 0.8rem; font-family: monospace; }
    .no-sel { color: var(--text-muted); text-align: center; padding: 1rem 0; font-style: italic; font-size: 0.85rem; }
    .hints { font-size: 0.75rem; color: var(--text-muted); padding: 0 0.25rem; }
    .hints p { margin-bottom: 2px; }
  `],
})
export class EditorSidebarComponent {
  readonly board = input.required<BoardMap>();
  readonly selectedTileId = input<string | null>(null);

  readonly metaUpdate = output<BoardMetaUpdate>();
  readonly tileUpdate = output<TileUpdate>();

  readonly tileTypes: TileType[] = [
    'normal', 'start', 'goal', 'intersection', 'item',
    'points-plus', 'points-minus', 'minigame', 'danger',
    'event', 'cage',
  ];

  readonly selectedTile = computed(() => {
    const id = this.selectedTileId();
    if (!id) return null;
    return this.board().tiles.find(t => t.id === id) ?? null;
  });
}

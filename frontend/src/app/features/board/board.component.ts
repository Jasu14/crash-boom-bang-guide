import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';
import { GameStateService } from '../../core/services/game-state.service';
import { MapLoaderService } from '../../core/services/map-loader.service';
import { PathfinderService } from '../../core/services/pathfinder.service';
import { StrategyService } from '../../core/services/strategy.service';
import { BoardMap, Tile, subZoneAsBoard } from '../../core/models/tile.model';
import { Recommendation, RiskAssessment } from '../../core/models/strategy.model';
import { BoardMapComponent, TileClickEvent } from './board-map.component';
import { ObjectTrackerComponent } from './object-tracker.component';
import { StrategyPanelComponent } from './strategy-panel.component';

@Component({
  selector: 'app-board',
  imports: [
    TranslatePipe,
    BoardMapComponent,
    ObjectTrackerComponent,
    StrategyPanelComponent,
  ],
  template: `
    @if (board(); as boardData) {
      <div class="board-layout">
        <div class="board-header">
          <h2>
            {{ 'board.level' | translate }} {{ gameState.currentLevelIndex() + 1 }}:
            {{ translation.localized(boardData.name) }}
          </h2>
          <div class="header-actions">
            <button class="btn-danger" (click)="restartRun()">
              {{ 'board.restart' | translate }}
            </button>
            <button class="btn-secondary" (click)="completeLevel()">
              {{ 'board.advanceBoard' | translate }}
            </button>
          </div>
        </div>

        @if (boardData.subZones?.length) {
          <div class="zone-toggle">
            <button
              class="zone-btn"
              [class.active]="viewZone() === 'main'"
              (click)="viewZone.set('main')"
            >
              {{ 'board.mainZone' | translate }}
            </button>
            @for (zone of boardData.subZones; track zone.id) {
              <button
                class="zone-btn"
                [class.active]="viewZone() === zone.id"
                (click)="viewZone.set(zone.id)"
              >
                {{ translation.localized(zone.name) }}
              </button>
            }
            @if (gameState.currentZone() !== 'main') {
              <span class="zone-warning">{{ 'board.cageWarning' | translate }}</span>
            }
          </div>
        }

        <div class="board-content">
          <div class="board-main">
            <app-board-map
              [board]="displayBoard() ?? boardData"
              [currentTileId]="gameState.currentTileId()"
              [objectStatuses]="objectStatusMap()"
              [flippedTileIds]="gameState.flippedTiles()"
              [reachableTileIds]="reachableTileMap()"
              (tileClick)="onTileClick($event)"
            />

            <div class="board-legend">
              <span class="legend-item">
                <span class="legend-dot" style="background: var(--tile-start)"></span>
                {{ 'board.tileTypes.start' | translate }}
              </span>
              <span class="legend-item">
                <span class="legend-dot" style="background: var(--tile-normal)"></span>
                {{ 'board.tileTypes.normal' | translate }}
              </span>
              <span class="legend-item">
                <span class="legend-dot" style="background: var(--tile-item)"></span>
                {{ 'board.tileTypes.item' | translate }}
              </span>
              <span class="legend-item">
                <span class="legend-dot" style="background: var(--tile-points-plus)"></span>
                {{ 'board.tileTypes.points-plus' | translate }}
              </span>
              <span class="legend-item">
                <span class="legend-dot" style="background: var(--tile-points-minus)"></span>
                {{ 'board.tileTypes.points-minus' | translate }}
              </span>
              <span class="legend-item">
                <span class="legend-dot" style="background: var(--tile-minigame)"></span>
                {{ 'board.tileTypes.minigame' | translate }}
              </span>
              <span class="legend-item">
                <span class="legend-dot legend-square" style="background: var(--tile-cage)"></span>
                {{ 'board.tileTypes.cage' | translate }}
              </span>
              <span class="legend-item">
                <span class="legend-dot" style="background: var(--tile-goal)"></span>
                {{ 'board.tileTypes.goal' | translate }}
              </span>
              <span class="legend-hint">
                Click = position | Shift+Click = mark object | Ctrl+Click = flip tile
              </span>
            </div>
          </div>

          <div class="board-sidebar">
            <app-strategy-panel
              [recommendation]="recommendation()"
              [items]="gameState.items()"
            />

            <app-object-tracker
              [keyObjects]="gameState.keyObjects()"
              [spatulas]="gameState.spatulas()"
              [magnifyingGlasses]="gameState.magnifyingGlasses()"
              [board]="boardData"
              (cycleObject)="cycleObject($event)"
              (flipTile)="flipTile($event)"
              (useLupa)="useLupa()"
            />
          </div>
        </div>
      </div>
    } @else {
      <div class="loading">Loading map...</div>
    }
  `,
  styles: [`
    .board-layout {
      max-width: 1400px;
      margin: 0 auto;
    }
    .board-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 1rem;
    }
    .header-actions {
      display: flex;
      gap: 0.5rem;
    }
    .board-header h2 {
      font-size: 1.5rem;
      font-weight: 800;
      color: var(--color-orange);
    }
    .board-content {
      display: grid;
      grid-template-columns: 1fr 340px;
      gap: 1rem;
      align-items: start;
    }
    .board-main {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .board-sidebar {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .board-legend {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      align-items: center;
      padding: 0.5rem 0.75rem;
      background: var(--bg-card);
      border-radius: var(--border-radius);
      font-size: 0.8rem;
    }
    .legend-item {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      color: var(--text-secondary);
    }
    .legend-dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      display: inline-block;
    }
    .legend-square {
      border-radius: 3px;
    }
    .legend-hint {
      color: var(--text-muted);
      font-size: 0.75rem;
      font-style: italic;
      margin-left: auto;
    }
    .zone-toggle {
      display: flex;
      align-items: center;
      gap: 0;
      margin-bottom: 0.75rem;
    }
    .zone-btn {
      padding: 0.5rem 1.25rem;
      font-size: 0.85rem;
      font-weight: 700;
      background: var(--bg-card);
      color: var(--text-muted);
      border: 2px solid rgba(255, 123, 0, 0.2);
      transition: all 0.15s;
    }
    .zone-btn {
      border-right: none;
      border-radius: 0;
    }
    .zone-btn:first-child {
      border-radius: var(--border-radius) 0 0 var(--border-radius);
    }
    .zone-btn:last-of-type {
      border-radius: 0 var(--border-radius) var(--border-radius) 0;
      border-right: 2px solid rgba(255, 123, 0, 0.2);
    }
    .zone-btn.active + .zone-btn,
    .zone-btn:last-of-type.active {
      border-right-color: var(--color-orange);
    }
    .zone-btn.active {
      background: var(--color-orange);
      color: #fff;
      border-color: var(--color-orange);
    }
    .zone-btn:not(.active):hover {
      background: var(--bg-card-hover);
      color: var(--text-primary);
    }
    .zone-warning {
      margin-left: 0.75rem;
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--color-red);
      animation: pulse 1.5s ease-in-out infinite;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
    .loading {
      text-align: center;
      padding: 4rem;
      color: var(--text-muted);
      font-size: 1.25rem;
    }
  `],
})
export class BoardComponent implements OnInit {
  protected readonly gameState = inject(GameStateService);
  protected readonly translation = inject(TranslationService);
  private readonly mapLoader = inject(MapLoaderService);
  private readonly pathfinder = inject(PathfinderService);
  private readonly strategy = inject(StrategyService);
  private readonly router = inject(Router);

  readonly board = signal<BoardMap | null>(null);
  readonly viewZone = signal<string>('main');
  readonly recommendation = signal<Recommendation | null>(null);

  readonly displayBoard = computed(() => {
    const boardData = this.board();
    if (!boardData) return null;
    const zone = this.viewZone();
    if (zone !== 'main') {
      return subZoneAsBoard(boardData, zone) ?? boardData;
    }
    return boardData;
  });

  readonly objectStatusMap = computed(() => {
    const map = new Map<string, string>();
    for (const obj of this.gameState.keyObjects()) {
      map.set(obj.tileId, obj.status);
    }
    return map;
  });

  readonly reachableTileMap = computed(() => {
    const map = new Map<string, string>();
    const rec = this.recommendation();
    if (!rec) return map;
    for (const risk of rec.risks) {
      for (const path of [...risk.safePaths, ...risk.dangerousPaths]) {
        const existing = map.get(path.terminalTile.id);
        if (!existing || risk.classification === 'forced-danger') {
          map.set(path.terminalTile.id, risk.classification);
        }
      }
    }
    return map;
  });

  async ngOnInit(): Promise<void> {
    const levelId = this.gameState.currentLevelId();
    try {
      const boardData = await this.mapLoader.loadMap(levelId);
      this.board.set(boardData);
      this.gameState.initKeyObjects(boardData);
      this.updateStrategy();
    } catch {
      console.error(`Failed to load map: ${levelId}`);
    }
  }

  onTileClick(event: TileClickEvent): void {
    switch (event.action) {
      case 'set-position':
        this.gameState.setCurrentTile(event.tile.id, this.board()!);
        this.viewZone.set(this.gameState.currentZone());
        this.updateStrategy();
        break;
      case 'cycle-object':
        this.gameState.cycleKeyObjectStatus(event.tile.id);
        break;
      case 'flip-tile':
        this.gameState.flipTile(event.tile.id);
        break;
    }
  }

  cycleObject(tileId: string): void {
    this.gameState.cycleKeyObjectStatus(tileId);
  }

  flipTile(tileId: string): void {
    this.gameState.flipTile(tileId);
  }

  useLupa(): void {
    this.gameState.useMagnifyingGlass();
  }

  restartRun(): void {
    this.gameState.resetGame();
    this.router.navigate(['/setup']);
  }

  completeLevel(): void {
    this.router.navigate(['/level-complete']);
  }

  private updateStrategy(): void {
    const boardData = this.displayBoard();
    const currentTile = this.gameState.currentTileId();
    if (!boardData || !currentTile) {
      this.recommendation.set(null);
      return;
    }
    const reachability = this.pathfinder.computeReachability(boardData, currentTile);
    const rec = this.strategy.recommend(reachability, this.gameState.items());
    this.recommendation.set(rec);
  }
}

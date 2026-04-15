import { Component, input, output, computed } from '@angular/core';
import { BoardMap, Tile, buildAdjacency } from '../../core/models/tile.model';

export interface TileClickEvent {
  tile: Tile;
  action: 'set-position' | 'cycle-object' | 'flip-tile';
}

@Component({
  selector: 'app-board-map',
  template: `
    <div class="board-map-wrapper">
      <svg
        [attr.viewBox]="viewBox()"
        class="board-svg"
        preserveAspectRatio="xMidYMid meet"
      >
        <!-- Arrow marker definition -->
        <defs>
          <marker id="arrow" viewBox="0 0 10 6" refX="10" refY="3"
            markerWidth="8" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,3 L0,6 Z" fill="rgba(255,123,0,0.5)" />
          </marker>
          <marker id="arrow-back" viewBox="0 0 10 6" refX="10" refY="3"
            markerWidth="8" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,3 L0,6 Z" fill="rgba(100,180,255,0.5)" />
          </marker>
        </defs>

        <!-- Connection lines with arrows -->
        @for (conn of connections(); track conn.from + '-' + conn.to) {
          <line
            [attr.x1]="conn.x1 + conn.offsetX"
            [attr.y1]="conn.y1 + conn.offsetY"
            [attr.x2]="conn.x2 + conn.offsetX"
            [attr.y2]="conn.y2 + conn.offsetY"
            [class]="conn.backward ? 'connection-line connection-backward' : 'connection-line'"
            [attr.marker-end]="conn.backward ? 'url(#arrow-back)' : 'url(#arrow)'"
          />
        }

        <!-- Tiles -->
        @for (tile of board().tiles; track tile.id) {
          <g
            [class]="tile.type === 'intersection' ? 'tile-group tile-no-click' : 'tile-group'"
            [class.tile-current]="tile.id === currentTileId()"
            [class.tile-reachable]="isReachable(tile.id)"
            (click)="tile.type !== 'intersection' && onTileClick(tile, $event)"
          >
            <!-- Reachable highlight ring -->
            @if (isReachable(tile.id)) {
              <circle
                [attr.cx]="tile.x"
                [attr.cy]="tile.y"
                [attr.r]="tileRadius + 6"
                class="reachable-ring"
                [class.reachable-safe]="getReachableRisk(tile.id) === 'safe'"
                [class.reachable-avoidable]="getReachableRisk(tile.id) === 'avoidable-danger'"
                [class.reachable-danger]="getReachableRisk(tile.id) === 'forced-danger'"
              />
            }

            <!-- Current position ring -->
            @if (tile.id === currentTileId()) {
              <circle
                [attr.cx]="tile.x"
                [attr.cy]="tile.y"
                [attr.r]="tileRadius + 4"
                class="current-ring"
              />
            }

            <!-- Cage: square shape -->
            @if (getEffectiveType(tile) === 'cage') {
              <rect
                [attr.x]="tile.x - tileRadius"
                [attr.y]="tile.y - tileRadius"
                [attr.width]="tileRadius * 2"
                [attr.height]="tileRadius * 2"
                rx="4"
                class="tile tile-cage"
              />
            } @else if (tile.type === 'intersection') {
              <!-- Intersection: diamond shape -->
              <rect
                [attr.x]="tile.x - 12"
                [attr.y]="tile.y - 12"
                width="24"
                height="24"
                rx="3"
                class="tile tile-intersection"
                [attr.transform]="'rotate(45 ' + tile.x + ' ' + tile.y + ')'"
              />
            } @else {
              <!-- Main tile circle -->
              <circle
                [attr.cx]="tile.x"
                [attr.cy]="tile.y"
                [attr.r]="tileRadius"
                [class]="'tile tile-' + getEffectiveType(tile)"
              />
            }

            <!-- Key spawn indicator -->
            @if (tile.isKeySpawn) {
              <text
                [attr.x]="tile.x"
                [attr.y]="tile.y - tileRadius - 6"
                class="key-spawn-icon"
                text-anchor="middle"
              >&#128270;</text>

              <!-- Object status indicator -->
              @if (getObjectStatus(tile.id); as status) {
                <circle
                  [attr.cx]="tile.x + tileRadius - 2"
                  [attr.cy]="tile.y - tileRadius + 2"
                  r="6"
                  [class]="'status-dot status-' + status"
                />
              }
            }

            <!-- Flipped indicator -->
            @if (isFlipped(tile.id)) {
              <circle
                [attr.cx]="tile.x"
                [attr.cy]="tile.y"
                [attr.r]="tileRadius + 2"
                class="flipped-ring"
              />
              <text
                [attr.x]="tile.x"
                [attr.y]="tile.y + tileRadius + 15"
                class="flipped-label"
                text-anchor="middle"
              >&#10003;</text>
            }

            <!-- Tile label -->
            <text
              [attr.x]="tile.x"
              [attr.y]="tile.y + 4"
              class="tile-label"
              text-anchor="middle"
            >{{ tile.id }}</text>
          </g>
        }
      </svg>
    </div>
  `,
  styles: [`
    .board-map-wrapper {
      width: 100%;
      overflow: auto;
      border-radius: var(--border-radius);
      background: var(--bg-secondary);
      border: 1px solid rgba(255, 123, 0, 0.2);
    }
    .board-svg {
      width: 100%;
      min-height: 400px;
      display: block;
    }
    .connection-line {
      stroke: rgba(255, 123, 0, 0.35);
      stroke-width: 2;
      stroke-linecap: round;
    }
    .connection-backward {
      stroke: rgba(100, 180, 255, 0.35);
      stroke-dasharray: 6 3;
    }
    .tile-group {
      cursor: pointer;
    }
    .tile-no-click {
      cursor: default;
      pointer-events: none;
    }
    .tile-group:hover .tile {
      filter: brightness(1.3);
    }
    .tile {
      stroke: rgba(255, 255, 255, 0.2);
      stroke-width: 1.5;
      transition: filter 0.15s;
    }
    .tile-normal { fill: var(--tile-normal); }
    .tile-minigame { fill: var(--tile-minigame); }
    .tile-danger { fill: var(--tile-danger); }
    .tile-event { fill: var(--tile-event); }
    .tile-start { fill: var(--tile-start); }
    .tile-goal { fill: var(--tile-goal); }
    .tile-item { fill: var(--tile-item); }
    .tile-points-plus { fill: var(--tile-points-plus); }
    .tile-points-minus { fill: var(--tile-points-minus); }
    .tile-cage { fill: var(--tile-cage); stroke: rgba(255,255,255,0.3); stroke-width: 2; }
    .tile-intersection { fill: var(--tile-intersection); stroke: #fff; stroke-width: 2; }
    .current-ring {
      fill: none;
      stroke: #fff;
      stroke-width: 3;
      animation: pulse 1.5s ease-in-out infinite;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.4; }
    }
    .reachable-ring {
      fill: none;
      stroke-width: 2;
      stroke-dasharray: 4 3;
    }
    .reachable-safe { stroke: var(--color-green); }
    .reachable-avoidable { stroke: var(--color-yellow); }
    .reachable-danger { stroke: var(--color-red); }
    .key-spawn-icon {
      font-size: 14px;
      pointer-events: none;
    }
    .flipped-ring {
      fill: rgba(67, 160, 71, 0.15);
      stroke: var(--color-green);
      stroke-width: 2.5;
      stroke-dasharray: 5 3;
    }
    .flipped-label {
      font-size: 14px;
      fill: var(--color-green);
      font-weight: 700;
      pointer-events: none;
    }
    .status-dot {
      stroke: #fff;
      stroke-width: 1;
    }
    .status-possible { fill: var(--text-muted); }
    .status-confirmed { fill: var(--color-yellow); }
    .status-collected { fill: var(--color-green); }
    .tile-label {
      font-size: 10px;
      fill: #fff;
      font-weight: 700;
      pointer-events: none;
      text-shadow: 0 1px 2px rgba(0,0,0,0.8);
    }
  `],
})
export class BoardMapComponent {
  readonly board = input.required<BoardMap>();
  readonly currentTileId = input<string | null>(null);
  readonly objectStatuses = input<Map<string, string>>(new Map());
  readonly flippedTileIds = input<string[]>([]);
  readonly reachableTileIds = input<Map<string, string>>(new Map());

  readonly tileClick = output<TileClickEvent>();

  readonly tileRadius = 18;

  readonly viewBox = computed(() => {
    const tiles = this.board().tiles;
    if (tiles.length === 0) return '0 0 800 500';
    const padding = 50;
    const xs = tiles.map((t) => t.x);
    const ys = tiles.map((t) => t.y);
    const minX = Math.min(...xs) - padding;
    const minY = Math.min(...ys) - padding;
    const maxX = Math.max(...xs) + padding;
    const maxY = Math.max(...ys) + padding;
    return `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;
  });

  readonly connections = computed(() => {
    const boardData = this.board();
    const tileMap = new Map(boardData.tiles.map((t) => [t.id, t]));
    const adj = buildAdjacency(boardData);

    // Collect all forward edges to detect if a backward edge overlaps
    const forwardEdges = new Set<string>();
    for (const tile of boardData.tiles) {
      for (const nextId of tile.next) {
        forwardEdges.add(`${tile.id}|${nextId}`);
      }
    }

    const conns: {
      from: string; to: string;
      x1: number; y1: number; x2: number; y2: number;
      offsetX: number; offsetY: number;
      backward: boolean;
    }[] = [];

    const drawn = new Set<string>();

    for (const [tileId, entry] of adj) {
      const tile = tileMap.get(tileId);
      if (!tile) continue;

      for (const nextId of entry.forward) {
        const next = tileMap.get(nextId);
        if (!next) continue;
        const key = `${tileId}|${nextId}`;
        if (drawn.has(key)) continue;
        drawn.add(key);

        // Check if the reverse also exists (bidirectional pair)
        const hasReverse = entry.backward.includes(nextId)
          || forwardEdges.has(`${nextId}|${tileId}`);

        const offset = hasReverse
          ? this.perpOffset(tile, next, 1)
          : { x: 0, y: 0 };

        conns.push({
          from: tileId, to: nextId,
          x1: tile.x, y1: tile.y,
          x2: next.x, y2: next.y,
          offsetX: offset.x, offsetY: offset.y,
          backward: false,
        });
      }

      for (const backId of entry.backward) {
        const back = tileMap.get(backId);
        if (!back) continue;
        const key = `${tileId}|${backId}`;
        if (drawn.has(key)) continue;
        drawn.add(key);

        const offset = this.perpOffset(tile, back, -1);
        conns.push({
          from: tileId, to: backId,
          x1: tile.x, y1: tile.y,
          x2: back.x, y2: back.y,
          offsetX: offset.x, offsetY: offset.y,
          backward: true,
        });
      }
    }
    return conns;
  });

  getEffectiveType(tile: Tile): string {
    if (tile.type === 'minigame' && this.flippedTileIds().includes(tile.id)) {
      return 'normal';
    }
    return tile.type;
  }

  getObjectStatus(tileId: string): string | null {
    return this.objectStatuses().get(tileId) ?? null;
  }

  isFlipped(tileId: string): boolean {
    return this.flippedTileIds().includes(tileId);
  }

  isReachable(tileId: string): boolean {
    return this.reachableTileIds().has(tileId);
  }

  getReachableRisk(tileId: string): string {
    return this.reachableTileIds().get(tileId) ?? 'safe';
  }

  onTileClick(tile: Tile, event: MouseEvent): void {
    if (event.shiftKey) {
      if (tile.isKeySpawn) {
        this.tileClick.emit({ tile, action: 'cycle-object' });
      }
      return;
    }
    if (event.ctrlKey) {
      if (tile.type === 'minigame') {
        this.tileClick.emit({ tile, action: 'flip-tile' });
      }
      return;
    }
    this.tileClick.emit({ tile, action: 'set-position' });
  }

  private perpOffset(a: Tile, b: Tile, sign: number): { x: number; y: number } {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    return { x: (-dy / len) * 4 * sign, y: (dx / len) * 4 * sign };
  }
}

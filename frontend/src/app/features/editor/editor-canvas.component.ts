import { Component, input, output, computed, signal, ElementRef, viewChild } from '@angular/core';
import { BoardMap, Tile, TileType, buildAdjacency } from '../../core/models/tile.model';

export type CanvasAction =
  | { type: 'select'; tileId: string }
  | { type: 'add'; x: number; y: number }
  | { type: 'move'; tileId: string; x: number; y: number }
  | { type: 'connect'; fromId: string; toId: string }
  | { type: 'disconnect'; fromId: string; toId: string }
  | { type: 'delete'; tileId: string };

@Component({
  selector: 'app-editor-canvas',
  template: `
    <div class="canvas-wrapper"
      (contextmenu)="$event.preventDefault()"
    >
      <svg
        #svgEl
        [attr.viewBox]="viewBox()"
        [class]="'editor-svg mode-' + mode()"
        preserveAspectRatio="xMidYMid meet"
        (click)="onSvgClick($event)"
        (mousemove)="onMouseMove($event)"
        (mouseup)="onMouseUp()"
      >
        <defs>
          <marker id="ed-arrow" viewBox="0 0 10 6" refX="10" refY="3"
            markerWidth="8" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,3 L0,6 Z" fill="rgba(255,123,0,0.5)" />
          </marker>
          <marker id="ed-arrow-back" viewBox="0 0 10 6" refX="10" refY="3"
            markerWidth="8" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,3 L0,6 Z" fill="rgba(100,180,255,0.5)" />
          </marker>
        </defs>

        <!-- Grid -->
        @if (showGrid()) {
          @for (gx of gridLinesX(); track gx) {
            <line [attr.x1]="gx" y1="0" [attr.x2]="gx" y2="800" class="grid-line" />
          }
          @for (gy of gridLinesY(); track gy) {
            <line x1="0" [attr.y1]="gy" x2="1200" [attr.y2]="gy" class="grid-line" />
          }
        }

        <!-- Pending connection line -->
        @if (connectFrom() && mousePos()) {
          <line
            [attr.x1]="getConnectSourceX()"
            [attr.y1]="getConnectSourceY()"
            [attr.x2]="mousePos()!.x"
            [attr.y2]="mousePos()!.y"
            class="pending-line"
          />
        }

        <!-- Connections -->
        @for (conn of connections(); track conn.from + '-' + conn.to) {
          <line
            [attr.x1]="conn.x1 + conn.ox" [attr.y1]="conn.y1 + conn.oy"
            [attr.x2]="conn.x2 + conn.ox" [attr.y2]="conn.y2 + conn.oy"
            [class]="conn.backward ? 'conn-line conn-back' : 'conn-line'"
            [attr.marker-end]="conn.backward ? 'url(#ed-arrow-back)' : 'url(#ed-arrow)'"
          />
        }

        <!-- Tiles -->
        @for (tile of board().tiles; track tile.id) {
          <g
            [class.selected]="tile.id === selectedTileId()"
            class="ed-tile"
            (mousedown)="onTileMouseDown(tile, $event)"
            (click)="mode() === 'place' ? null : $event.stopPropagation()"
            (contextmenu)="onTileRightClick(tile, $event)"
          >
            @if (tile.id === selectedTileId()) {
              <circle [attr.cx]="tile.x" [attr.cy]="tile.y" [attr.r]="22" class="select-ring" />
            }

            @if (tile.type === 'cage') {
              <rect [attr.x]="tile.x-18" [attr.y]="tile.y-18" width="36" height="36" rx="4"
                [class]="'tile-shape tile-' + tile.type" />
            } @else if (tile.type === 'intersection') {
              <rect [attr.x]="tile.x-12" [attr.y]="tile.y-12" width="24" height="24" rx="3"
                [class]="'tile-shape tile-intersection'"
                [attr.transform]="'rotate(45 '+tile.x+' '+tile.y+')'" />
            } @else {
              <circle [attr.cx]="tile.x" [attr.cy]="tile.y" r="18"
                [class]="'tile-shape tile-' + tile.type" />
            }

            <text [attr.x]="tile.x" [attr.y]="tile.y + 4" class="tile-id"
              text-anchor="middle">{{ tile.id }}</text>
          </g>
        }

        <!-- Ghost preview in place mode -->
        @if (mode() === 'place' && ghostPos()) {
          <g class="ghost-tile" pointer-events="none">
            @if (placingType() === 'cage') {
              <rect [attr.x]="ghostPos()!.x-18" [attr.y]="ghostPos()!.y-18"
                width="36" height="36" rx="4"
                [class]="'tile-shape tile-' + placingType()" />
            } @else if (placingType() === 'intersection') {
              <rect [attr.x]="ghostPos()!.x-12" [attr.y]="ghostPos()!.y-12"
                width="24" height="24" rx="3"
                class="tile-shape tile-intersection"
                [attr.transform]="'rotate(45 '+ghostPos()!.x+' '+ghostPos()!.y+')'" />
            } @else {
              <circle [attr.cx]="ghostPos()!.x" [attr.cy]="ghostPos()!.y" r="18"
                [class]="'tile-shape tile-' + placingType()" />
            }
          </g>
        }
      </svg>

      <div class="canvas-toolbar">
        @if (connectFrom()) {
          <span class="connect-hint">
            {{ mode() === 'connect' ? '🔗' : '✂️' }} {{ connectFrom() }} → ?
          </span>
        }
        <label class="grid-toggle">
          <input type="checkbox" [checked]="showGrid()" (change)="showGrid.set(!showGrid())" />
          Grid
        </label>
      </div>
    </div>
  `,
  styles: [`
    .canvas-wrapper {
      position: relative;
      width: 100%;
      border-radius: var(--border-radius);
      background: var(--bg-secondary);
      border: 1px solid rgba(255,123,0,0.2);
      overflow: hidden;
    }
    .editor-svg {
      width: 100%;
      height: 600px;
      display: block;
    }
    .mode-edit { cursor: default; }
    .mode-place { cursor: crosshair; }
    .mode-connect { cursor: cell; }
    .mode-disconnect { cursor: not-allowed; }
    .grid-line { stroke: rgba(255,255,255,0.04); stroke-width: 1; }
    .conn-line { stroke: rgba(255,123,0,0.35); stroke-width: 2; }
    .conn-back { stroke: rgba(100,180,255,0.35); stroke-dasharray: 6 3; }
    .pending-line { stroke: var(--color-orange); stroke-width: 2; stroke-dasharray: 4 4; opacity: 0.7; }
    .ed-tile { cursor: grab; }
    .ed-tile:active { cursor: grabbing; }
    .select-ring { fill: none; stroke: #fff; stroke-width: 2.5; stroke-dasharray: 5 3; }
    .tile-shape { stroke: rgba(255,255,255,0.2); stroke-width: 1.5; }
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
    .tile-id { font-size: 9px; fill: #fff; font-weight: 700; pointer-events: none; }
    .ghost-tile { opacity: 0.4; }
    .canvas-toolbar {
      position: absolute; top: 8px; right: 8px;
      background: rgba(0,0,0,0.5); padding: 4px 10px; border-radius: 4px;
    }
    .grid-toggle { color: var(--text-secondary); font-size: 0.8rem; cursor: pointer; display: flex; align-items: center; gap: 4px; }
    .connect-hint {
      color: var(--color-orange); font-size: 0.85rem; font-weight: 700;
      background: rgba(0,0,0,0.6); padding: 2px 8px; border-radius: 4px;
    }
  `],
})
export class EditorCanvasComponent {
  readonly board = input.required<BoardMap>();
  readonly selectedTileId = input<string | null>(null);
  readonly placingType = input<TileType | null>(null);
  readonly mode = input<'edit' | 'place' | 'connect' | 'disconnect'>('edit');
  readonly action = output<CanvasAction>();

  readonly svgEl = viewChild<ElementRef<SVGSVGElement>>('svgEl');
  readonly showGrid = signal(true);
  readonly connectFrom = signal<string | null>(null);
  readonly mousePos = signal<{ x: number; y: number } | null>(null);
  readonly ghostPos = signal<{ x: number; y: number } | null>(null);
  private dragging: { tileId: string; startX: number; startY: number } | null = null;
  private hasMoved = false;

  readonly viewBox = computed(() => '0 0 1200 800');

  readonly gridLinesX = computed(() => {
    const lines: number[] = [];
    for (let x = 0; x <= 1200; x += 40) lines.push(x);
    return lines;
  });
  readonly gridLinesY = computed(() => {
    const lines: number[] = [];
    for (let y = 0; y <= 800; y += 40) lines.push(y);
    return lines;
  });

  readonly connections = computed(() => {
    const boardData = this.board();
    const tileMap = new Map(boardData.tiles.map(t => [t.id, t]));
    const adj = buildAdjacency(boardData);
    const forwardEdges = new Set(boardData.tiles.flatMap(t => t.next.map(n => `${t.id}|${n}`)));
    const conns: { from: string; to: string; x1: number; y1: number; x2: number; y2: number; ox: number; oy: number; backward: boolean }[] = [];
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
        const hasRev = entry.backward.includes(nextId) || forwardEdges.has(`${nextId}|${tileId}`);
        const o = hasRev ? this.perp(tile, next, 1) : { x: 0, y: 0 };
        conns.push({ from: tileId, to: nextId, x1: tile.x, y1: tile.y, x2: next.x, y2: next.y, ox: o.x, oy: o.y, backward: false });
      }
      for (const backId of entry.backward) {
        const back = tileMap.get(backId);
        if (!back) continue;
        const key = `${tileId}|${backId}`;
        if (drawn.has(key)) continue;
        drawn.add(key);
        const o = this.perp(tile, back, -1);
        conns.push({ from: tileId, to: backId, x1: tile.x, y1: tile.y, x2: back.x, y2: back.y, ox: o.x, oy: o.y, backward: true });
      }
    }
    return conns;
  });

  getConnectSourceX(): number {
    const id = this.connectFrom();
    if (!id) return 0;
    return this.board().tiles.find(t => t.id === id)?.x ?? 0;
  }
  getConnectSourceY(): number {
    const id = this.connectFrom();
    if (!id) return 0;
    return this.board().tiles.find(t => t.id === id)?.y ?? 0;
  }

  onSvgClick(event: MouseEvent): void {
    if (this.hasMoved) return;
    if (this.mode() !== 'place') return;
    const pt = this.svgPoint(event);
    if (!pt) return;

    if (this.placingType()) {
      const snapped = this.snap(pt);
      this.action.emit({ type: 'add', x: snapped.x, y: snapped.y });
    }
  }

  onTileMouseDown(tile: Tile, event: MouseEvent): void {
    const currentMode = this.mode();

    // In place mode, ignore tile clicks — let them pass through to SVG for placement
    if (currentMode === 'place') return;

    event.stopPropagation();
    event.preventDefault();
    this.hasMoved = false;

    if (currentMode === 'connect') {
      const from = this.connectFrom();
      if (!from) {
        this.connectFrom.set(tile.id);
      } else {
        this.action.emit({ type: 'connect', fromId: from, toId: tile.id });
        this.connectFrom.set(null);
      }
      return;
    }

    if (currentMode === 'disconnect') {
      const from = this.connectFrom();
      if (!from) {
        this.connectFrom.set(tile.id);
      } else {
        this.action.emit({ type: 'disconnect', fromId: from, toId: tile.id });
        this.connectFrom.set(null);
      }
      return;
    }

    // Edit mode: select + drag
    this.connectFrom.set(null);
    this.action.emit({ type: 'select', tileId: tile.id });
    this.dragging = { tileId: tile.id, startX: tile.x, startY: tile.y };
  }

  onTileRightClick(tile: Tile, event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.action.emit({ type: 'delete', tileId: tile.id });
  }

  onMouseMove(event: MouseEvent): void {
    const pt = this.svgPoint(event);
    if (!pt) return;
    this.mousePos.set(pt);

    if (this.mode() === 'place' && this.placingType()) {
      this.ghostPos.set(this.snap(pt));
    } else {
      this.ghostPos.set(null);
    }

    if (this.dragging) {
      this.hasMoved = true;
      const snapped = this.snap(pt);
      this.action.emit({ type: 'move', tileId: this.dragging.tileId, x: snapped.x, y: snapped.y });
    }
  }

  onMouseUp(): void {
    this.dragging = null;
  }

  private svgPoint(event: MouseEvent): { x: number; y: number } | null {
    const svg = this.svgEl()?.nativeElement;
    if (!svg) return null;
    const pt = svg.createSVGPoint();
    pt.x = event.clientX;
    pt.y = event.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const svgPt = pt.matrixTransform(ctm.inverse());
    return { x: svgPt.x, y: svgPt.y };
  }

  private snap(pt: { x: number; y: number }): { x: number; y: number } {
    if (!this.showGrid()) return { x: Math.round(pt.x), y: Math.round(pt.y) };
    return { x: Math.round(pt.x / 40) * 40, y: Math.round(pt.y / 40) * 40 };
  }

  private perp(a: Tile, b: Tile, sign: number): { x: number; y: number } {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    return { x: (-dy / len) * 4 * sign, y: (dx / len) * 4 * sign };
  }
}

import { Component, signal, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { BoardMap, Tile, TileType } from '../../core/models/tile.model';
import { EditorCanvasComponent, CanvasAction } from './editor-canvas.component';
import { EditorSidebarComponent, BoardMetaUpdate, TileUpdate } from './editor-sidebar.component';

function emptyBoard(): BoardMap {
  return {
    id: 'new-map',
    name: { en: 'New Map', es: 'Nuevo Mapa' },
    tiles: [],
    startTileId: '',
    winCondition: 'goal',
    keyObjectCount: 0,
  };
}

@Component({
  selector: 'app-editor',
  imports: [FormsModule, TranslatePipe, EditorCanvasComponent, EditorSidebarComponent],
  template: `
    <div class="editor-layout">
      <div class="editor-header">
        <button class="btn-secondary" (click)="back()">{{ 'editor.backToSetup' | translate }}</button>
        <h2>{{ 'editor.title' | translate }}</h2>
        <div class="editor-actions">
          <div class="mode-group">
            <button class="mode-btn mode-edit" [class.active]="editorMode === 'edit'"
              (click)="setMode('edit')">{{ 'editor.editTile' | translate }}</button>
            <button class="mode-btn" [class.active]="editorMode === 'place'"
              (click)="setMode('place')">{{ 'editor.addTile' | translate }}</button>
            <button class="mode-btn mode-connect" [class.active]="editorMode === 'connect'"
              (click)="setMode('connect')">{{ 'editor.connect' | translate }}</button>
            <button class="mode-btn mode-disconnect" [class.active]="editorMode === 'disconnect'"
              (click)="setMode('disconnect')">{{ 'editor.disconnect' | translate }}</button>
          </div>
          @if (editorMode === 'place') {
            <select class="type-select" [(ngModel)]="placingType">
              @for (tt of tileTypes; track tt) {
                <option [ngValue]="tt">{{ 'board.tileTypes.' + tt | translate }}</option>
              }
            </select>
          }
          <button class="btn-secondary" (click)="setAllUnidirectional()">{{ 'editor.allUnidirectional' | translate }}</button>
          <button class="btn-secondary" (click)="importJson()">{{ 'editor.import' | translate }}</button>
          <button class="btn-primary" (click)="exportJson()">{{ 'editor.export' | translate }}</button>
          <button class="btn-danger" (click)="clearAll()">{{ 'editor.clearAll' | translate }}</button>
        </div>
      </div>

      <div class="editor-content">
        <div class="editor-main">
          <app-editor-canvas
            [board]="board()"
            [selectedTileId]="selectedTileId()"
            [placingType]="placingType"
            [mode]="editorMode"
            (action)="onCanvasAction($event)"
          />
        </div>
        <div class="editor-side">
          <app-editor-sidebar
            [board]="board()"
            [selectedTileId]="selectedTileId()"
            (metaUpdate)="onMetaUpdate($event)"
            (tileUpdate)="onTileUpdate($event)"
          />
        </div>
      </div>
    </div>

    <input #fileInput type="file" accept=".json" style="display:none"
      (change)="onFileSelected($event)" />
  `,
  styles: [`
    .editor-layout { max-width: 1500px; margin: 0 auto; }
    .editor-header {
      display: flex; align-items: center; gap: 1rem; margin-bottom: 1rem; flex-wrap: wrap;
    }
    .editor-header h2 { font-size: 1.4rem; font-weight: 800; color: var(--color-orange); flex: 1; }
    .editor-actions { display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap; }
    .mode-group { display: flex; gap: 2px; background: rgba(0,0,0,0.2); border-radius: 6px; padding: 3px; }
    .mode-btn {
      padding: 0.4rem 0.75rem; border-radius: 4px; font-size: 0.8rem; font-weight: 600;
      color: var(--text-secondary); background: transparent;
    }
    .mode-btn:hover { color: var(--text-primary); }
    .mode-btn.active { background: var(--color-orange); color: #fff; }
    .mode-edit.active { background: var(--color-blue); }
    .mode-connect.active { background: var(--color-green); }
    .mode-disconnect.active { background: var(--color-red); }
    .type-select {
      font-family: inherit; font-size: 0.85rem; padding: 0.4rem 0.6rem;
      border-radius: var(--border-radius); border: 2px solid var(--color-orange);
      background: var(--bg-card); color: var(--text-primary); cursor: pointer;
    }
    .type-select:focus { outline: none; }
    .editor-content { display: grid; grid-template-columns: 1fr 320px; gap: 1rem; align-items: start; }
    .editor-main { min-width: 0; }
    .editor-side { min-width: 0; }
  `],
})
export class EditorComponent {
  private readonly router = inject(Router);

  readonly board = signal<BoardMap>(emptyBoard());
  readonly selectedTileId = signal<string | null>(null);
  editorMode: 'edit' | 'place' | 'connect' | 'disconnect' = 'edit';
  placingType: TileType | null = 'normal';
  private nextId = 1;

  readonly tileTypes: TileType[] = [
    'normal', 'start', 'goal', 'intersection', 'item',
    'points-plus', 'points-minus', 'minigame', 'danger',
    'event', 'cage',
  ];

  setMode(mode: 'edit' | 'place' | 'connect' | 'disconnect'): void {
    this.editorMode = mode;
  }

  setAllUnidirectional(): void {
    this.board.update(b => ({
      ...b,
      tiles: b.tiles.map(t => ({ ...t, bidirectional: false })),
    }));
  }

  back(): void {
    this.router.navigate(['/setup']);
  }

  onCanvasAction(action: CanvasAction): void {
    switch (action.type) {
      case 'select':
        this.selectedTileId.set(action.tileId);
        break;
      case 'add':
        this.addTile(action.x, action.y);
        break;
      case 'move':
        this.moveTile(action.tileId, action.x, action.y);
        break;
      case 'connect':
        this.connectTiles(action.fromId, action.toId);
        break;
      case 'disconnect':
        this.disconnectTiles(action.fromId, action.toId);
        break;
      case 'delete':
        this.deleteTile(action.tileId);
        break;
    }
  }

  onMetaUpdate(update: BoardMetaUpdate): void {
    this.board.update(b => {
      const clone = { ...b, name: { ...b.name } };
      if (update.field === 'name.en') clone.name['en'] = String(update.value);
      else if (update.field === 'name.es') clone.name['es'] = String(update.value);
      else if (update.field === 'winCondition') clone.winCondition = update.value as BoardMap['winCondition'];
      else if (update.field === 'keyObjectCount') clone.keyObjectCount = Number(update.value);
      else (clone as Record<string, unknown>)[update.field] = update.value;
      return clone;
    });
  }

  onTileUpdate(update: TileUpdate): void {
    this.board.update(b => {
      const tiles = b.tiles.map(t => {
        if (t.id !== update.tileId) return t;
        const clone: Tile = { ...t, label: { ...t.label }, description: { ...t.description } };

        if (update.field === 'id') {
          const newId = String(update.value);
          // Rename references in other tiles' next arrays and board metadata
          const renamedTiles = b.tiles.map(ot => {
            const next = ot.next.map(n => n === update.tileId ? newId : n);
            return ot.id === update.tileId ? { ...clone, id: newId, next } : { ...ot, next };
          });
          return { ...b,
            tiles: renamedTiles,
            startTileId: b.startTileId === update.tileId ? newId : b.startTileId,
            goalTileId: b.goalTileId === update.tileId ? newId : b.goalTileId,
          } as unknown as Tile; // handled below
        }
        if (update.field === 'type') clone.type = update.value as TileType;
        else if (update.field === 'isKeySpawn') clone.isKeySpawn = Boolean(update.value);
        else if (update.field === 'bidirectional') clone.bidirectional = Boolean(update.value);
        else if (update.field === 'label.en') clone.label = { ...clone.label, en: String(update.value) };
        else if (update.field === 'label.es') clone.label = { ...clone.label, es: String(update.value) };
        else if (update.field === 'description.en') clone.description = { ...clone.description, en: String(update.value) };
        else if (update.field === 'description.es') clone.description = { ...clone.description, es: String(update.value) };
        else if (update.field === 'removeNext') clone.next = clone.next.filter(n => n !== update.value);
        return clone;
      });

      // Handle the special 'id' rename case
      if (update.field === 'id') {
        const newId = String(update.value);
        const renamedTiles = tiles.map(t => ({
          ...t,
          id: t.id === update.tileId ? newId : t.id,
          next: t.next.map(n => n === update.tileId ? newId : n),
        }));
        return {
          ...b,
          tiles: renamedTiles,
          startTileId: b.startTileId === update.tileId ? newId : b.startTileId,
          goalTileId: b.goalTileId === update.tileId ? newId : b.goalTileId,
        };
      }

      return { ...b, tiles };
    });
  }

  exportJson(): void {
    const data = this.board();
    // Clean up tiles: remove empty labels/descriptions
    const cleaned: BoardMap = {
      ...data,
      tiles: data.tiles.map(t => {
        const tile: Record<string, unknown> = {
          id: t.id, x: t.x, y: t.y, type: t.type,
          next: t.next, isKeySpawn: t.isKeySpawn,
        };
        if (t.bidirectional === false) tile['bidirectional'] = false;
        if (t.label && (t.label['en'] || t.label['es'])) tile['label'] = t.label;
        if (t.description && (t.description['en'] || t.description['es'])) tile['description'] = t.description;
        return tile as unknown as Tile;
      }),
    };
    const json = JSON.stringify(cleaned, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  importJson(): void {
    const input = document.querySelector('input[type=file]') as HTMLInputElement;
    input?.click();
  }

  onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string) as BoardMap;
        // Ensure all tiles have required fields
        data.tiles = data.tiles.map(t => ({
          ...t,
          isKeySpawn: t.isKeySpawn ?? false,
          next: t.next ?? [],
          label: t.label ?? {},
          description: t.description ?? {},
        }));
        this.board.set(data);
        this.selectedTileId.set(null);
        this.nextId = data.tiles.length + 1;
      } catch {
        console.error('Invalid JSON file');
      }
    };
    reader.readAsText(file);
    (event.target as HTMLInputElement).value = '';
  }

  clearAll(): void {
    this.board.set(emptyBoard());
    this.selectedTileId.set(null);
    this.nextId = 1;
  }

  private addTile(x: number, y: number): void {
    const type = this.placingType;
    if (!type) return;
    const prefix = type === 'intersection' ? 'ix' : 't';
    const id = `${prefix}${this.nextId++}`;
    const tile: Tile = {
      id, x, y, type, next: [], isKeySpawn: false,
      label: {}, description: {},
    };
    this.board.update(b => ({ ...b, tiles: [...b.tiles, tile] }));
  }

  private moveTile(tileId: string, x: number, y: number): void {
    this.board.update(b => ({
      ...b,
      tiles: b.tiles.map(t => t.id === tileId ? { ...t, x, y } : t),
    }));
  }

  private connectTiles(fromId: string, toId: string): void {
    if (fromId === toId) return;
    this.board.update(b => ({
      ...b,
      tiles: b.tiles.map(t => {
        if (t.id !== fromId || t.next.includes(toId)) return t;
        return { ...t, next: [...t.next, toId] };
      }),
    }));
  }

  private disconnectTiles(fromId: string, toId: string): void {
    this.board.update(b => ({
      ...b,
      tiles: b.tiles.map(t => {
        if (t.id !== fromId) return t;
        return { ...t, next: t.next.filter(n => n !== toId) };
      }),
    }));
  }

  private deleteTile(tileId: string): void {
    this.board.update(b => ({
      ...b,
      tiles: b.tiles
        .filter(t => t.id !== tileId)
        .map(t => ({ ...t, next: t.next.filter(n => n !== tileId) })),
      startTileId: b.startTileId === tileId ? '' : b.startTileId,
      goalTileId: b.goalTileId === tileId ? undefined : b.goalTileId,
    }));
    if (this.selectedTileId() === tileId) {
      this.selectedTileId.set(null);
    }
  }
}

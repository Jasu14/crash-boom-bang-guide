import { Injectable, signal, computed } from '@angular/core';
import {
  GameState,
  GameMode,
  ZoneId,
  KeyObjectState,
  createInitialGameState,
} from '../models/game-state.model';
import { LEVEL_ORDER, BoardMap, allTiles, findTileZone } from '../models/tile.model';

@Injectable({ providedIn: 'root' })
export class GameStateService {
  private readonly _state = signal<GameState>(createInitialGameState('new-file'));

  readonly state = this._state.asReadonly();
  readonly currentLevelIndex = computed(() => this._state().currentLevelIndex);
  readonly currentLevelId = computed(() => LEVEL_ORDER[this._state().currentLevelIndex]);
  readonly currentTileId = computed(() => this._state().currentTileId);
  readonly keyObjects = computed(() => this._state().keyObjects);
  readonly flippedTiles = computed(() => this._state().flippedTiles);
  readonly items = computed(() => this._state().items);
  readonly spatulas = computed(() => this._state().spatulas);
  readonly magnifyingGlasses = computed(() => this._state().magnifyingGlasses);
  readonly currentZone = computed(() => this._state().currentZone);
  readonly isLastLevel = computed(
    () => this._state().currentLevelIndex >= LEVEL_ORDER.length - 1,
  );

  initGame(
    mode: GameMode,
    magnifyingGlasses: number,
    spatulas: number,
  ): void {
    const state = createInitialGameState(mode);
    state.magnifyingGlasses = magnifyingGlasses;
    state.spatulas = spatulas;
    this._state.set(state);
  }

  setCurrentTile(tileId: string, board?: BoardMap): void {
    const subZoneId = board ? findTileZone(board, tileId) : null;
    const zone: ZoneId = subZoneId ?? 'main';
    this._state.update((s) => ({ ...s, currentTileId: tileId, currentZone: zone }));
  }

  initKeyObjects(board: BoardMap): void {
    const keySpawnTiles = allTiles(board).filter((t) => t.isKeySpawn);
    const keyObjects: KeyObjectState[] = keySpawnTiles.map((t) => ({
      tileId: t.id,
      status: 'possible' as const,
      needsFlip: t.type === 'minigame',
    }));
    this._state.update((s) => ({
      ...s,
      keyObjects,
      currentTileId: board.startTileId,
      flippedTiles: [],
    }));
  }

  cycleKeyObjectStatus(tileId: string): void {
    this._state.update((s) => {
      const keyObjects = s.keyObjects.map((obj) => {
        if (obj.tileId !== tileId) return obj;
        const next: Record<string, KeyObjectState['status']> = {
          possible: 'confirmed',
          confirmed: 'collected',
          collected: 'possible',
        };
        return { ...obj, status: next[obj.status] };
      });
      return { ...s, keyObjects };
    });
  }

  flipTile(tileId: string): void {
    this._state.update((s) => {
      console.log('[flipTile]', { tileId, spatulas: s.spatulas, alreadyFlipped: s.flippedTiles.includes(tileId) });
      if (s.spatulas <= 0 || s.flippedTiles.includes(tileId)) return s;
      return {
        ...s,
        spatulas: s.spatulas - 1,
        flippedTiles: [...s.flippedTiles, tileId],
        keyObjects: s.keyObjects.map((obj) =>
          obj.tileId === tileId ? { ...obj, needsFlip: false } : obj,
        ),
      };
    });
  }

  useMagnifyingGlass(): void {
    this._state.update((s) => {
      if (s.magnifyingGlasses <= 0) return s;
      return { ...s, magnifyingGlasses: s.magnifyingGlasses - 1 };
    });
  }

  updateForcedMoveItems(move1: number, move3: number, move6: number): void {
    this._state.update((s) => ({
      ...s,
      items: { move1, move3, move6 },
    }));
  }

  advanceLevel(): boolean {
    const current = this._state().currentLevelIndex;
    if (current >= LEVEL_ORDER.length - 1) return false;
    this._state.update((s) => ({
      ...s,
      currentLevelIndex: s.currentLevelIndex + 1,
      currentTileId: null,
      currentZone: 'main',
      keyObjects: [],
      flippedTiles: [],
    }));
    return true;
  }

  resetGame(): void {
    this._state.set(createInitialGameState('new-file'));
  }
}

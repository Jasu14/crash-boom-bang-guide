export type GameMode = 'new-file' | 'new-game-plus';

export interface KeyObjectState {
  tileId: string;
  status: 'possible' | 'confirmed' | 'collected';
  needsFlip: boolean;
}

export interface ForcedMoveItems {
  move1: number;
  move3: number;
  move6: number;
}

/** 'main' for the primary map, or a sub-zone id string. */
export type ZoneId = 'main' | (string & {});

export interface GameState {
  mode: GameMode;
  magnifyingGlasses: number;
  spatulas: number;
  currentLevelIndex: number;
  currentTileId: string | null;
  currentZone: ZoneId;
  keyObjects: KeyObjectState[];
  flippedTiles: string[];
  items: ForcedMoveItems;
}

export function createInitialGameState(mode: GameMode): GameState {
  return {
    mode,
    magnifyingGlasses: 0,
    spatulas: 0,
    currentLevelIndex: 0,
    currentTileId: null,
    currentZone: 'main',
    keyObjects: [],
    flippedTiles: [],
    items: { move1: 0, move3: 0, move6: 0 },
  };
}

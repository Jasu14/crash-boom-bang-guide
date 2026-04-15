export type TileType =
  | 'normal'
  | 'minigame'
  | 'danger'
  | 'event'
  | 'start'
  | 'goal'
  | 'item'
  | 'points-plus'
  | 'points-minus'
  | 'cage'
  | 'intersection';

export interface Tile {
  id: string;
  x: number;
  y: number;
  type: TileType;
  next: string[];
  isKeySpawn: boolean;
  bidirectional?: boolean; // default true — set false for one-way connections
  label?: Record<string, string>;
  description?: Record<string, string>;
}

export interface SubZone {
  id: string;
  name: Record<string, string>;
  tiles: Tile[];
  entryTileId: string;
}

export interface BoardMap {
  id: string;
  name: Record<string, string>;
  tiles: Tile[];
  startTileId: string;
  goalTileId?: string;
  keyObjectCount?: number;
  winCondition: 'goal' | 'collect' | 'manual';
  subZones?: SubZone[];
}

/** Returns all tiles from the main map and every sub-zone. */
export function allTiles(board: BoardMap): Tile[] {
  if (!board.subZones?.length) return board.tiles;
  return board.subZones.reduce(
    (acc, zone) => [...acc, ...zone.tiles],
    [...board.tiles],
  );
}

/** Projects a specific sub-zone as a BoardMap so BoardMapComponent can render it unchanged. */
export function subZoneAsBoard(board: BoardMap, zoneId: string): BoardMap | null {
  const zone = board.subZones?.find((z) => z.id === zoneId);
  if (!zone) return null;
  return {
    ...board,
    tiles: zone.tiles,
    startTileId: zone.entryTileId,
    subZones: undefined,
  };
}

/** Finds which sub-zone a tile belongs to (if any). Returns the zone id or null. */
export function findTileZone(board: BoardMap, tileId: string): string | null {
  if (board.tiles.some((t) => t.id === tileId)) return null;
  const zone = board.subZones?.find((z) => z.tiles.some((t) => t.id === tileId));
  return zone?.id ?? null;
}

export const LEVEL_ORDER = [
  'port-town',
  'desert',
  'big-city',
  'volcano',
  'deep-sea',
  'tower',
] as const;

export type LevelId = (typeof LEVEL_ORDER)[number];

export interface AdjacencyEntry {
  forward: string[];
  backward: string[];
}

/**
 * Builds a full adjacency map from a board, computing reverse
 * connections automatically for bidirectional tiles.
 *
 * - `forward`: connections declared in tile.next
 * - `backward`: auto-computed reverse connections (tile Y points to me, and I'm bidirectional)
 */
export function buildAdjacency(board: BoardMap): Map<string, AdjacencyEntry> {
  const adj = new Map<string, AdjacencyEntry>();
  for (const tile of board.tiles) {
    adj.set(tile.id, { forward: [...tile.next], backward: [] });
  }

  // Reverse lookup: for each tile, which tiles have it in their `next`
  const pointedBy = new Map<string, string[]>();
  for (const tile of board.tiles) {
    for (const nextId of tile.next) {
      if (!pointedBy.has(nextId)) pointedBy.set(nextId, []);
      pointedBy.get(nextId)!.push(tile.id);
    }
  }

  // Add backward edges for bidirectional tiles
  for (const tile of board.tiles) {
    if (tile.bidirectional === false) continue;
    const entry = adj.get(tile.id)!;
    const sources = pointedBy.get(tile.id) ?? [];
    for (const srcId of sources) {
      if (!entry.forward.includes(srcId)) {
        entry.backward.push(srcId);
      }
    }
  }

  return adj;
}

/** All reachable tile IDs from a given tile (forward + backward). */
export function allNeighbors(adj: Map<string, AdjacencyEntry>, tileId: string): string[] {
  const entry = adj.get(tileId);
  if (!entry) return [];
  return [...entry.forward, ...entry.backward];
}

import { Injectable } from '@angular/core';
import {
  BoardMap,
  Tile,
  AdjacencyEntry,
  buildAdjacency,
  allNeighbors,
} from '../models/tile.model';
import { ReachabilityResult, TilePath } from '../models/strategy.model';

interface PartialPath {
  tileIds: string[];
}

const MAX_PATHS = 500;

@Injectable({ providedIn: 'root' })
export class PathfinderService {
  computeReachability(board: BoardMap, startTileId: string): ReachabilityResult[] {
    const tileMap = new Map<string, Tile>(board.tiles.map((t) => [t.id, t]));
    const adj = buildAdjacency(board);
    const results: ReachabilityResult[] = [];

    let frontiers: PartialPath[] = [{ tileIds: [startTileId] }];

    for (let distance = 1; distance <= 6; distance++) {
      const nextFrontiers: PartialPath[] = [];

      for (const path of frontiers) {
        const currentId = path.tileIds[path.tileIds.length - 1];
        const neighbors = allNeighbors(adj, currentId);
        if (neighbors.length === 0) continue;

        for (const nextId of neighbors) {
          if (!tileMap.has(nextId)) continue;
          const nextTile = tileMap.get(nextId)!;

          if (nextTile.type === 'intersection') {
            // Pass through intersections without counting as a step
            const expanded = this.expandThroughIntersections(
              adj, tileMap, [...path.tileIds, nextId],
            );
            nextFrontiers.push(...expanded);
          } else {
            nextFrontiers.push({ tileIds: [...path.tileIds, nextId] });
          }
        }

        if (nextFrontiers.length >= MAX_PATHS) break;
      }

      // Deduplicate: keep one path per unique terminal tile
      const bestByTerminal = new Map<string, TilePath>();
      for (const f of nextFrontiers) {
        const terminal = tileMap.get(f.tileIds[f.tileIds.length - 1])!;
        if (!bestByTerminal.has(terminal.id)) {
          bestByTerminal.set(terminal.id, { tileIds: f.tileIds, terminalTile: terminal });
        }
      }
      const paths = Array.from(bestByTerminal.values());

      results.push({
        distance,
        paths,
        reachableTiles: paths.map((p) => p.terminalTile),
      });

      frontiers = nextFrontiers.length > 0 ? nextFrontiers : frontiers;
    }

    return results;
  }

  /**
   * Expands a path through consecutive intersection tiles until reaching
   * non-intersection tiles. Intersections don't count as movement steps.
   */
  private expandThroughIntersections(
    adj: Map<string, AdjacencyEntry>,
    tileMap: Map<string, Tile>,
    path: string[],
    chainVisited?: Set<string>,
  ): PartialPath[] {
    const currentId = path[path.length - 1];
    const neighbors = allNeighbors(adj, currentId);
    const results: PartialPath[] = [];

    if (!chainVisited) {
      chainVisited = new Set<string>();
      if (path.length >= 2) {
        chainVisited.add(path[path.length - 2]);
      }
    }
    chainVisited.add(currentId);

    for (const nextId of neighbors) {
      if (!tileMap.has(nextId) || chainVisited.has(nextId)) continue;
      const nextTile = tileMap.get(nextId)!;

      if (nextTile.type === 'intersection') {
        results.push(
          ...this.expandThroughIntersections(adj, tileMap, [...path, nextId], new Set(chainVisited)),
        );
      } else {
        results.push({ tileIds: [...path, nextId] });
      }
    }

    return results;
  }
}

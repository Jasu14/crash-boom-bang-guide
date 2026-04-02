import { Tile } from './tile.model';

export interface TilePath {
  tileIds: string[];
  terminalTile: Tile;
}

export interface ReachabilityResult {
  distance: number;
  paths: TilePath[];
  reachableTiles: Tile[];
}

export type RiskLevel = 'safe' | 'avoidable-danger' | 'forced-danger';

export interface RiskAssessment {
  distance: number;
  classification: RiskLevel;
  safePaths: TilePath[];
  dangerousPaths: TilePath[];
}

export type ForcedMoveValue = 1 | 3 | 6;

export interface Recommendation {
  action: 'roll' | 'use-item';
  item?: ForcedMoveValue;
  reasonKey: string;
  risks: RiskAssessment[];
  goalReachableAt?: number;
  safeDistances: number[];
  dangerousDistances: number[];
}

import { Injectable } from '@angular/core';
import {
  ReachabilityResult,
  RiskAssessment,
  RiskLevel,
  Recommendation,
  ForcedMoveValue,
  TilePath,
} from '../models/strategy.model';
import { ForcedMoveItems } from '../models/game-state.model';

const FORCED_MOVE_VALUES: ForcedMoveValue[] = [1, 3, 6];

@Injectable({ providedIn: 'root' })
export class StrategyService {
  recommend(
    reachability: ReachabilityResult[],
    items: ForcedMoveItems,
  ): Recommendation {
    const risks = reachability.map((r) => this.assessRisk(r));
    const safeDistances = risks
      .filter((r) => r.classification !== 'forced-danger')
      .map((r) => r.distance);
    const dangerousDistances = risks
      .filter((r) => r.classification === 'forced-danger')
      .map((r) => r.distance);

    // Check if goal is reachable at a forced-move distance
    const goalDistance = this.findGoalDistance(reachability);

    // Priority 1: Goal reachable with an item
    if (goalDistance && this.hasItem(items, goalDistance)) {
      return {
        action: 'use-item',
        item: goalDistance,
        reasonKey: 'strategy.goalReachable',
        risks,
        goalReachableAt: goalDistance,
        safeDistances,
        dangerousDistances,
      };
    }

    // Priority 2: All safe → roll
    if (dangerousDistances.length === 0) {
      return {
        action: 'roll',
        reasonKey: 'strategy.allSafe',
        risks,
        goalReachableAt: goalDistance ?? undefined,
        safeDistances,
        dangerousDistances,
      };
    }

    // Priority 3: Use a safe forced-move item
    const safeItem = this.findBestSafeItem(risks, items);
    if (safeItem) {
      return {
        action: 'use-item',
        item: safeItem,
        reasonKey: 'strategy.useMoveItem',
        risks,
        goalReachableAt: goalDistance ?? undefined,
        safeDistances,
        dangerousDistances,
      };
    }

    // Priority 4: No safe item, just roll
    return {
      action: 'roll',
      reasonKey: 'strategy.dangerAt',
      risks,
      goalReachableAt: goalDistance ?? undefined,
      safeDistances,
      dangerousDistances,
    };
  }

  private assessRisk(result: ReachabilityResult): RiskAssessment {
    if (result.paths.length === 0) {
      return {
        distance: result.distance,
        classification: 'safe',
        safePaths: [],
        dangerousPaths: [],
      };
    }

    const safePaths: TilePath[] = [];
    const dangerousPaths: TilePath[] = [];

    const dangerTypes = new Set(['danger', 'cage', 'points-minus']);
    for (const path of result.paths) {
      if (dangerTypes.has(path.terminalTile.type)) {
        dangerousPaths.push(path);
      } else {
        safePaths.push(path);
      }
    }

    let classification: RiskLevel;
    if (dangerousPaths.length === 0) {
      classification = 'safe';
    } else if (safePaths.length > 0) {
      classification = 'avoidable-danger';
    } else {
      classification = 'forced-danger';
    }

    return { distance: result.distance, classification, safePaths, dangerousPaths };
  }

  private findGoalDistance(reachability: ReachabilityResult[]): ForcedMoveValue | null {
    for (const fv of FORCED_MOVE_VALUES) {
      const result = reachability.find((r) => r.distance === fv);
      if (result?.reachableTiles.some((t) => t.type === 'goal')) {
        return fv;
      }
    }
    return null;
  }

  private hasItem(items: ForcedMoveItems, value: ForcedMoveValue): boolean {
    const map: Record<ForcedMoveValue, number> = {
      1: items.move1,
      3: items.move3,
      6: items.move6,
    };
    return map[value] > 0;
  }

  private findBestSafeItem(
    risks: RiskAssessment[],
    items: ForcedMoveItems,
  ): ForcedMoveValue | null {
    const safeItems: ForcedMoveValue[] = [];

    for (const fv of FORCED_MOVE_VALUES) {
      if (!this.hasItem(items, fv)) continue;
      const risk = risks.find((r) => r.distance === fv);
      if (risk && risk.classification !== 'forced-danger') {
        safeItems.push(fv);
      }
    }

    if (safeItems.length === 0) return null;

    // Prefer larger steps (more progress)
    return safeItems.sort((a, b) => b - a)[0];
  }
}

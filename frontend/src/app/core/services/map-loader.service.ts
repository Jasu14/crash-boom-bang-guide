import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { BoardMap, LevelId } from '../models/tile.model';

@Injectable({ providedIn: 'root' })
export class MapLoaderService {
  private readonly http = inject(HttpClient);
  private readonly cache = new Map<string, BoardMap>();

  async loadMap(levelId: LevelId): Promise<BoardMap> {
    const cached = this.cache.get(levelId);
    if (cached) return cached;

    const map = await firstValueFrom(
      this.http.get<BoardMap>(`assets/maps/${levelId}.json`),
    );
    this.cache.set(levelId, map);
    return map;
  }

  clearCache(): void {
    this.cache.clear();
  }
}

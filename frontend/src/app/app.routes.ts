import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'setup',
    pathMatch: 'full',
  },
  {
    path: 'setup',
    loadComponent: () =>
      import('./features/setup/setup.component').then((m) => m.SetupComponent),
  },
  {
    path: 'board',
    loadComponent: () =>
      import('./features/board/board.component').then((m) => m.BoardComponent),
  },
  {
    path: 'editor',
    loadComponent: () =>
      import('./features/editor/editor.component').then((m) => m.EditorComponent),
  },
  {
    path: 'level-complete',
    loadComponent: () =>
      import('./features/level-complete/level-complete.component').then(
        (m) => m.LevelCompleteComponent,
      ),
  },
];

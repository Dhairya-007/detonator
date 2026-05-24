import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level42',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge cyan">CELLS ON: {{ onCount }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Lights Out 5×5. Click toggles cell + its 4 orthogonal neighbors. Turn all 25 OFF.
    </p>

    <div class="lights-out" style="--lo-size: 5">
      <div *ngFor="let row of grid; let r = index" class="lo-row">
        <div *ngFor="let v of row; let c = index"
             class="lo-cell"
             [class.on]="v"
             [attr.data-rc]="r + '-' + c"
             (click)="press(r, c)"></div>
      </div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level42Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  grid: boolean[][] = [];

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    // Generate a solvable board by pressing a random pattern from all-off.
    this.grid = Array.from({ length: 5 }, () => Array(5).fill(false));
    const presses = 4 + Math.floor(Math.random() * 6);
    for (let i = 0; i < presses; i++) this.toggle(Math.floor(Math.random() * 5), Math.floor(Math.random() * 5));
    if (this.onCount === 0) this.toggle(0, 0);
    this.game.startTimer(240);
    this.game.setInstructions(`
      <p><b>Device 42 — Lights Out 5×5</b></p>
      <p>Click a cell to toggle it and its 4 orthogonal neighbors. Goal: all 25 OFF.</p>
      <div class="rule note">CLUE — "Chase the lights": from top row, press the cell BELOW any lit cell, then repeat row by row.</div>
    `);
  }

  private toggle(r: number, c: number) {
    const d = (rr: number, cc: number) => { if (rr < 0 || rr > 4 || cc < 0 || cc > 4) return; this.grid[rr][cc] = !this.grid[rr][cc]; };
    this.grid = this.grid.map(row => [...row]);
    d(r, c); d(r - 1, c); d(r + 1, c); d(r, c - 1); d(r, c + 1);
  }

  press(r: number, c: number) { this.audio.click(); this.toggle(r, c); }

  get onCount() { return this.grid.flat().filter(Boolean).length; }

  onDetonate() {
    if (this.onCount !== 0) return this.game.mistake(`${this.onCount} cells still on`);
    this.game.detonateSuccess();
  }

  /** Solve via Gaussian elimination over GF(2). */
  private solve(): [number, number][] {
    const N = 25;
    const rows: bigint[] = [];
    for (let i = 0; i < N; i++) {
      const r = Math.floor(i / 5), c = i % 5;
      let row = 0n;
      const set = (rr: number, cc: number) => { if (rr < 0 || rr > 4 || cc < 0 || cc > 4) return; row |= 1n << BigInt(rr * 5 + cc); };
      set(r, c); set(r - 1, c); set(r + 1, c); set(r, c - 1); set(r, c + 1);
      if (this.grid[r][c]) row |= 1n << BigInt(N); // augmented column
      rows.push(row);
    }
    // Gaussian elimination on 25 columns.
    let rank = 0;
    for (let col = 0; col < N; col++) {
      let pivot = -1;
      for (let r = rank; r < N; r++) {
        if ((rows[r] >> BigInt(col)) & 1n) { pivot = r; break; }
      }
      if (pivot < 0) continue;
      [rows[rank], rows[pivot]] = [rows[pivot], rows[rank]];
      for (let r = 0; r < N; r++) {
        if (r !== rank && ((rows[r] >> BigInt(col)) & 1n)) rows[r] ^= rows[rank];
      }
      rank++;
    }
    const sol: [number, number][] = [];
    for (let r = 0; r < N; r++) {
      // find leading col
      let col = -1;
      for (let c = 0; c < N; c++) if ((rows[r] >> BigInt(c)) & 1n) { col = c; break; }
      if (col < 0) continue;
      if ((rows[r] >> BigInt(N)) & 1n) sol.push([Math.floor(col / 5), col % 5]);
    }
    return sol;
  }

  getHints(): Hint[] {
    const sol = this.solve();
    const head = sol.slice(0, 5).map(([r, c]) => `(${r + 1},${c + 1})`).join(', ');
    const full = sol.map(([r, c]) => `(${r + 1},${c + 1})`).join(', ');
    return [
      { tier: 1, html: `"Chase the lights": from top row, press the cell directly BELOW each lit cell. Repeat row by row.` },
      { tier: 2, html: `Minimum presses to solve: <b>${sol.length}</b>. First few: ${head}…` },
      { tier: 3, html: `Press these cells in any order: <b>${full}</b>.`, highlight: sol.length ? `.lo-cell[data-rc="${sol[0][0]}-${sol[0][1]}"]` : undefined },
    ];
  }
}

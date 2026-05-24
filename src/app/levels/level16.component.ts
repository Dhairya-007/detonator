import {
  Component,
  inject,
  OnInit,
  ChangeDetectionStrategy,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { GameService } from "../services/game.service";
import { AudioService } from "../services/audio.service";
import { Hint, LevelComponent } from "../services/level.types";
import { rnd } from "../services/utils";
import { DeviceFrameComponent } from "../shared/device-frame.component";
import { DetonateButtonComponent } from "../shared/detonate-button.component";

@Component({
  selector: "app-level16",
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge cyan">CELLS ON: {{ onCount }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Click a cell to toggle it and its orthogonal neighbors. Turn ALL cells
      off.
    </p>

    <div class="lights-out">
      <div *ngFor="let row of rows; let r = index" class="lo-row">
        <div
          *ngFor="let col of row; let c = index"
          class="lo-cell"
          [class.on]="grid[r][c]"
          [attr.data-rc]="r + '-' + c"
          (click)="press(r, c)"
        ></div>
      </div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level16Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = "";
  grid: boolean[][] = [];
  rows = [0, 1, 2].map(() => [0, 1, 2]);

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    do {
      this.grid = Array.from({ length: 3 }, () =>
        Array.from({ length: 3 }, () => Math.random() < 0.5),
      );
    } while (this.onCount === 0);
    this.game.startTimer(120);
    this.game.setInstructions(`
      <p><b>Device 16 — Lights Out 3×3</b></p>
      <p>Each click toggles the cell and its orthogonal neighbors (up, down, left, right).</p>
      <div class="rule">Goal — all 9 cells OFF.</div>
      <div class="rule note">CLUE — corners affect 3 cells, edges 4, center 5. Solvable in 9 clicks or fewer.</div>
    `);
  }

  get onCount() {
    return this.grid.flat().filter(Boolean).length;
  }

  press(r: number, c: number) {
    this.audio.click();
    const toggle = (rr: number, cc: number) => {
      if (rr < 0 || rr > 2 || cc < 0 || cc > 2) return;
      this.grid[rr][cc] = !this.grid[rr][cc];
    };
    this.grid = this.grid.map((row) => [...row]);
    toggle(r, c);
    toggle(r - 1, c);
    toggle(r + 1, c);
    toggle(r, c - 1);
    toggle(r, c + 1);
  }

  onDetonate() {
    if (this.onCount !== 0)
      return this.game.mistake(`${this.onCount} cells still on`);
    this.game.detonateSuccess();
  }

  private solve(): [number, number][] {
    // Brute-force all 2^9 press patterns; pick the smallest that solves current grid.
    const start: number[] = this.grid.flat().map((b) => (b ? 1 : 0));
    const apply = (state: number[], idx: number) => {
      const r = Math.floor(idx / 3),
        c = idx % 3;
      const flips = [idx];
      if (r > 0) flips.push(idx - 3);
      if (r < 2) flips.push(idx + 3);
      if (c > 0) flips.push(idx - 1);
      if (c < 2) flips.push(idx + 1);
      const ns = [...state];
      flips.forEach((i) => (ns[i] ^= 1));
      return ns;
    };
    let best: number[] | null = null;
    for (let mask = 0; mask < 512; mask++) {
      let s = start;
      for (let b = 0; b < 9; b++)
        if (mask & (1 << b)) {
          s = apply(s, b);
        }
      if (s.every((v) => v === 0)) {
        const presses: number[] = [];
        for (let b = 0; b < 9; b++) if (mask & (1 << b)) presses.push(b);
        if (!best || presses.length < best.length) best = presses;
      }
    }
    return (best || []).map((idx) => [Math.floor(idx / 3), idx % 3]);
  }

  getHints(): Hint[] {
    const sol = this.solve();
    const list = sol.map(([r, c]) => `(${r + 1},${c + 1})`).join(", ");
    return [
      {
        tier: 1,
        html: `Each click toggles up to 5 cells. Pressing the same cell twice cancels out — order doesn't matter, only which cells you press.`,
      },
      {
        tier: 2,
        html: `Minimum presses for this board: <b>${sol.length}</b>. Hint to start: press cell (row,col) <b>(${sol[0][0] + 1},${sol[0][1] + 1})</b>.`,
      },
      {
        tier: 3,
        html: `Press cells (any order): <b>${list}</b>.`,
        highlight: `.lo-cell[data-rc="${sol[0][0]}-${sol[0][1]}"]`,
      },
    ];
  }
}

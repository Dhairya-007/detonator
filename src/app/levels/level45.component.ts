import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { rnd, shuffle } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level45',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial"></app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      5×5 Latin square. Three cells are blank. Fill them so every row AND every column contains 1–5.
    </p>

    <div class="sudoku" style="--su-size: 5">
      <div *ngFor="let row of grid; let r = index" class="su-row">
        <div *ngFor="let v of row; let c = index"
             class="su-cell"
             [class.target]="isBlank(r, c)"
             [class.given]="v > 0"
             [class.filled]="!isBlank(r, c) || hasEntry(r, c)"
             (click)="selectBlank(r, c)">
          {{ v > 0 ? v : (entries[r + '-' + c] || '?') }}
        </div>
      </div>
    </div>

    <div class="btn-panel cols-4" style="margin-top:10px" *ngIf="selected">
      <button *ngFor="let n of [1,2,3,4,5]"
              class="pbtn"
              style="color:var(--cyan);border-color:var(--cyan)"
              (click)="setVal(n)">{{ n }}</button>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level45Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  grid: number[][] = [];
  blanks: [number, number][] = [];
  answers: Record<string, number> = {};
  entries: Record<string, number | null> = {};
  selected: string | null = null;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    // Build a 5x5 latin square via cyclic + row shuffle.
    const base = [1,2,3,4,5];
    const rows = shuffle([0,1,2,3,4]);
    this.grid = rows.map(r => base.map((_, c) => ((c + r) % 5) + 1));
    // Pick 3 random cells to blank.
    const cells = shuffle([...Array(25).keys()]).slice(0, 3);
    cells.forEach(idx => {
      const r = Math.floor(idx / 5), c = idx % 5;
      this.answers[`${r}-${c}`] = this.grid[r][c];
      this.entries[`${r}-${c}`] = null;
      this.grid[r][c] = 0;
      this.blanks.push([r, c]);
    });
    this.game.startTimer(240);
    this.game.setInstructions(`
      <p><b>Device 45 — Latin Square 5×5</b></p>
      <p>Three cells need values 1–5 so every row and column has each digit exactly once.</p>
      <div class="rule">Click a blank cell to select it, then pick its value.</div>
      <div class="rule note">CLUE — for each blank, list what's already in its row & column; the missing digit is the answer.</div>
    `);
  }

  isBlank(r: number, c: number) { return this.answers[`${r}-${c}`] !== undefined; }
  hasEntry(r: number, c: number) { return this.entries[`${r}-${c}`] != null; }
  selectBlank(r: number, c: number) { if (this.isBlank(r, c)) this.selected = `${r}-${c}`; }
  setVal(n: number) {
    if (!this.selected) return;
    this.audio.click();
    this.entries = { ...this.entries, [this.selected]: n };
    this.selected = null;
  }

  onDetonate() {
    for (const k of Object.keys(this.answers)) {
      if (this.entries[k] !== this.answers[k]) {
        const [r, c] = k.split('-').map(Number);
        return this.game.mistake(`Cell (${r + 1},${c + 1}) wrong (entered ${this.entries[k]}, expected ${this.answers[k]})`);
      }
    }
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const [r, c] = this.blanks[0];
    return [
      { tier: 1, html: `For each blank, the row tells you 4 of 5 digits — the missing one is the answer.` },
      { tier: 2, html: `Blank (${r + 1},${c + 1}) row already has: ${this.grid[r].filter(v => v > 0).join(', ')}. Missing digit is the answer.` },
      { tier: 3, html: `Answers: ${this.blanks.map(([r, c]) => `(${r + 1},${c + 1})=${this.answers[`${r}-${c}`]}`).join(', ')}.` },
    ];
  }
}

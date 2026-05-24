import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { rnd, shuffle } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level23',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial"></app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      A 4×4 Latin square: each row and column contains 1, 2, 3, 4 exactly once.
      One cell is blank. Find its value.
    </p>

    <div class="sudoku">
      <div *ngFor="let row of grid; let r = index" class="su-row">
        <div *ngFor="let v of row; let c = index"
             class="su-cell"
             [class.target]="r === blankR && c === blankC"
             [class.given]="v > 0">
          {{ v > 0 ? v : '?' }}
        </div>
      </div>
    </div>

    <div class="btn-panel cols-4" style="margin-top:12px">
      <button *ngFor="let n of [1,2,3,4]"
              class="pbtn"
              style="color:var(--green);border-color:var(--green)"
              [class.lit]="picked === n"
              [attr.data-n]="n"
              (click)="pick(n)">{{ n }}</button>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level23Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  grid: number[][] = [];
  blankR = 0; blankC = 0;
  answer = 0;
  picked: number | null = null;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    const base = [[1,2,3,4],[3,4,1,2],[2,1,4,3],[4,3,2,1]];
    // randomize: shuffle column-pairs and row-pairs within blocks
    const rs = shuffle([0,1,2,3]);
    const cs = shuffle([0,1,2,3]);
    this.grid = rs.map(r => cs.map(c => base[r][c]));
    this.blankR = rnd(4); this.blankC = rnd(4);
    this.answer = this.grid[this.blankR][this.blankC];
    this.grid[this.blankR][this.blankC] = 0;
    this.game.setInstructions(`
      <p><b>Device 23 — Latin Square 4×4</b></p>
      <p>Each row and column already contains some of 1, 2, 3, 4 — uniquely.</p>
      <div class="rule">Find which number is missing from the row OR column containing the blank cell.</div>
      <div class="rule">Either approach works; both must yield the same digit.</div>
    `);
  }

  pick(n: number) { this.audio.click(); this.picked = n; }

  onDetonate() {
    if (this.picked === null) return this.game.mistake('No digit chosen');
    if (this.picked !== this.answer) return this.game.mistake(`Chose ${this.picked}, correct is ${this.answer}`);
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const row = this.grid[this.blankR].filter(v => v > 0);
    return [
      { tier: 1, html: `List what's already in the same row as the blank — the missing one is the answer.` },
      { tier: 2, html: `Row ${this.blankR + 1} contains: <b>${row.join(', ')}</b>. The missing of {1,2,3,4} is your answer.` },
      { tier: 3, html: `Answer is <b>${this.answer}</b>.`, highlight: `.pbtn[data-n="${this.answer}"]` },
    ];
  }
}

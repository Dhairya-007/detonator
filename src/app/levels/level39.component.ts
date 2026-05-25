import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { rnd, shuffle } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level39',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge cyan">OUTPUT: {{ target }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Pick exactly THREE numbers from the pool that sum to OUTPUT (no number reused).
    </p>

    <div class="btn-panel cols-4" style="margin-top:10px">
      <button *ngFor="let n of pool; let i = index"
              class="pbtn"
              style="color:var(--cyan);border-color:var(--cyan)"
              [class.lit]="picks.includes(i)"
              [attr.data-idx]="i"
              (click)="toggle(i)">{{ n }}</button>
    </div>

    <div style="text-align:center;margin-top:8px">
      <span class="badge" [class.green]="sum === target && picks.length === 3" [class.red]="picks.length === 3 && sum !== target">
        SUM: {{ sum }} ({{ picks.length }}/3)
      </span>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level39Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  pool: number[] = [];
  picks: number[] = [];
  target = 0;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    // 4-subset out of 10 — ULTRA LEGEND tier difficulty.
    const chosen = shuffle([3,5,7,11,13,17,19,23,29,31]).slice(0, 4);
    this.target = chosen.reduce((a, b) => a + b, 0);
    const rest = shuffle([1,2,4,6,8,9,10,14,15,16,18,20,21,22,25,27])
      .filter(n => !chosen.includes(n))
      .slice(0, 6);
    this.pool = shuffle([...chosen, ...rest]);
    this.game.setInstructions(`
      <p><b>Device 39 — Subset Sum</b></p>
      <p>Choose exactly 4 numbers from the pool whose sum equals OUTPUT.</p>
      <div class="rule">Click a tile to select; click again to deselect.</div>
      <div class="rule">Exactly 4 picks. No repeats.</div>
    `);
  }

  toggle(i: number) {
    this.audio.click();
    if (this.picks.includes(i)) this.picks = this.picks.filter(p => p !== i);
    else if (this.picks.length < 4) this.picks = [...this.picks, i];
  }
  get sum() { return this.picks.reduce((s, i) => s + this.pool[i], 0); }

  private solve(): number[] {
    const n = this.pool.length;
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++)
        for (let k = j + 1; k < n; k++)
          for (let l = k + 1; l < n; l++)
            if (this.pool[i] + this.pool[j] + this.pool[k] + this.pool[l] === this.target) return [i, j, k, l];
    return [];
  }

  onDetonate() {
    if (this.picks.length !== 4) return this.game.mistake(`Picked ${this.picks.length}, need exactly 4`);
    if (this.sum !== this.target) return this.game.mistake(`Sum ${this.sum} ≠ ${this.target}`);
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const sol = this.solve();
    return [
      { tier: 1, html: `Subtract one big number from OUTPUT, then find two pool numbers that sum to the remainder.` },
      { tier: 2, html: `Largest pool tile is <b>${Math.max(...this.pool)}</b>. Pair it against OUTPUT − that = <b>${this.target - Math.max(...this.pool)}</b> as the other two's target.` },
      { tier: 3, html: `Pick tiles with values <b>${sol.map(i => this.pool[i]).join(', ')}</b>.`, highlight: `.pbtn[data-idx="${sol[0]}"]` },
    ];
  }
}

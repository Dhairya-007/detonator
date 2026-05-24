import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level33',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge cyan">SUM TARGET: {{ target }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Three dials, each 0–9. Their sum must equal SUM TARGET. Each dial has its own constraint.
    </p>

    <div class="combo-lock">
      <div *ngFor="let d of dials; let i = index" class="wheel">
        <button class="wheel-btn" (click)="bump(i, +1)">▲</button>
        <div class="wheel-digit" [attr.data-idx]="i">{{ d }}</div>
        <button class="wheel-btn" (click)="bump(i, -1)">▼</button>
        <div class="badge dim" style="margin-top:4px;font-size:10px">{{ labels[i] }}</div>
      </div>
    </div>

    <div style="text-align:center;margin-top:10px">
      <span class="badge" [class.green]="sum === target" [class.red]="sum !== target">
        SUM: {{ sum }}
      </span>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level33Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  dials = [0, 0, 0];
  target = 0;
  labels = ['ODD', 'EVEN', 'PRIME'];

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.target = 9 + rnd(10);
    this.game.startTimer(150);
    this.game.setInstructions(`
      <p><b>Device 33 — Constrained Sum</b></p>
      <p>Set 3 dials so they sum to the TARGET, but each dial has a constraint:</p>
      <div class="rule">DIAL 1 — must be ODD (1, 3, 5, 7, 9).</div>
      <div class="rule">DIAL 2 — must be EVEN (0, 2, 4, 6, 8).</div>
      <div class="rule">DIAL 3 — must be PRIME (2, 3, 5, 7).</div>
      <div class="rule note">A solution exists for the chosen target.</div>
    `);
  }

  bump(i: number, dir: number) {
    this.audio.click();
    this.dials = this.dials.map((d, j) => j === i ? (d + dir + 10) % 10 : d);
  }
  get sum() { return this.dials[0] + this.dials[1] + this.dials[2]; }

  private valid(): boolean {
    const [a, b, c] = this.dials;
    return a % 2 === 1 && b % 2 === 0 && [2,3,5,7].includes(c);
  }

  private solve(): number[] {
    for (const a of [1,3,5,7,9]) for (const b of [0,2,4,6,8]) for (const c of [2,3,5,7])
      if (a + b + c === this.target) return [a, b, c];
    return [1, 0, 2];
  }

  onDetonate() {
    if (!this.valid()) return this.game.mistake('A dial violates its constraint');
    if (this.sum !== this.target) return this.game.mistake(`Sum ${this.sum} ≠ ${this.target}`);
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const sol = this.solve();
    return [
      { tier: 1, html: `Prime digits are 2, 3, 5, 7. Pin DIAL 3 first, then balance the other two.` },
      { tier: 2, html: `One valid set: <b>DIAL 1=${sol[0]}, DIAL 2=${sol[1]}, DIAL 3=${sol[2]}</b> (sum ${sol.reduce((a,b)=>a+b,0)}).` },
      { tier: 3, html: `Set dials to <b>${sol.join(' - ')}</b>, then DETONATE.` },
    ];
  }
}

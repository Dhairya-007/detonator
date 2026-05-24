import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level32',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial"></app-device-frame>

    <p style="text-align:center;font-size:18px;color:var(--cyan);letter-spacing:.1em;margin:12px 0">
      f(x) = {{ a }}x² {{ bSign }} {{ Math.abs(b) }}x {{ cSign }} {{ Math.abs(c) }}
    </p>
    <p style="text-align:center;color:var(--yellow);font-size:14px">Evaluate f({{ x }}) = ?</p>

    <div class="device-row center-row" style="gap:10px">
      <input class="num-input" type="text" inputmode="numeric" [value]="entry" (input)="onInput($event)" placeholder="result" />
      <div class="badge cyan">{{ entry || '──' }}</div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level32Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);
  Math = Math;

  serial = '';
  a = 0; b = 0; c = 0; x = 0;
  entry = '';

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.a = 1 + rnd(4);
    this.b = -5 + rnd(11);
    this.c = -5 + rnd(11);
    this.x = -3 + rnd(7);
    this.game.setInstructions(`
      <p><b>Device 32 — Polynomial Evaluator</b></p>
      <p>Compute f(x) for the given quadratic.</p>
      <div class="rule">Order of operations: powers first, then multiplication, then addition.</div>
      <div class="rule">Watch signs carefully when x is negative.</div>
      <div class="rule note">EXAMPLE — f(x)=2x²+3x−1, f(2) = 2·4 + 3·2 − 1 = 13.</div>
    `);
  }

  get bSign() { return this.b >= 0 ? '+' : '−'; }
  get cSign() { return this.c >= 0 ? '+' : '−'; }
  get answer() { return this.a * this.x * this.x + this.b * this.x + this.c; }

  onInput(e: Event) {
    this.entry = (e.target as HTMLInputElement).value.replace(/[^0-9\-]/g, '');
    (e.target as HTMLInputElement).value = this.entry;
  }

  onDetonate() {
    if (!this.entry) return this.game.mistake('No value entered');
    if (parseInt(this.entry, 10) !== this.answer) return this.game.mistake(`Entered ${this.entry}, correct ${this.answer}`);
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const sq = this.x * this.x;
    return [
      { tier: 1, html: `Compute x² first, then multiply, then add the linear and constant terms.` },
      { tier: 2, html: `x² = ${sq}. ${this.a}·${sq} = ${this.a * sq}. ${this.b}·${this.x} = ${this.b * this.x}. Sum + ${this.c}.` },
      { tier: 3, html: `f(${this.x}) = <b>${this.answer}</b>.` },
    ];
  }
}

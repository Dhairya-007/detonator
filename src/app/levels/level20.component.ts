import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { pick, rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

type Op = '+' | '-' | '×';

@Component({
  selector: 'app-level20',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial"></app-device-frame>

    <p style="text-align:center;font-size:22px;color:var(--cyan);letter-spacing:.15em;margin:14px 0">
      ({{ a }} {{ op }} {{ b }}) mod 10 = ?
    </p>

    <div class="btn-panel cols-4">
      <button *ngFor="let n of [0,1,2,3,4,5,6,7,8,9]"
              class="pbtn"
              style="color: var(--cyan); border-color: var(--cyan);"
              [class.lit]="picked === n"
              [attr.data-n]="n"
              (click)="pick(n)">{{ n }}</button>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level20Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  a = 0; b = 0;
  op: Op = '+';
  picked: number | null = null;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.a = 3 + rnd(12);
    this.b = 2 + rnd(9);
    this.op = pick<Op>(['+','-','×']);
    this.game.startTimer(60);
    this.game.setInstructions(`
      <p><b>Device 20 — Modular Math</b></p>
      <p>Compute the expression and take its value modulo 10 (the last digit).</p>
      <div class="rule">Pick the matching digit button.</div>
      <div class="rule note">EXAMPLE — (7 × 8) mod 10 = 56 mod 10 = 6.</div>
      <div class="rule warn">⏱ 60s.</div>
    `);
  }

  get answer(): number {
    const raw = this.op === '+' ? this.a + this.b
              : this.op === '-' ? this.a - this.b
              : this.a * this.b;
    return ((raw % 10) + 10) % 10;
  }

  pick(n: number) {
    this.audio.click();
    this.picked = n;
  }

  onDetonate() {
    if (this.picked === null) return this.game.mistake('No digit picked');
    if (this.picked !== this.answer) return this.game.mistake(`Picked ${this.picked}, expected ${this.answer}`);
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const raw = this.op === '+' ? this.a + this.b
              : this.op === '-' ? this.a - this.b
              : this.a * this.b;
    return [
      { tier: 1, html: `Compute the full result, then take only the units digit.` },
      { tier: 2, html: `${this.a} ${this.op} ${this.b} = <b>${raw}</b>.` },
      { tier: 3, html: `Answer is <b>${this.answer}</b>.`, highlight: `.pbtn[data-n="${this.answer}"]` },
    ];
  }
}

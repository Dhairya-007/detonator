import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { lastDigit, rnd, vowelsIn } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level13',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial" [showParity]="true" [showVowels]="true"></app-device-frame>

    <div class="combo-lock">
      <div *ngFor="let w of wheels; let i = index" class="wheel">
        <button class="wheel-btn" (click)="bump(i, +1)">▲</button>
        <div class="wheel-digit" [attr.data-idx]="i">{{ w }}</div>
        <button class="wheel-btn" (click)="bump(i, -1)">▼</button>
      </div>
    </div>
    <p style="text-align:center;color:var(--dim);font-size:11px">Three wheels — set the combination.</p>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level13Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  wheels = [0, 0, 0];
  target = [0, 0, 0];

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    const d = lastDigit(this.serial);
    const v = vowelsIn(this.serial);
    this.target = [
      d,
      (v * 3) % 10,
      (d + v) % 10,
    ];
    this.wheels = [rnd(10), rnd(10), rnd(10)];
    this.game.setInstructions(`
      <p><b>Device 13 — Combination Lock</b></p>
      <p>Three wheels. Each clue derives one digit from the serial.</p>
      <div class="rule">WHEEL 1 = last digit of serial.</div>
      <div class="rule">WHEEL 2 = (vowel count × 3) mod 10.</div>
      <div class="rule">WHEEL 3 = (last digit + vowel count) mod 10.</div>
      <div class="rule note">CLUE — badges above show the parity and vowel counts so you can compute directly.</div>
    `);
  }

  bump(i: number, dir: number) {
    this.audio.click();
    this.wheels = this.wheels.map((w, j) => j === i ? (w + dir + 10) % 10 : w);
  }

  onDetonate() {
    if (this.wheels.some((w, i) => w !== this.target[i])) {
      return this.game.mistake(`Wheels at ${this.wheels.join('-')} — expected ${this.target.join('-')}`);
    }
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const d = lastDigit(this.serial);
    const v = vowelsIn(this.serial);
    return [
      { tier: 1, html: `Each wheel comes from a single formula on the serial — solve in any order.` },
      { tier: 2, html: `Last digit <b>${d}</b>, vowels <b>${v}</b>. Wheel 2 = ${v}×3 mod 10 = <b>${this.target[1]}</b>. Wheel 3 = ${d}+${v} mod 10 = <b>${this.target[2]}</b>.` },
      { tier: 3, html: `Set wheels to <b>${this.target.join(' - ')}</b>, then DETONATE.`, highlight: '.wheel-digit[data-idx="0"]' },
    ];
  }
}

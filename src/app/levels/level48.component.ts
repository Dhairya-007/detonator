import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { lastDigit, pick, rnd, shuffle, vowelsIn } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

type Op = '+' | '-' | '×';

@Component({
  selector: 'app-level48',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial" [showParity]="true" [showVowels]="true" [showDigits]="true"></app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Universal Device. The detonation code = concatenation of FOUR computed digits.
    </p>

    <div class="rule">D1 = last digit of serial.</div>
    <div class="rule">D2 = (vowel count × 3 + last digit) mod 10.</div>
    <div class="rule">D3 = result of <b style="color:var(--yellow)">{{ a }} {{ op }} {{ b }}</b>, then mod 10.</div>
    <div class="rule">D4 = number of digits in the serial (count of 0-9 chars).</div>

    <div class="device-row center-row" style="gap:14px;margin-top:14px">
      <input class="num-input" type="text" inputmode="numeric" maxlength="4" [value]="entry" (input)="onInput($event)" placeholder="4 digits" style="width:120px;text-align:center" />
      <div class="badge cyan" style="font-size:22px;padding:8px 14px">{{ entry.padEnd(4, '─') }}</div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level48Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  a = 0; b = 0;
  op: Op = '+';
  entry = '';

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.a = 6 + rnd(20);
    this.b = 3 + rnd(15);
    this.op = pick<Op>(['+','-','×']);
    this.game.startTimer(240);
    this.game.setInstructions(`
      <p><b>Device 48 — Universal Code</b></p>
      <p>Compute four digits and concatenate them as the detonation code.</p>
      <div class="rule">Pay close attention to the badges above — each one is an input.</div>
    `);
  }

  private d1() { return lastDigit(this.serial); }
  private d2() { return (vowelsIn(this.serial) * 3 + lastDigit(this.serial)) % 10; }
  private d3() {
    const raw = this.op === '+' ? this.a + this.b : this.op === '-' ? this.a - this.b : this.a * this.b;
    return ((raw % 10) + 10) % 10;
  }
  private d4() { return (this.serial.match(/[0-9]/g) || []).length; }
  private answer(): string { return `${this.d1()}${this.d2()}${this.d3()}${this.d4()}`; }

  onInput(e: Event) {
    this.entry = (e.target as HTMLInputElement).value.replace(/[^0-9]/g, '').slice(0, 4);
    (e.target as HTMLInputElement).value = this.entry;
  }

  onDetonate() {
    if (this.entry !== this.answer()) return this.game.mistake(`Code ${this.entry || '─'} ≠ ${this.answer()}`);
    this.audio.click();
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    return [
      { tier: 1, html: `Solve each digit independently. The serial badges (parity, vowels, digits) cover D1, D2, D4.` },
      { tier: 2, html: `D1=${this.d1()}, D2=(${vowelsIn(this.serial)}·3+${lastDigit(this.serial)}) mod 10 = ${this.d2()}, D4=${this.d4()}.` },
      { tier: 3, html: `Code = <b>${this.answer()}</b>.` },
    ];
  }
}

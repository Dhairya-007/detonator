import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

const HEX = '0123456789ABCDEF';

@Component({
  selector: 'app-level22',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge cyan">DECIMAL TARGET: {{ target }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Type the 2-digit HEX equivalent of TARGET (00–FF).
    </p>

    <div class="device-row center-row" style="gap:10px">
      <div class="hex-display">{{ entry || '──' }}</div>
      <button class="btn" (click)="back()" [disabled]="!entry">← BACK</button>
    </div>

    <div class="btn-panel cols-4">
      <button *ngFor="let h of hex"
              class="pbtn"
              style="color: var(--magenta); border-color: var(--magenta);"
              [attr.data-hex]="h"
              (click)="press(h)">{{ h }}</button>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level22Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  hex = HEX.split('');
  entry = '';
  target = 0;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.target = 16 + rnd(240);
    this.game.setInstructions(`
      <p><b>Device 22 — Hex Pad</b></p>
      <p>Hexadecimal uses digits 0–9 and letters A–F (10–15).</p>
      <div class="rule">Convert TARGET to a 2-digit hex value.</div>
      <div class="rule note">EXAMPLE — 255 → FF, 100 → 64, 16 → 10.</div>
    `);
  }

  press(h: string) {
    if (this.entry.length >= 2) return;
    this.audio.click();
    this.entry += h;
  }
  back() { this.entry = this.entry.slice(0, -1); }

  onDetonate() {
    const want = this.target.toString(16).toUpperCase().padStart(2, '0');
    if (this.entry !== want) return this.game.mistake(`Entered "${this.entry || '─'}", expected "${want}"`);
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const want = this.target.toString(16).toUpperCase().padStart(2, '0');
    const hi = Math.floor(this.target / 16);
    const lo = this.target % 16;
    return [
      { tier: 1, html: `Divide by 16. The quotient is the first hex digit, the remainder is the second.` },
      { tier: 2, html: `${this.target} ÷ 16 = ${hi} remainder ${lo}. So first digit = <b>${hi.toString(16).toUpperCase()}</b>, second = <b>${lo.toString(16).toUpperCase()}</b>.` },
      { tier: 3, html: `Type <b>${want}</b>.`, highlight: `.pbtn[data-hex="${want[0]}"]` },
    ];
  }
}

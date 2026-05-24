import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { cssColor, rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

const BANDS = ['black','red','green','blue','yellow','orange','purple','white'];
const BAND_VAL: Record<string, number> = {
  black: 0, red: 1, green: 2, blue: 3, yellow: 4, orange: 5, purple: 6, white: 7,
};

@Component({
  selector: 'app-level12',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial"></app-device-frame>

    <div class="badge dim" style="display:block;text-align:center;margin:10px 0">RESISTOR BANDS</div>
    <div style="display:flex;gap:14px;justify-content:center;align-items:center">
      <div *ngFor="let b of bands; let i = index"
           style="width:42px;height:80px;border-radius:6px;border:1px solid #2a3656"
           [style.background]="cssColor(b)"
           [style.boxShadow]="'0 0 14px ' + cssColor(b)">
        <div style="text-align:center;color:#000;font-size:10px;font-weight:700;margin-top:4px">{{ b.toUpperCase() }}</div>
      </div>
    </div>

    <p style="text-align:center;margin-top:14px">VALUE = first × 10 + second, then × 10^third</p>

    <div class="device-row center-row" style="gap:10px;flex-wrap:wrap">
      <input class="num-input" type="text" inputmode="numeric" maxlength="6" [value]="entry" (input)="onInput($event)" placeholder="enter Ω" />
      <div class="badge cyan">{{ entry || '────' }} Ω</div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level12Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  bands: string[] = [];
  target = 0;
  entry = '';
  cssColor = cssColor;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    const a = BANDS[1 + rnd(7)];
    const b = BANDS[rnd(8)];
    const c = BANDS[rnd(4)];
    this.bands = [a, b, c];
    this.target = (BAND_VAL[a] * 10 + BAND_VAL[b]) * Math.pow(10, BAND_VAL[c]);
    this.game.setInstructions(`
      <p><b>Device 12 — Resistor Code</b></p>
      <p>Three colored bands encode a resistance in ohms.</p>
      <div class="rule">Each color → digit: black=0, red=1, green=2, blue=3, yellow=4, orange=5, purple=6, white=7.</div>
      <div class="rule">VALUE = (band1 × 10 + band2) × 10<sup>band3</sup>.</div>
      <div class="rule">Type the result and DETONATE.</div>
      <div class="rule note">EXAMPLE — RED-GREEN-RED = (1×10+2) × 10^1 = 120 Ω.</div>
    `);
  }

  onInput(e: Event) {
    this.entry = (e.target as HTMLInputElement).value.replace(/[^0-9]/g, '');
    (e.target as HTMLInputElement).value = this.entry;
  }

  onDetonate() {
    if (!this.entry) return this.game.mistake('No value entered');
    if (+this.entry !== this.target) return this.game.mistake(`Entered ${this.entry} Ω, expected ${this.target} Ω`);
    this.audio.click();
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const [a, b, c] = this.bands;
    return [
      { tier: 1, html: `Two digits and a multiplier. Read left to right.` },
      { tier: 2, html: `${a.toUpperCase()}=${BAND_VAL[a]}, ${b.toUpperCase()}=${BAND_VAL[b]}, ${c.toUpperCase()}=${BAND_VAL[c]}. Compute (${BAND_VAL[a]}×10+${BAND_VAL[b]}) × 10^${BAND_VAL[c]}.` },
      { tier: 3, html: `Type <b>${this.target}</b> and DETONATE.` },
    ];
  }
}

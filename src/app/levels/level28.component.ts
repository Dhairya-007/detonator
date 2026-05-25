import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { pick } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

const T9: Record<string, string> = {
  '2': 'ABC', '3': 'DEF', '4': 'GHI', '5': 'JKL',
  '6': 'MNO', '7': 'PQRS', '8': 'TUV', '9': 'WXYZ',
};

@Component({
  selector: 'app-level28',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge magenta">WORD: {{ word }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Type the digits that spell the WORD on a phone keypad (one digit per letter).
    </p>

    <div class="device-row center-row" style="gap:10px">
      <div class="hex-display">{{ entry || '────' }}</div>
      <button class="btn" (click)="back()" [disabled]="!entry">← BACK</button>
    </div>

    <div class="keypad">
      <button *ngFor="let kv of keys"
              class="keypad-btn"
              [attr.data-digit]="kv.digit"
              (click)="press(kv.digit)">
        <div class="kp-d">{{ kv.digit }}</div>
        <div class="kp-l">{{ kv.letters }}</div>
      </button>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level28Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  word = '';
  entry = '';
  keys = Object.entries(T9).map(([digit, letters]) => ({ digit, letters }));

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.word = pick(['DEFUSE', 'PRIMED', 'CIRCUIT', 'RELAY', 'IGNITER', 'TRIGGER']);
    this.game.setInstructions(`
      <p><b>Device 28 — Phone Keypad</b></p>
      <p>Standard T9 mapping: 2=ABC, 3=DEF, 4=GHI, 5=JKL, 6=MNO, 7=PQRS, 8=TUV, 9=WXYZ.</p>
      <div class="rule">Press ONE digit per letter of the WORD.</div>
      <div class="rule note">EXAMPLE — "CAT" → 2, 2, 8.</div>
    `);
  }

  press(d: string) {
    if (this.entry.length >= this.word.length) return;
    this.audio.click();
    this.entry += d;
  }
  back() { this.entry = this.entry.slice(0, -1); }

  private solution(): string {
    return this.word.split('').map(L => {
      for (const [d, ls] of Object.entries(T9)) if (ls.includes(L)) return d;
      return '';
    }).join('');
  }

  onDetonate() {
    const want = this.solution();
    if (this.entry !== want) return this.game.mistake(`Entered "${this.entry || '─'}", expected "${want}"`);
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const want = this.solution();
    return [
      { tier: 1, html: `Each letter sits on exactly one digit. Look for it in the small text under each digit.` },
      { tier: 2, html: `${this.word[0]} is on digit <b>${want[0]}</b>. ${this.word[1]} on <b>${want[1]}</b>.` },
      { tier: 3, html: `Type <b>${want}</b>.`, highlight: `.keypad-btn[data-digit="${want[0]}"]` },
    ];
  }
}

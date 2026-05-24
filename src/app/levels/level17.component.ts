import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { pick } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
};

@Component({
  selector: 'app-level17',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge magenta">TARGET LETTER: {{ letter }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Tap the morse pattern for the target letter. Use the chart below.
    </p>

    <div class="device-row center-row" style="gap:14px">
      <button class="dot-btn" (click)="enter('.')">●  DOT</button>
      <button class="dash-btn" (click)="enter('-')">━ DASH</button>
      <button class="btn" (click)="undo()" [disabled]="!entry">← UNDO</button>
    </div>
    <div class="picked-row" style="margin-top:10px;letter-spacing:.5em">{{ entry || '─' }}</div>

    <div class="morse-chart">
      <div *ngFor="let kv of chartKeys" class="morse-cell">
        <b>{{ kv }}</b> {{ MORSE[kv] }}
      </div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level17Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  letter = 'A';
  entry = '';
  MORSE = MORSE;
  chartKeys = Object.keys(MORSE);

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.letter = pick(this.chartKeys);
    this.game.setInstructions(`
      <p><b>Device 17 — Morse Pad</b></p>
      <p>Each letter has a unique sequence of dots and dashes.</p>
      <div class="rule">Read the morse code for the TARGET LETTER from the chart.</div>
      <div class="rule">Tap DOT (●) and DASH (━) buttons to enter the pattern, then DETONATE.</div>
      <div class="rule note">EXAMPLE — "A" = ●━, "S" = ●●●.</div>
    `);
  }

  enter(c: string) {
    if (this.entry.length >= 5) return;
    this.audio.click();
    this.entry += c;
  }
  undo() { this.entry = this.entry.slice(0, -1); }

  onDetonate() {
    if (this.entry !== MORSE[this.letter]) {
      return this.game.mistake(`Entered "${this.entry}", expected "${MORSE[this.letter]}"`);
    }
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const m = MORSE[this.letter];
    return [
      { tier: 1, html: `Find the target letter in the chart. The first character is the first tap.` },
      { tier: 2, html: `<b>${this.letter}</b> = <b>${m}</b>. That's ${m.split('').map(c => c === '.' ? 'DOT' : 'DASH').join(' → ')}.` },
      { tier: 3, html: `Tap exactly: <b>${m.replace(/\./g, '●').replace(/-/g, '━')}</b>.` },
    ];
  }
}

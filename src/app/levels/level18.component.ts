import { Component, inject, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { cssColor, rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

const COLORS = ['red','blue','yellow','green','white','purple'];
interface Guess { picks: string[]; correct: number; misplaced: number; }

@Component({
  selector: 'app-level18',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge dim">GUESSES LEFT: {{ 6 - guesses.length }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Guess the secret 4-color combination. After each submit you'll see how many are exact (●) and how many are correct color but wrong position (○).
    </p>

    <div style="display:flex;gap:8px;justify-content:center;margin:10px 0">
      <div *ngFor="let slot of current; let i = index"
           class="mm-slot"
           [style.background]="slot ? cssColor(slot) : '#0a1020'"
           [style.boxShadow]="slot ? '0 0 10px ' + cssColor(slot) : 'none'"
           (click)="clearSlot(i)"></div>
    </div>
    <div style="display:flex;gap:8px;justify-content:center;margin:6px 0;flex-wrap:wrap">
      <button *ngFor="let c of palette"
              class="mm-color"
              [style.background]="cssColor(c)"
              [style.boxShadow]="'0 0 8px ' + cssColor(c)"
              [attr.data-color]="c"
              (click)="pick(c)"></button>
    </div>
    <div class="device-row center-row" style="gap:10px">
      <button class="btn" (click)="submit()" [disabled]="current.includes('')">SUBMIT GUESS</button>
    </div>

    <div *ngFor="let g of guesses; let i = index" class="mm-row">
      <span style="color:var(--dim);width:24px">{{ i + 1 }}.</span>
      <span *ngFor="let p of g.picks"
            class="mm-pip" [style.background]="cssColor(p)"></span>
      <span class="badge green" style="margin-left:8px">● {{ g.correct }}</span>
      <span class="badge" style="color:var(--yellow)">○ {{ g.misplaced }}</span>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level18Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);
  private cd = inject(ChangeDetectorRef);

  serial = '';
  palette = COLORS;
  secret: string[] = [];
  current: string[] = ['', '', '', ''];
  guesses: Guess[] = [];
  cssColor = cssColor;
  cracked = false;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.secret = Array.from({ length: 4 }, () => COLORS[rnd(COLORS.length)]);
    this.game.setInstructions(`
      <p><b>Device 18 — Mastermind</b></p>
      <p>The device has chosen a secret 4-color code (colors may repeat). You have 6 attempts.</p>
      <div class="rule">Click colors to fill the row, then SUBMIT.</div>
      <div class="rule"><b>●</b> = right color AND right position.</div>
      <div class="rule"><b>○</b> = right color, wrong position.</div>
      <div class="rule">When you have all 4 ●s, DETONATE.</div>
      <div class="rule note">Click a filled slot to clear it.</div>
    `);
  }

  pick(c: string) {
    const slot = this.current.findIndex(s => !s);
    if (slot === -1) return;
    this.audio.click();
    this.current = this.current.map((s, i) => i === slot ? c : s);
  }
  clearSlot(i: number) {
    this.current = this.current.map((s, j) => j === i ? '' : s);
  }

  submit() {
    if (this.current.includes('')) return;
    const picks = [...this.current];
    let correct = 0;
    const sCopy = [...this.secret], gCopy = [...picks];
    for (let i = 0; i < 4; i++) if (gCopy[i] === sCopy[i]) { correct++; sCopy[i] = '*'; gCopy[i] = '#'; }
    let misplaced = 0;
    for (let i = 0; i < 4; i++) {
      if (gCopy[i] === '#') continue;
      const idx = sCopy.indexOf(gCopy[i]);
      if (idx >= 0) { misplaced++; sCopy[idx] = '*'; }
    }
    this.guesses = [...this.guesses, { picks, correct, misplaced }];
    this.current = ['', '', '', ''];
    if (correct === 4) {
      this.cracked = true;
      this.game.pushLog({ text: 'Code cracked — press DETONATE', kind: 'ok' });
    } else if (this.guesses.length >= 6) {
      this.game.mistake('Out of guesses');
    }
    this.cd.markForCheck();
  }

  onDetonate() {
    if (!this.cracked) return this.game.mistake('Code not yet cracked');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    return [
      { tier: 1, html: `Use the first guess to scan the palette. ○ pips reveal a color is in the code somewhere.` },
      { tier: 2, html: `If you've used a color and gotten 0 ●/○, it's not in the code at all. Eliminate aggressively.` },
      { tier: 3, html: `Secret is <b>${this.secret.map(c => c.toUpperCase()).join(' ')}</b>. Submit that and DETONATE.` },
    ];
  }
}

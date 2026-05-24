import { Component, inject, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { cssColor, rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

const COLORS = ['red','blue','yellow','green','white','purple','orange','cyan'];
interface Guess { picks: string[]; correct: number; misplaced: number; }

@Component({
  selector: 'app-level43',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge dim">GUESSES LEFT: {{ 8 - guesses.length }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Mastermind HARD: 5 slots, 8 colors, no duplicates allowed in the secret.
    </p>

    <div style="display:flex;gap:8px;justify-content:center;margin:10px 0">
      <div *ngFor="let slot of current; let i = index"
           class="mm-slot"
           [style.background]="slot ? cssColor(slot) : '#0a1020'"
           [style.boxShadow]="slot ? '0 0 10px ' + cssColor(slot) : 'none'"
           (click)="clearSlot(i)"></div>
    </div>
    <div style="display:flex;gap:6px;justify-content:center;margin:6px 0;flex-wrap:wrap">
      <button *ngFor="let c of palette"
              class="mm-color"
              [style.background]="cssColor(c)"
              [attr.data-color]="c"
              (click)="pickColor(c)"></button>
    </div>
    <div class="device-row center-row">
      <button class="btn" (click)="submit()" [disabled]="current.includes('')">SUBMIT</button>
    </div>

    <div *ngFor="let g of guesses; let i = index" class="mm-row">
      <span style="color:var(--dim);width:24px">{{ i + 1 }}.</span>
      <span *ngFor="let p of g.picks" class="mm-pip" [style.background]="cssColor(p)"></span>
      <span class="badge green" style="margin-left:8px">● {{ g.correct }}</span>
      <span class="badge" style="color:var(--yellow)">○ {{ g.misplaced }}</span>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level43Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);
  private cd = inject(ChangeDetectorRef);

  serial = '';
  palette = COLORS;
  secret: string[] = [];
  current: string[] = ['', '', '', '', ''];
  guesses: Guess[] = [];
  cssColor = cssColor;
  cracked = false;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    const shuffled = [...COLORS].sort(() => Math.random() - 0.5);
    this.secret = shuffled.slice(0, 5);
    this.game.startTimer(360);
    this.game.setInstructions(`
      <p><b>Device 43 — Mastermind HARD</b></p>
      <p>5-slot secret using 5 distinct colors from the 8-color palette. 8 attempts.</p>
      <div class="rule">SECRET HAS NO DUPLICATES — this lets you use each ○ pip definitively.</div>
      <div class="rule">● = right color & position. ○ = right color, wrong position.</div>
    `);
  }

  pickColor(c: string) {
    const slot = this.current.findIndex(s => !s);
    if (slot === -1) return;
    this.audio.click();
    this.current = this.current.map((s, i) => i === slot ? c : s);
  }
  clearSlot(i: number) { this.current = this.current.map((s, j) => j === i ? '' : s); }

  submit() {
    if (this.current.includes('')) return;
    const picks = [...this.current];
    let correct = 0, misplaced = 0;
    const sCopy = [...this.secret], gCopy = [...picks];
    for (let i = 0; i < 5; i++) if (gCopy[i] === sCopy[i]) { correct++; sCopy[i] = '*'; gCopy[i] = '#'; }
    for (let i = 0; i < 5; i++) {
      if (gCopy[i] === '#') continue;
      const idx = sCopy.indexOf(gCopy[i]);
      if (idx >= 0) { misplaced++; sCopy[idx] = '*'; }
    }
    this.guesses = [...this.guesses, { picks, correct, misplaced }];
    this.current = ['', '', '', '', ''];
    if (correct === 5) { this.cracked = true; this.game.pushLog({ text: 'Cracked — DETONATE', kind: 'ok' }); }
    else if (this.guesses.length >= 8) this.game.mistake('Out of guesses');
    this.cd.markForCheck();
  }

  onDetonate() {
    if (!this.cracked) return this.game.mistake('Code not cracked');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    return [
      { tier: 1, html: `Spend the first two guesses scanning: 5 colors then the other 3. After that you know exactly which 5 are in the secret.` },
      { tier: 2, html: `Since the secret has no duplicates, every ○+● pip is one definite color in the code.` },
      { tier: 3, html: `Secret is <b>${this.secret.map(c => c.toUpperCase()).join(' ')}</b>.` },
    ];
  }
}

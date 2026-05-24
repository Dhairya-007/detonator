import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { pick, shuffle } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level31',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge magenta">SCRAMBLED: {{ scrambled.join('') }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      The letters spell one English word. Tap them in the correct order.
    </p>

    <div class="device-row center-row" style="gap:8px;flex-wrap:wrap">
      <button *ngFor="let l of scrambled; let i = index"
              class="tile"
              [class.used]="picks.includes(i)"
              [attr.data-idx]="i"
              (click)="pick(i)">{{ l }}</button>
    </div>

    <div class="picked-row" style="margin-top:14px">{{ chosenLetters() || '─' }}</div>

    <div class="device-row center-row">
      <button class="btn" (click)="undo()" [disabled]="picks.length === 0">← UNDO</button>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level31Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  word = '';
  scrambled: string[] = [];
  picks: number[] = [];

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.word = pick(['EXPLODE','PRIMER','WIRING','SIGNAL','CIRCUIT','PAYLOAD']);
    let arr: string[];
    do { arr = shuffle(this.word.split('')); }
    while (arr.join('') === this.word);
    this.scrambled = arr;
    this.game.startTimer(120);
    this.game.setInstructions(`
      <p><b>Device 31 — Anagram Lock</b></p>
      <p>Rearrange the scrambled letters to spell one English word.</p>
      <div class="rule">Click letters in order to build the answer. UNDO removes the last pick.</div>
      <div class="rule note">It's a word you'd see in a bomb manual. Think parts of a device.</div>
      <div class="rule warn">⏱ 120s.</div>
    `);
  }

  pick(i: number) {
    if (this.picks.includes(i) || this.picks.length >= this.word.length) return;
    this.audio.click();
    this.picks = [...this.picks, i];
  }
  undo() { if (this.picks.length) this.picks = this.picks.slice(0, -1); }
  chosenLetters() { return this.picks.map(i => this.scrambled[i]).join(''); }

  onDetonate() {
    if (this.chosenLetters() !== this.word) return this.game.mistake(`Spelled "${this.chosenLetters() || '─'}", not the right word`);
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    return [
      { tier: 1, html: `Look for common 2- or 3-letter prefixes: "EX-", "PR-", "WI-".` },
      { tier: 2, html: `First letter is <b>${this.word[0]}</b>. Word has <b>${this.word.length}</b> letters.` },
      { tier: 3, html: `Word is <b>${this.word}</b>.` },
    ];
  }
}

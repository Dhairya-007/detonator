import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { lastDigit, pick, rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level11',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial" [showParity]="true">
      <div class="badge magenta">CIPHER: {{ encoded }}</div>
      <div class="badge cyan">SHIFT: {{ shift }}</div>
    </app-device-frame>

    <div class="btn-panel cols-4" style="margin-top:14px">
      <button *ngFor="let l of letters"
              class="pbtn"
              style="color: var(--cyan); border-color: var(--cyan);"
              [attr.data-letter]="l"
              [class.lit]="picks.includes(l)"
              (click)="pickLetter(l)">{{ l }}</button>
    </div>
    <div class="picked-row" style="margin-top:10px">{{ picks.join('') || '─' }}</div>
    <div class="device-row center-row">
      <button class="btn" (click)="undo()" [disabled]="picks.length === 0">← UNDO</button>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level11Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  plain = '';
  encoded = '';
  shift = 0;
  letters: string[] = [];
  picks: string[] = [];

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.plain = pick(['ARM', 'BOMB', 'FUSE', 'WIRE', 'CODE', 'TRIP']);
    this.shift = 1 + (lastDigit(this.serial) % 5) + rnd(2);
    this.encoded = this.plain.split('').map(c =>
      String.fromCharCode(((c.charCodeAt(0) - 65 + this.shift) % 26) + 65)
    ).join('');
    const pool = new Set<string>(this.plain.split(''));
    while (pool.size < 8) pool.add(String.fromCharCode(65 + rnd(26)));
    this.letters = [...pool].sort(() => Math.random() - 0.5);
    this.game.setInstructions(`
      <p><b>Device 11 — Caesar Decoder</b></p>
      <p>A Caesar cipher has shifted each letter forward by a fixed amount. Reverse it to recover the plaintext.</p>
      <div class="rule">CIPHER badge shows the encrypted word. SHIFT badge shows the shift amount.</div>
      <div class="rule">For each cipher letter, go <b>BACK</b> by SHIFT in the alphabet (A wraps to Z).</div>
      <div class="rule">Click the letter buttons in order to type the plaintext, then DETONATE.</div>
      <div class="rule note">EXAMPLE — cipher "C" with shift 2 → plaintext "A".</div>
    `);
  }

  pickLetter(l: string) {
    if (this.picks.length >= this.plain.length) return;
    this.audio.click();
    this.picks = [...this.picks, l];
  }
  undo() { if (this.picks.length) this.picks = this.picks.slice(0, -1); }

  onDetonate() {
    if (this.picks.join('') !== this.plain) {
      return this.game.mistake(`Decoded "${this.picks.join('') || '(empty)'}" — wrong plaintext`);
    }
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    return [
      { tier: 1, html: `Shift <em>back</em>, not forward. The CIPHER is the result <em>after</em> shifting.` },
      { tier: 2, html: `First cipher letter <b>${this.encoded[0]}</b> minus shift <b>${this.shift}</b> → plaintext <b>${this.plain[0]}</b>.` },
      { tier: 3, html: `Plaintext is <b>${this.plain}</b>. Click those letters in order.`, highlight: `.pbtn[data-letter="${this.plain[0]}"]` },
    ];
  }
}

import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { lettersIn, pick } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level38',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial" [showLetters]="true">
      <div class="badge magenta">CIPHER: {{ cipher }}</div>
      <div class="badge cyan">KEY: {{ key }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Vigenère cipher. KEY is derived from the serial's letters. Decode each letter using the key letter at the matching position.
    </p>

    <div class="device-row center-row" style="gap:10px;flex-wrap:wrap">
      <input class="num-input" type="text" maxlength="6" [value]="entry" (input)="onInput($event)" placeholder="plaintext" style="text-transform:uppercase;width:150px" />
      <div class="badge cyan">{{ entry || '─' }}</div>
    </div>

    <p style="color:var(--dim);font-size:11px;text-align:center;margin-top:8px">
      To decode: shift cipher letter BACK by (key letter's A=0 position).
    </p>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level38Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  plain = '';
  cipher = '';
  key = '';
  entry = '';

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.plain = pick(['ARMED','READY','PRIME','TRIGR']);
    // Build key from serial letters; if not enough, pad with 'A'.
    const ls = lettersIn(this.serial);
    while (ls.length < this.plain.length) ls.push('A');
    this.key = ls.slice(0, this.plain.length).join('');
    this.cipher = this.plain.split('').map((c, i) => {
      const shift = this.key.charCodeAt(i) - 65;
      return String.fromCharCode(((c.charCodeAt(0) - 65 + shift) % 26) + 65);
    }).join('');
    this.game.startTimer(180);
    this.game.setInstructions(`
      <p><b>Device 38 — Vigenère Cipher</b></p>
      <p>Each cipher letter has been shifted by the matching KEY letter's position (A=0, B=1, …).</p>
      <div class="rule">Decode position i: plaintext[i] = cipher[i] shifted BACK by (key[i] − 'A').</div>
      <div class="rule">Type the plaintext (uppercase, ${this.plain.length} letters).</div>
      <div class="rule note">EXAMPLE — cipher "C" with key "B" (shift 1) → plaintext "B".</div>
    `);
  }

  onInput(e: Event) {
    const el = e.target as HTMLInputElement;
    this.entry = el.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, this.plain.length);
    el.value = this.entry;
  }

  onDetonate() {
    if (this.entry !== this.plain) return this.game.mistake(`Decoded "${this.entry || '─'}", expected "${this.plain}"`);
    this.audio.click();
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const shifts = this.key.split('').map(k => k.charCodeAt(0) - 65);
    return [
      { tier: 1, html: `KEY's first letter shifts CIPHER's first letter. Don't try a single Caesar shift — each position uses its own key letter.` },
      { tier: 2, html: `Shifts per position: <b>${shifts.join(', ')}</b>. First letter: cipher <b>${this.cipher[0]}</b> back by ${shifts[0]} → <b>${this.plain[0]}</b>.` },
      { tier: 3, html: `Plaintext is <b>${this.plain}</b>.` },
    ];
  }
}

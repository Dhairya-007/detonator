import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { pick, rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level44',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge magenta">CIPHER: {{ cipher }}</div>
      <div class="badge cyan">SHIFT: {{ shift }}</div>
      <div class="badge dim">{{ direction === 'reverse' ? 'REVERSE THEN SHIFT BACK' : 'SHIFT BACK THEN REVERSE' }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Two transformations were applied. Undo them <b>in opposite order</b>.
    </p>

    <div class="device-row center-row" style="gap:10px;flex-wrap:wrap">
      <input class="num-input" type="text" maxlength="6" [value]="entry" (input)="onInput($event)" placeholder="plaintext" style="text-transform:uppercase;width:160px" />
      <div class="badge cyan">{{ entry || '─' }}</div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level44Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  plain = '';
  cipher = '';
  shift = 0;
  direction: 'reverse' | 'forward' = 'reverse';
  entry = '';

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.plain = pick(['DETONATE','PRIMED','TRIGGER','VOLTAGE','RELAY']);
    this.shift = 3 + rnd(8);
    this.direction = Math.random() < 0.5 ? 'reverse' : 'forward';
    // Encode: forward → shift then reverse; reverse → reverse then shift.
    const shifted = this.plain.split('').map(c => String.fromCharCode(((c.charCodeAt(0) - 65 + this.shift) % 26) + 65)).join('');
    this.cipher = this.direction === 'forward' ? [...shifted].reverse().join('') : [...this.plain].reverse().join('').split('').map(c => String.fromCharCode(((c.charCodeAt(0) - 65 + this.shift) % 26) + 65)).join('');
    this.game.startTimer(180);
    this.game.setInstructions(`
      <p><b>Device 44 — Two-Stage Cipher</b></p>
      <p>Two transformations were chained: Caesar shift + string reverse, in some order.</p>
      <div class="rule">If the device says "SHIFT BACK THEN REVERSE" — first shift each cipher letter back by SHIFT, then reverse the string.</div>
      <div class="rule">If it says "REVERSE THEN SHIFT BACK" — first reverse the string, then shift each letter back by SHIFT.</div>
      <div class="rule note">EXAMPLE — cipher "FED" shift 3 forward+reverse → plaintext "CAB" or "BAC" depending on order.</div>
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
    const shifted = this.cipher.split('').map(c => String.fromCharCode(((c.charCodeAt(0) - 65 - this.shift + 26) % 26) + 65)).join('');
    const reversed = [...this.cipher].reverse().join('');
    return [
      { tier: 1, html: `Apply the inverse operations in REVERSE ORDER. If shift was applied last, undo it first.` },
      { tier: 2, html: `Shifted-back: <b>${shifted}</b>. Reversed: <b>${reversed}</b>. The plaintext is one of these transformed by the other operation.` },
      { tier: 3, html: `Plaintext is <b>${this.plain}</b>.` },
    ];
  }
}

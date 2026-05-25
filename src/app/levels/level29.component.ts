import { Component, inject, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level29',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge cyan">ROUND {{ matched }}/{{ sequence.length }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Watch the sequence, then repeat it on the same buttons.
    </p>

    <div class="simon-grid">
      <button *ngFor="let s of slots; let i = index"
              class="simon-btn"
              [class.flash]="flashing === i"
              [style.background]="bg(i)"
              [style.borderColor]="bg(i)"
              [attr.data-idx]="i"
              (click)="press(i)">{{ i + 1 }}</button>
    </div>

    <div class="device-row center-row" style="gap:10px">
      <button class="btn" (click)="replay()" [disabled]="playing">▶ REPLAY SEQUENCE</button>
      <span class="badge dim">Length: {{ sequence.length }}</span>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level29Component implements OnInit, OnDestroy, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);
  private cd = inject(ChangeDetectorRef);

  serial = '';
  slots = [0, 1, 2, 3];
  sequence: number[] = [];
  matched = 0;
  playing = false;
  flashing: number | null = null;
  timers: any[] = [];

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.sequence = Array.from({ length: 9 }, () => rnd(4));
    this.game.setInstructions(`
      <p><b>Device 29 — Memory Pad</b></p>
      <p>Nine-step sequence. Watch it, then play it back. REPLAY shows it again (uses no hint).</p>
      <div class="rule">Press the buttons in the EXACT order they flashed.</div>
      <div class="rule note">When all 9 are matched, DETONATE.</div>
    `);
    setTimeout(() => this.replay(), 400);
  }

  ngOnDestroy() { this.timers.forEach(t => clearTimeout(t)); }

  bg(i: number) { return ['#ff3344','#3a8dff','#ffd400','#00ff88'][i]; }

  replay() {
    if (this.playing) return;
    this.playing = true;
    this.matched = 0;
    this.timers.forEach(t => clearTimeout(t));
    this.timers = [];
    this.sequence.forEach((s, k) => {
      this.timers.push(setTimeout(() => {
        this.flashing = s; this.audio.click(); this.cd.markForCheck();
      }, k * 700));
      this.timers.push(setTimeout(() => { this.flashing = null; this.cd.markForCheck(); }, k * 700 + 400));
    });
    this.timers.push(setTimeout(() => { this.playing = false; this.cd.markForCheck(); }, this.sequence.length * 700 + 200));
  }

  press(i: number) {
    if (this.playing) return;
    this.audio.click();
    if (i === this.sequence[this.matched]) {
      this.matched++;
      this.game.pushLog({ text: `Match ${this.matched}/${this.sequence.length}`, kind: 'ok' });
    } else {
      this.game.mistake(`Pressed ${i + 1}, expected ${this.sequence[this.matched] + 1}`);
      this.matched = 0;
    }
  }

  onDetonate() {
    if (this.matched !== this.sequence.length) return this.game.mistake('Sequence incomplete');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    return [
      { tier: 1, html: `Use REPLAY freely — it doesn't count as a hint.` },
      { tier: 2, html: `Group the sequence into 3+3 to memorize. Hint will reveal first 3.` },
      { tier: 3, html: `Full sequence: <b>${this.sequence.map(n => n + 1).join(' → ')}</b>.`, highlight: `.simon-btn[data-idx="${this.sequence[0]}"]` },
    ];
  }
}

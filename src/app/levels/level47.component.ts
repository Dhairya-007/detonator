import { Component, inject, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level47',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge cyan">LENGTH {{ sequence.length }} — MATCHED {{ matched }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      A 10-flash sequence with 6 colors. Watch, then repeat. Mistakes restart the input.
    </p>

    <div style="display:flex;gap:8px;justify-content:center;margin:14px 0;flex-wrap:wrap">
      <button *ngFor="let s of [0,1,2,3,4,5]"
              class="simon-btn"
              [class.flash]="flashing === s"
              [style.background]="bg(s)"
              [style.borderColor]="bg(s)"
              [disabled]="playing"
              (click)="press(s)">{{ s + 1 }}</button>
    </div>

    <div class="device-row center-row">
      <button class="btn" (click)="replay()" [disabled]="playing">▶ REPLAY</button>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level47Component implements OnInit, OnDestroy, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);
  private cd = inject(ChangeDetectorRef);

  serial = '';
  sequence: number[] = [];
  matched = 0;
  playing = false;
  flashing: number | null = null;
  timers: any[] = [];

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.sequence = Array.from({ length: 14 }, () => rnd(6));
    this.game.setInstructions(`
      <p><b>Device 47 — Long Memory</b></p>
      <p>14-step sequence across 6 colored pads. ULTRA LEGEND tier — one mistake budget.</p>
      <div class="rule">Watch the flashes, then repeat exactly. Any wrong press resets your input (not the sequence).</div>
      <div class="rule note">Use REPLAY freely.</div>
    `);
    setTimeout(() => this.replay(), 500);
  }

  ngOnDestroy() { this.timers.forEach(t => clearTimeout(t)); }

  bg(i: number) { return ['#ff3344','#3a8dff','#ffd400','#00ff88','#b265ff','#ff8a2a'][i]; }

  replay() {
    if (this.playing) return;
    this.playing = true;
    this.matched = 0;
    this.timers.forEach(t => clearTimeout(t));
    this.timers = [];
    this.sequence.forEach((s, k) => {
      this.timers.push(setTimeout(() => { this.flashing = s; this.audio.click(); this.cd.markForCheck(); }, k * 550));
      this.timers.push(setTimeout(() => { this.flashing = null; this.cd.markForCheck(); }, k * 550 + 320));
    });
    this.timers.push(setTimeout(() => { this.playing = false; this.cd.markForCheck(); }, this.sequence.length * 550 + 100));
  }

  press(s: number) {
    if (this.playing) return;
    this.audio.click();
    if (s !== this.sequence[this.matched]) {
      this.game.mistake(`Wrong pad (expected ${this.sequence[this.matched] + 1})`);
      this.matched = 0;
      return;
    }
    this.matched++;
    if (this.matched === this.sequence.length) this.game.pushLog({ text: 'Full sequence matched', kind: 'ok' });
  }

  onDetonate() {
    if (this.matched !== this.sequence.length) return this.game.mistake('Sequence incomplete');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    return [
      { tier: 1, html: `Chunk into 5+5. Replay between chunks.` },
      { tier: 2, html: `First five: <b>${this.sequence.slice(0, 5).map(n => n + 1).join(' ')}</b>.` },
      { tier: 3, html: `Full sequence: <b>${this.sequence.map(n => n + 1).join(' ')}</b>.` },
    ];
  }
}

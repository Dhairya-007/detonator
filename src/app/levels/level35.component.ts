import { Component, inject, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level35',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge cyan">WINDOW: {{ targetMin.toFixed(1) }} – {{ targetMax.toFixed(1) }} s</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Press HOLD to start the timer. Release within the WINDOW.
    </p>

    <div class="device-row center-row" style="margin:14px 0">
      <div class="hold-display" [class.lit]="holding">{{ elapsed.toFixed(2) }} s</div>
    </div>

    <div class="device-row center-row">
      <button class="btn"
              (mousedown)="press()" (mouseup)="release()"
              (touchstart)="press()" (touchend)="release()">
        {{ holding ? 'RELEASE' : 'HOLD' }}
      </button>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level35Component implements OnInit, OnDestroy, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);
  private cd = inject(ChangeDetectorRef);

  serial = '';
  targetMin = 0;
  targetMax = 0;
  holding = false;
  startedAt = 0;
  elapsed = 0;
  interval: any = null;
  passed = false;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.targetMin = 3 + rnd(5);
    this.targetMax = this.targetMin + 0.4;
    this.game.setInstructions(`
      <p><b>Device 35 — Hold & Release</b></p>
      <p>The trigger arms only if held for a precise duration.</p>
      <div class="rule">Press and HOLD the button. Release between ${this.targetMin.toFixed(1)}s and ${this.targetMax.toFixed(1)}s (a tight 0.4s window).</div>
      <div class="rule warn">Releasing too early or too late = mistake.</div>
    `);
  }

  ngOnDestroy() { if (this.interval) clearInterval(this.interval); }

  press() {
    if (this.holding || this.passed) return;
    this.holding = true;
    this.startedAt = performance.now();
    this.elapsed = 0;
    this.audio.click();
    this.interval = setInterval(() => {
      this.elapsed = (performance.now() - this.startedAt) / 1000;
      this.cd.markForCheck();
    }, 50);
  }

  release() {
    if (!this.holding) return;
    this.holding = false;
    clearInterval(this.interval);
    this.elapsed = (performance.now() - this.startedAt) / 1000;
    if (this.elapsed < this.targetMin || this.elapsed > this.targetMax) {
      this.game.mistake(`Released at ${this.elapsed.toFixed(2)}s — outside [${this.targetMin}, ${this.targetMax}]`);
    } else {
      this.passed = true;
      this.game.pushLog({ text: `Hold accepted (${this.elapsed.toFixed(2)}s)`, kind: 'ok' });
    }
  }

  onDetonate() {
    if (!this.passed) return this.game.mistake('Hold not accepted yet');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const mid = ((this.targetMin + this.targetMax) / 2).toFixed(1);
    return [
      { tier: 1, html: `Watch the live counter. Release when it reads inside the WINDOW.` },
      { tier: 2, html: `Aim for the middle: about <b>${mid} s</b>. The window is 1 second wide.` },
      { tier: 3, html: `Hold roughly <b>${mid} seconds</b>, then release before detonating.` },
    ];
  }
}

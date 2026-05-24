import { Component, inject, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { pick, rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level19',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge cyan">PROGRESS {{ matched }}/{{ sequence.length }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Letters scroll one at a time. Click the matching button before the next appears.
    </p>

    <div class="cue-box" [class.miss]="missed">
      {{ current || (matched === sequence.length ? 'SEQUENCE COMPLETE' : 'PRESS START') }}
    </div>

    <div class="btn-panel cols-4" style="margin-top:12px">
      <button *ngFor="let l of buttons"
              class="pbtn"
              [attr.data-letter]="l"
              style="color: var(--cyan); border-color: var(--cyan);"
              (click)="press(l)">{{ l }}</button>
    </div>

    <div class="device-row center-row">
      <button class="btn" (click)="start()" [disabled]="running">{{ matched ? 'RESTART' : 'START' }}</button>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level19Component implements OnInit, OnDestroy, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);
  private cd = inject(ChangeDetectorRef);

  serial = '';
  buttons = ['Q','W','E','A','S','D','Z','X'];
  sequence: string[] = [];
  matched = 0;
  current = '';
  running = false;
  missed = false;
  timer: any = null;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.sequence = Array.from({ length: 6 }, () => pick(this.buttons));
    this.game.setInstructions(`
      <p><b>Device 19 — Reflex Sequence</b></p>
      <p>A 6-letter sequence is displayed one letter at a time. Press the matching button before the cue expires.</p>
      <div class="rule">Press START to begin. Each letter holds for ~1.6 seconds.</div>
      <div class="rule">Wrong press, late press, or extra press = mistake.</div>
      <div class="rule note">When all 6 letters are matched, DETONATE.</div>
    `);
  }

  ngOnDestroy() { if (this.timer) clearTimeout(this.timer); }

  start() {
    if (this.running) return;
    this.matched = 0;
    this.running = true;
    this.advance(0);
  }

  private advance(idx: number) {
    if (idx >= this.sequence.length) {
      this.current = '';
      this.running = false;
      this.cd.markForCheck();
      return;
    }
    this.current = this.sequence[idx];
    this.missed = false;
    this.cd.markForCheck();
    this.timer = setTimeout(() => {
      if (this.matched < idx + 1) {
        this.missed = true;
        this.game.mistake(`Missed letter ${this.sequence[idx]}`);
        this.running = false;
        this.cd.markForCheck();
      }
    }, 1600);
  }

  press(l: string) {
    if (!this.running) return;
    this.audio.click();
    if (l === this.sequence[this.matched]) {
      this.matched++;
      if (this.timer) clearTimeout(this.timer);
      this.game.pushLog({ text: `${l} matched (${this.matched}/${this.sequence.length})`, kind: 'ok' });
      this.advance(this.matched);
    } else {
      this.game.mistake(`Pressed ${l} but cue was ${this.sequence[this.matched]}`);
      this.running = false;
      if (this.timer) clearTimeout(this.timer);
    }
  }

  onDetonate() {
    if (this.matched < this.sequence.length) return this.game.mistake('Sequence incomplete');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    return [
      { tier: 1, html: `Hover near the button cluster — your eyes can pre-scan all 8 letters between cues.` },
      { tier: 2, html: `The buttons are arranged QWE / ASD / ZX. Find each cue's button without moving your gaze off the cue box.` },
      { tier: 3, html: `Sequence is <b>${this.sequence.join(' ')}</b>.`, highlight: `.pbtn[data-letter="${this.sequence[0]}"]` },
    ];
  }
}

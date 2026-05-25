import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level21',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge cyan">TARGET: {{ target }} (dec)</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Toggle the 8 bits so the binary value equals TARGET. Most-significant bit is on the LEFT.
    </p>

    <div class="bits-row">
      <div *ngFor="let b of bits; let i = index" class="bit-col">
        <div class="bit-weight">{{ weights[i] }}</div>
        <div class="bit-cell" [class.on]="b" [attr.data-idx]="i" (click)="toggle(i)">{{ b ? 1 : 0 }}</div>
        <div class="bit-pos">bit {{ 7 - i }}</div>
      </div>
    </div>
    <div style="text-align:center;margin-top:8px" class="badge"
         [class.green]="current === target" [class.red]="current !== target">
      CURRENT: {{ current }}
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level21Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  bits = [false, false, false, false, false, false, false, false];
  weights = [128, 64, 32, 16, 8, 4, 2, 1];
  target = 0;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.target = 100 + rnd(150);
    this.game.setInstructions(`
      <p><b>Device 21 — Binary Latch</b></p>
      <p>Set 8 bits so the binary representation equals TARGET (0–255).</p>
      <div class="rule">Each bit's weight is shown above it: 128, 64, 32, 16, 8, 4, 2, 1.</div>
      <div class="rule">Toggle bits — sum of ON-weights = current value.</div>
      <div class="rule note">CLUE — bottom badge turns green when current = target.</div>
    `);
  }

  toggle(i: number) {
    this.audio.click();
    this.bits = this.bits.map((b, j) => j === i ? !b : b);
  }
  get current(): number { return this.bits.reduce((s, b, i) => s + (b ? this.weights[i] : 0), 0); }

  onDetonate() {
    if (this.current !== this.target) return this.game.mistake(`Value ${this.current} ≠ target ${this.target}`);
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const bin = this.target.toString(2).padStart(8, '0');
    const onWeights: number[] = [];
    for (let i = 0; i < 8; i++) if (bin[i] === '1') onWeights.push(this.weights[i]);
    return [
      { tier: 1, html: `Greedy: from left to right, turn on each bit if its weight still fits in the remaining target.` },
      { tier: 2, html: `<b>${this.target}</b> in binary = <code>${bin}</code>.` },
      { tier: 3, html: `Turn ON weights: <b>${onWeights.join(' + ')} = ${this.target}</b>.` },
    ];
  }
}

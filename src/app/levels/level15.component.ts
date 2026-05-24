import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { cssColor, isOdd, lastDigit, shuffle } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level15',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial" [showParity]="true"></app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">Cut every wire. Sequence depends on serial parity.</p>

    <div class="wires">
      <div *ngFor="let c of colors; let i = index"
           class="wire"
           [class.cut]="cuts.includes(i)"
           [style.--c]="cssColor(c)"
           [attr.data-idx]="i"
           (click)="cutWire(i)">
        <div class="index">{{ i + 1 }}</div>
        <div class="strand"></div>
        <div class="tag">{{ c.toUpperCase() }}</div>
      </div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level15Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  colors: string[] = [];
  cuts: number[] = [];
  cssColor = cssColor;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.colors = shuffle(['red', 'blue', 'yellow', 'green', 'white']).slice(0, 5);
    this.game.setInstructions(`
      <p><b>Device 15 — Reverse Logic</b></p>
      <p>Cut all 5 wires. The order is dictated by the serial.</p>
      <div class="rule">Last digit <b>ODD</b> → cut in <b>reverse</b> order (5 → 1).</div>
      <div class="rule">Last digit <b>EVEN</b> → cut in <b>forward</b> order (1 → 5).</div>
      <div class="rule note">CLUE — parity is shown in the cyan badge.</div>
    `);
  }

  private expectedAt(step: number): number {
    const total = this.colors.length;
    return isOdd(lastDigit(this.serial)) ? (total - 1 - step) : step;
  }

  cutWire(i: number) {
    if (this.cuts.includes(i)) return;
    this.audio.click();
    const expected = this.expectedAt(this.cuts.length);
    if (i === expected) {
      this.cuts = [...this.cuts, i];
      this.game.pushLog({ text: `Cut wire ${i + 1} (${this.colors[i]})`, kind: 'ok' });
    } else {
      this.game.mistake(`Wire ${i + 1} out of sequence (expected ${expected + 1})`);
    }
  }

  onDetonate() {
    if (this.cuts.length !== this.colors.length) return this.game.mistake('Not all wires cut');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const d = lastDigit(this.serial);
    const reversed = isOdd(d);
    const order = reversed ? [5, 4, 3, 2, 1] : [1, 2, 3, 4, 5];
    return [
      { tier: 1, html: `Cut every wire. Only the parity of the last digit changes the direction.` },
      { tier: 2, html: `Last digit <b>${d}</b> is ${reversed ? 'ODD' : 'EVEN'} → ${reversed ? 'REVERSE' : 'FORWARD'} order.` },
      { tier: 3, html: `Cut in order: <b>${order.join(' → ')}</b>.`, highlight: `.wire[data-idx="${this.expectedAt(0)}"]` },
    ];
  }
}

import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { cssColor, isEven, lastDigit, shuffle } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

const PRIORITY: Record<string, number> = { red: 4, yellow: 3, green: 2, blue: 1 };

@Component({
  selector: 'app-level3',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial" [showParity]="true"></app-device-frame>

    <div class="btn-panel cols-4">
      <button *ngFor="let c of colors; let i = index"
              class="pbtn"
              [class.lit]="pressedIdx.includes(i)"
              [style.color]="cssColor(c)"
              [style.borderColor]="cssColor(c)"
              [attr.data-idx]="i"
              [disabled]="pressedIdx.includes(i)"
              (click)="press(i)">
        {{ labels[i] }}
      </button>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level3Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  colors: string[] = [];
  labels: string[] = [];
  solution: number[] = [];
  pressedIdx: number[] = [];
  cssColor = cssColor;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.colors = shuffle(['red', 'yellow', 'green', 'blue']);
    this.labels = shuffle(['ABORT', 'HOLD', 'DETAIN', 'PRIME']);
    let order = this.colors.map((c, i) => ({ i, score: PRIORITY[c] })).sort((a, b) => b.score - a.score);
    if (isEven(lastDigit(this.serial))) order = order.reverse();
    this.solution = order.map(o => o.i);
    this.game.startTimer(90);
    this.game.setInstructions(`
      <p><b>Device 03 — Button Panel</b></p>
      <p>Press all 4 buttons in the correct order, then DETONATE.</p>
      <div class="rule">Priority high → low: <b style="color:var(--red)">RED</b> → <b style="color:var(--yellow)">YELLOW</b> → <b style="color:var(--green)">GREEN</b> → <b style="color:var(--cyan)">BLUE</b>.</div>
      <div class="rule">Last digit <b>EVEN</b> → press in <b>REVERSE</b> order (low → high).</div>
      <div class="rule">Last digit <b>ODD</b> → press in priority order shown above.</div>
      <p style="color:var(--dim)">Button labels are decorative — only color matters. ⏱ 90s.</p>
    `);
  }

  press(i: number) {
    if (this.pressedIdx.includes(i)) return;
    this.audio.click();
    const expected = this.solution[this.pressedIdx.length];
    if (i === expected) {
      this.pressedIdx = [...this.pressedIdx, i];
      this.game.pushLog({ text: `Pressed ${this.colors[i]} (${this.pressedIdx.length}/4)`, kind: 'ok' });
    } else {
      this.game.mistake(`Pressed ${this.colors[i]} out of order (expected ${this.colors[expected]})`);
    }
  }

  onDetonate() {
    if (this.pressedIdx.length < 4) return this.game.mistake('Sequence incomplete');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const d = lastDigit(this.serial);
    const reversed = isEven(d);
    return [
      { tier: 1, html: `The label text is a decoy. Look at the <b>color</b> of each button and the parity of the serial's last digit.` },
      { tier: 2, html: `Last digit <b>${d}</b> → <b>${reversed ? 'EVEN → REVERSE order' : 'ODD → priority order'}</b>. Priority is RED > YELLOW > GREEN > BLUE.` },
      {
        tier: 3,
        html: `Press: <b>${this.solution.map(i => this.colors[i].toUpperCase()).join(' → ')}</b>.`,
        highlight: `.pbtn[data-idx="${this.solution[0]}"]`,
      },
    ];
  }
}

import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { pick } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

interface Bank { value: number; on: boolean; }

@Component({
  selector: 'app-level6',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial"></app-device-frame>

    <div class="switches">
      <div *ngFor="let b of banks; let i = index"
           class="sw"
           [class.on]="b.on"
           [attr.data-idx]="i"
           (click)="toggle(i)">
        <div class="toggle"><div class="knob"></div></div>
        <div class="label">BANK {{ i + 1 }}</div>
        <div class="val">{{ b.value }} kW</div>
      </div>
    </div>

    <div class="meter" [class.ok]="total === target" [class.over]="total > limit">
      Current Load: {{ total }} / target {{ target }} kW (limit {{ limit }})
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level6Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  banks: Bank[] = [];
  target = 0;
  limit = 30;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.banks = [1, 2, 4, 8, 16].map(v => ({ value: v, on: false }));
    this.target = pick([11, 13, 15, 19, 21, 23, 25, 27]);
    this.game.setInstructions(`
      <p><b>Device 06 — Power Grid</b></p>
      <p>Banks are 1, 2, 4, 8, 16 kW (binary weights).</p>
      <div class="rule">Reach exactly <b style="color:var(--green)">${this.target} kW</b>.</div>
      <div class="rule warn">Overload limit: <b style="color:var(--red)">${this.limit} kW</b>. Any switch that would cross it is auto-reverted (counts as a mistake).</div>
      <div class="rule note">CLUE — any value 0–31 is reachable. The bank values are powers of 2.</div>
    `);
  }

  get total(): number {
    return this.banks.reduce((a, b) => a + (b.on ? b.value : 0), 0);
  }

  toggle(i: number) {
    this.audio.click();
    this.banks[i].on = !this.banks[i].on;
    if (this.total > this.limit) {
      this.banks[i].on = false;
      this.game.mistake('OVERLOAD — grid surged, switch reverted');
    } else {
      this.game.pushLog({ text: `Toggled BANK ${i + 1} ${this.banks[i].on ? 'ON' : 'OFF'} (total ${this.total} kW)`, kind: 'info' });
    }
  }

  onDetonate() {
    if (this.total !== this.target) return this.game.mistake(`Load is ${this.total}, need ${this.target}`);
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const bits = this.target.toString(2).padStart(5, '0');
    const banksOn = bits.split('').map((b, i) => (b === '1' ? 5 - i : null)).filter(x => x !== null).reverse();
    return [
      { tier: 1, html: `Bank values are <b>powers of 2</b>: 1, 2, 4, 8, 16. Think of each switch as a bit.` },
      { tier: 2, html: `<b>${this.target}</b> in binary = <code>${bits}</code> (bit 5..bit 1). Each '1' = that bank should be ON.` },
      {
        tier: 3,
        html: `Turn ON banks: <b>${banksOn.join(', ')}</b>. Then DETONATE.`,
        highlight: '.sw',
      },
    ];
  }
}

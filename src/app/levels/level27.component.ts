import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level27',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge cyan">CHECKSUM: 0x{{ pad(target) }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Toggle bytes so their XOR equals CHECKSUM (in hex).
    </p>

    <div class="byte-grid">
      <div *ngFor="let b of bytes; let i = index"
           class="byte-cell"
           [class.on]="enabled[i]"
           (click)="toggle(i)">
        <div class="byte-hex">0x{{ pad(b) }}</div>
        <div class="byte-state">{{ enabled[i] ? 'ON' : 'OFF' }}</div>
      </div>
    </div>

    <div style="text-align:center;margin-top:8px" class="badge"
         [class.green]="xor === target" [class.red]="xor !== target">
      CURRENT XOR: 0x{{ pad(xor) }}
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level27Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  bytes: number[] = [];
  enabled: boolean[] = [];
  target = 0;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.bytes = Array.from({ length: 6 }, () => rnd(256));
    this.enabled = this.bytes.map(() => false);
    // Pick a target reachable by some subset (xor of a random subset).
    const seed = Array.from({ length: 6 }, () => Math.random() < 0.5);
    this.target = this.bytes.reduce((x, b, i) => seed[i] ? x ^ b : x, 0);
    this.game.startTimer(180);
    this.game.setInstructions(`
      <p><b>Device 27 — XOR Checksum</b></p>
      <p>XOR (exclusive or) of bits: 1 only if bits differ. Same byte XOR'd twice cancels out.</p>
      <div class="rule">Toggle bytes ON/OFF until the XOR of all ON bytes equals CHECKSUM.</div>
      <div class="rule note">CLUE — start with all OFF. Each toggle XORs that byte into the current value.</div>
    `);
  }

  pad(n: number) { return n.toString(16).toUpperCase().padStart(2, '0'); }

  toggle(i: number) {
    this.audio.click();
    this.enabled = this.enabled.map((e, j) => j === i ? !e : e);
  }
  get xor(): number {
    return this.bytes.reduce((x, b, i) => this.enabled[i] ? x ^ b : x, 0);
  }

  private solve(): boolean[] {
    // Brute-force 64 combinations (6 bytes).
    for (let m = 0; m < 64; m++) {
      let x = 0;
      for (let i = 0; i < 6; i++) if (m & (1 << i)) x ^= this.bytes[i];
      if (x === this.target) return [0,1,2,3,4,5].map(i => !!(m & (1 << i)));
    }
    return Array(6).fill(false);
  }

  onDetonate() {
    if (this.xor !== this.target) return this.game.mistake(`XOR=0x${this.pad(this.xor)}, target=0x${this.pad(this.target)}`);
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const sol = this.solve();
    const onIdx = sol.map((b, i) => b ? i + 1 : null).filter(x => x !== null);
    return [
      { tier: 1, html: `XOR is commutative — order doesn't matter, only which bytes are ON.` },
      { tier: 2, html: `Bit-wise: where the target has a 1, an odd number of ON bytes must have a 1 in that position.` },
      { tier: 3, html: `Turn ON bytes: <b>${onIdx.join(', ')}</b>.` },
    ];
  }
}

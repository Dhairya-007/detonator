import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { pick } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

type Gate = 'AND' | 'OR' | 'XOR' | 'NAND' | 'NOR';

@Component({
  selector: 'app-level14',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge magenta">GATE: {{ gate }}</div>
      <div class="badge cyan">TARGET OUTPUT: {{ target ? '1' : '0' }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">Set the 3 inputs so GATE(in1, in2, in3) = TARGET. Gate folds left-to-right.</p>

    <div style="display:flex;gap:18px;justify-content:center;margin:14px 0">
      <div *ngFor="let v of inputs; let i = index" style="text-align:center">
        <div class="input-bit" [class.on]="v" (click)="toggle(i)">
          {{ v ? '1' : '0' }}
        </div>
        <div style="color:var(--dim);font-size:11px;margin-top:4px">IN{{ i + 1 }}</div>
      </div>
    </div>

    <div style="text-align:center;margin:8px 0">
      <span class="badge" [class.green]="currentOutput === target" [class.red]="currentOutput !== target">
        CURRENT OUTPUT: {{ currentOutput ? '1' : '0' }}
      </span>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level14Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  gate: Gate = 'AND';
  target = true;
  inputs = [false, false, false];

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.gate = pick<Gate>(['AND', 'OR', 'XOR', 'NAND', 'NOR']);
    this.target = Math.random() < 0.5;
    this.game.setInstructions(`
      <p><b>Device 14 — Logic Gate</b></p>
      <p>Click each input bit to toggle 0/1. The GATE combines them left to right.</p>
      <div class="rule">AND — true only if every input is 1.</div>
      <div class="rule">OR — true if any input is 1.</div>
      <div class="rule">XOR — true if odd number of 1s.</div>
      <div class="rule">NAND — opposite of AND.</div>
      <div class="rule">NOR — opposite of OR.</div>
      <div class="rule note">CLUE — bottom badge turns green when your inputs satisfy GATE = TARGET.</div>
    `);
  }

  toggle(i: number) {
    this.audio.click();
    this.inputs = this.inputs.map((v, j) => j === i ? !v : v);
  }

  private evalGate(arr: boolean[]): boolean {
    switch (this.gate) {
      case 'AND':  return arr.every(b => b);
      case 'OR':   return arr.some(b => b);
      case 'XOR':  return arr.filter(b => b).length % 2 === 1;
      case 'NAND': return !arr.every(b => b);
      case 'NOR':  return !arr.some(b => b);
    }
  }

  get currentOutput(): boolean { return this.evalGate(this.inputs); }

  private firstSolution(): boolean[] {
    for (let m = 0; m < 8; m++) {
      const arr = [(m & 1) > 0, (m & 2) > 0, (m & 4) > 0];
      if (this.evalGate(arr) === this.target) return arr;
    }
    return [false, false, false];
  }

  onDetonate() {
    if (this.currentOutput !== this.target) return this.game.mistake('Output does not equal target');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const sol = this.firstSolution();
    return [
      { tier: 1, html: `Try input combinations until the bottom badge turns green. There are only 8 to check.` },
      { tier: 2, html: `For <b>${this.gate}</b> = <b>${this.target ? 1 : 0}</b>: count of 1s matters. AND needs all 1s, OR needs any 1, XOR needs odd count.` },
      { tier: 3, html: `Set inputs to <b>${sol.map(b => b ? 1 : 0).join(' ')}</b>, then DETONATE.` },
    ];
  }
}

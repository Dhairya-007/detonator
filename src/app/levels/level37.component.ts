import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { pick } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

type Gate = 'AND' | 'OR' | 'XOR' | 'NAND';
function evalGate(g: Gate, a: boolean, b: boolean): boolean {
  if (g === 'AND')  return a && b;
  if (g === 'OR')   return a || b;
  if (g === 'XOR')  return a !== b;
  return !(a && b); // NAND
}

@Component({
  selector: 'app-level37',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge magenta">GATE A: {{ gateA }}</div>
      <div class="badge magenta">GATE B: {{ gateB }}</div>
      <div class="badge cyan">TARGET: {{ target ? '1' : '0' }}</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Output = GATE B( GATE A(in1, in2), in3 ). Set 3 inputs so OUTPUT = TARGET.
    </p>

    <div style="display:flex;gap:14px;justify-content:center;margin:14px 0;align-items:center">
      <div *ngFor="let v of inputs; let i = index" style="text-align:center">
        <div class="input-bit" [class.on]="v" (click)="toggle(i)">{{ v ? '1' : '0' }}</div>
        <div style="color:var(--dim);font-size:11px;margin-top:4px">IN{{ i + 1 }}</div>
      </div>
    </div>

    <div style="text-align:center;margin:8px 0">
      <span class="badge dim">A out: {{ aOut ? 1 : 0 }}</span>
      <span class="badge" [class.green]="output === target" [class.red]="output !== target">FINAL: {{ output ? 1 : 0 }}</span>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level37Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  gateA: Gate = 'AND';
  gateB: Gate = 'OR';
  target = true;
  inputs = [false, false, false];

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.gateA = pick<Gate>(['AND','OR','XOR','NAND']);
    this.gateB = pick<Gate>(['AND','OR','XOR','NAND']);
    this.target = Math.random() < 0.5;
    this.game.startTimer(120);
    this.game.setInstructions(`
      <p><b>Device 37 — Two-Gate Chain</b></p>
      <p>Two gates connected: A takes IN1 and IN2; B takes A's output and IN3.</p>
      <div class="rule">OUTPUT = GATE B( GATE A(IN1, IN2), IN3 ).</div>
      <div class="rule">Toggle inputs until FINAL badge turns green.</div>
      <div class="rule note">CLUE — "A out" badge shows GATE A's intermediate value.</div>
    `);
  }

  toggle(i: number) {
    this.audio.click();
    this.inputs = this.inputs.map((v, j) => j === i ? !v : v);
  }
  get aOut() { return evalGate(this.gateA, this.inputs[0], this.inputs[1]); }
  get output() { return evalGate(this.gateB, this.aOut, this.inputs[2]); }

  private solve(): boolean[] {
    for (let m = 0; m < 8; m++) {
      const arr = [(m & 1) > 0, (m & 2) > 0, (m & 4) > 0];
      const a = evalGate(this.gateA, arr[0], arr[1]);
      if (evalGate(this.gateB, a, arr[2]) === this.target) return arr;
    }
    return [false, false, false];
  }

  onDetonate() {
    if (this.output !== this.target) return this.game.mistake('FINAL does not equal TARGET');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const sol = this.solve();
    return [
      { tier: 1, html: `Work backwards: what value of (A_out, IN3) does GATE B need to produce TARGET? Then satisfy A.` },
      { tier: 2, html: `Only 8 input combinations. Try them and watch the badges.` },
      { tier: 3, html: `Set inputs to <b>${sol.map(b => b ? 1 : 0).join(' ')}</b>.` },
    ];
  }
}

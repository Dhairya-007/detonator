import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level49',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge magenta">CIPHER: {{ cipher }}</div>
      <div class="badge cyan">A: {{ A }}</div>
      <div class="badge dim">STAGE {{ stage }}/3</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Cascade — each stage's answer becomes the next stage's input.
    </p>

    <div class="module-card">
      <h4>STAGE 1 — Decode CIPHER with shift A. Type plaintext (number).</h4>
      <div class="device-row center-row" style="gap:10px">
        <input class="num-input" type="text" maxlength="3" [value]="s1Entry" (input)="onS1($event)" placeholder="number" [disabled]="stage !== 1" />
        <button class="btn" (click)="submitS1()" [disabled]="stage !== 1">SUBMIT</button>
        <span class="badge" [class.green]="s1Done">{{ s1Done ? '✓' : '?' }}</span>
      </div>
    </div>

    <div class="module-card" [style.opacity]="stage >= 2 ? 1 : 0.4" style="margin-top:10px">
      <h4>STAGE 2 — Multiply Stage 1 answer by B = {{ B }}. Type result.</h4>
      <div class="device-row center-row" style="gap:10px">
        <input class="num-input" type="text" maxlength="5" [value]="s2Entry" (input)="onS2($event)" placeholder="product" [disabled]="stage !== 2" />
        <button class="btn" (click)="submitS2()" [disabled]="stage !== 2">SUBMIT</button>
        <span class="badge" [class.green]="s2Done">{{ s2Done ? '✓' : '?' }}</span>
      </div>
    </div>

    <div class="module-card" [style.opacity]="stage >= 3 ? 1 : 0.4" style="margin-top:10px">
      <h4>STAGE 3 — Sum the digits of Stage 2's answer. Pick the digit.</h4>
      <div class="btn-panel cols-4">
        <button *ngFor="let n of [0,1,2,3,4,5,6,7,8,9]"
                class="pbtn"
                style="color:var(--green);border-color:var(--green)"
                [disabled]="stage !== 3"
                [class.lit]="s3Pick === n"
                (click)="pickS3(n)">{{ n }}</button>
      </div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level49Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  stage = 1;
  cipher = '';
  plain = 0;
  A = 0;
  B = 0;
  s1Entry = ''; s1Done = false;
  s2Entry = ''; s2Done = false;
  s3Pick: number | null = null; s3Done = false;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.plain = 10 + rnd(90);
    this.A = 1 + rnd(5);
    this.cipher = String(this.plain).split('').map(d => String((parseInt(d, 10) + this.A) % 10)).join('');
    this.B = 2 + rnd(5);
    this.game.startTimer(300);
    this.game.setInstructions(`
      <p><b>Device 49 — Cascade</b></p>
      <p>Three stages — each answer feeds the next.</p>
      <div class="rule">S1 — CIPHER is a number with each DIGIT shifted by +A mod 10. Recover plaintext.</div>
      <div class="rule">S2 — Multiply plaintext by B. Submit product.</div>
      <div class="rule">S3 — Sum the digits of the product. Pick a digit. If &gt; 9, repeat until a single digit.</div>
    `);
  }

  onS1(e: Event) {
    this.s1Entry = (e.target as HTMLInputElement).value.replace(/[^0-9]/g, '');
    (e.target as HTMLInputElement).value = this.s1Entry;
  }
  submitS1() {
    if (this.stage !== 1) return;
    this.audio.click();
    if (+this.s1Entry !== this.plain) return this.game.mistake(`S1: ${this.s1Entry} ≠ ${this.plain}`);
    this.s1Done = true; this.stage = 2; this.game.pushLog({ text: 'S1 OK', kind: 'ok' });
  }
  onS2(e: Event) {
    this.s2Entry = (e.target as HTMLInputElement).value.replace(/[^0-9]/g, '');
    (e.target as HTMLInputElement).value = this.s2Entry;
  }
  submitS2() {
    if (this.stage !== 2) return;
    this.audio.click();
    if (+this.s2Entry !== this.plain * this.B) return this.game.mistake(`S2: ${this.s2Entry} ≠ ${this.plain * this.B}`);
    this.s2Done = true; this.stage = 3; this.game.pushLog({ text: 'S2 OK', kind: 'ok' });
  }
  private digitalRoot(n: number): number { while (n > 9) n = String(n).split('').reduce((s, d) => s + +d, 0); return n; }
  pickS3(n: number) {
    if (this.stage !== 3) return;
    this.audio.click();
    const want = this.digitalRoot(this.plain * this.B);
    if (n !== want) return this.game.mistake(`S3: ${n} ≠ ${want}`);
    this.s3Pick = n; this.s3Done = true; this.stage = 4; this.game.pushLog({ text: 'S3 OK', kind: 'ok' });
  }

  onDetonate() {
    if (!(this.s1Done && this.s2Done && this.s3Done)) return this.game.mistake('Stages incomplete');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    return [
      { tier: 1, html: `Each stage is an undo. S1: shift digits back by A.` },
      { tier: 2, html: `S1 plaintext = ${this.plain}. S2 product = ${this.plain * this.B}.` },
      { tier: 3, html: `S3 digital root = <b>${this.digitalRoot(this.plain * this.B)}</b>.` },
    ];
  }
}

import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { cssColor, shuffle, vowelsIn } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level2',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial" [showVowels]="true">
      <div class="badge" [style.color]="lit ? 'var(--yellow)' : 'var(--dim)'">
        {{ lit ? '● INDICATOR: LIT' : '○ INDICATOR: DARK' }}
      </div>
      <div class="badge dim">WIRES: {{ colors.length }} ({{ colors.length % 2 === 1 ? 'ODD' : 'EVEN' }})</div>
    </app-device-frame>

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
export class Level2Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  colors: string[] = [];
  lit = false;
  solution: number[] = [];
  cuts: number[] = [];
  cssColor = cssColor;

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    this.colors = shuffle(['red', 'blue', 'yellow', 'green', 'white', 'black']).slice(0, 5);
    this.lit = Math.random() < 0.5;
    this.solution = this.solve();
    this.game.setInstructions(`
      <p><b>Device 02 — Wire Logic</b></p>
      <p>5 wires. Cut exactly <b>two</b> in the correct order.</p>
      <div class="rule">FIRST CUT — apply the first matching rule:</div>
      <div class="rule">• Indicator <b>LIT</b> AND a <b>WHITE</b> wire exists → cut WHITE first.</div>
      <div class="rule">• Else, serial has <b>2+ vowels</b> AND a YELLOW wire exists → cut YELLOW first.</div>
      <div class="rule">• Else → cut the <b>LAST</b> wire (by position).</div>
      <div class="rule">SECOND CUT — by wire count parity:</div>
      <div class="rule">• Odd total → first <b style="color:var(--cyan)">BLUE</b>; else first <b style="color:var(--red)">RED</b>; else any remaining.</div>
      <div class="rule">• Even total → first <b style="color:var(--green)">GREEN</b>; else first BLACK; else any remaining.</div>
      <div class="rule">Then press DETONATE.</div>
    `);
  }

  private solve(): number[] {
    const seq: number[] = [];
    const vCount = vowelsIn(this.serial);
    if (this.lit && this.colors.includes('white')) seq.push(this.colors.indexOf('white'));
    else if (vCount >= 2 && this.colors.includes('yellow')) seq.push(this.colors.indexOf('yellow'));
    else seq.push(this.colors.length - 1);

    const oddCount = this.colors.length % 2 === 1;
    const prefs = oddCount ? ['blue', 'red'] : ['green', 'black'];
    let second = -1;
    for (const p of prefs) {
      const i = this.colors.indexOf(p);
      if (i >= 0 && i !== seq[0]) { second = i; break; }
    }
    if (second === -1) {
      for (let i = 0; i < this.colors.length; i++) if (i !== seq[0]) { second = i; break; }
    }
    seq.push(second);
    return seq;
  }

  cutWire(i: number) {
    if (this.cuts.includes(i)) return;
    this.audio.click();
    this.cuts = [...this.cuts, i];
    const expected = this.solution[this.cuts.length - 1];
    if (i === expected) {
      this.game.pushLog({ text: `Cut #${i + 1} ${this.colors[i]} (correct ${this.cuts.length})`, kind: 'ok' });
    } else {
      this.game.mistake(`Cut #${i + 1} ${this.colors[i]} out of sequence (expected #${expected + 1})`);
    }
  }

  onDetonate() {
    if (this.cuts.length < this.solution.length) return this.game.mistake('Detonated too early');
    if (this.cuts.some((c, i) => c !== this.solution[i])) return this.game.mistake('Sequence incorrect');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const vc = vowelsIn(this.serial);
    const hasWhite = this.colors.includes('white');
    const hasYellow = this.colors.includes('yellow');
    let firstReason = '';
    if (this.lit && hasWhite) firstReason = 'Indicator LIT and WHITE present → first cut WHITE.';
    else if (vc >= 2 && hasYellow) firstReason = `${vc} vowels and YELLOW present → first cut YELLOW.`;
    else firstReason = `No earlier rule matches → cut the LAST wire (#${this.colors.length}).`;

    const oddCount = this.colors.length % 2 === 1;
    const prefs = oddCount ? ['BLUE', 'RED'] : ['GREEN', 'BLACK'];
    const secondName = this.colors[this.solution[1]].toUpperCase();

    return [
      {
        tier: 1,
        html: `Two clues matter: the <b>indicator</b> (LIT/DARK) and the <b>vowel count</b>. Check the first-cut rules <em>in order</em> — stop at the first match.`,
        highlight: '.badge',
      },
      {
        tier: 2,
        html: `Indicator: <b>${this.lit ? 'LIT' : 'DARK'}</b>. Vowels: <b>${vc}</b>. Wire count: <b>${this.colors.length}</b> (${oddCount ? 'ODD' : 'EVEN'}). Second-cut prefers <b>${prefs[0]}</b>, then <b>${prefs[1]}</b>.`,
      },
      {
        tier: 3,
        html: `${firstReason} Then cut <b>${secondName}</b>. Order: <b>#${this.solution[0] + 1} → #${this.solution[1] + 1}</b>, then DETONATE.`,
        highlight: `.wire[data-idx="${this.solution[0]}"]`,
      },
    ];
  }
}

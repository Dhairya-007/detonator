import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { rnd } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

@Component({
  selector: 'app-level24',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial">
      <div class="badge cyan">FROM ({{ start[0]+1 }},{{ start[1]+1 }}) → TO ({{ end[0]+1 }},{{ end[1]+1 }})</div>
    </app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Move the knight from FROM to TO using legal L-shaped moves. Visited squares stay lit.
    </p>

    <div class="chess">
      <div *ngFor="let row of [0,1,2,3,4]" class="ch-row">
        <div *ngFor="let col of [0,1,2,3,4]"
             class="ch-cell"
             [class.dark]="(row + col) % 2 === 1"
             [class.path]="onPath(row, col)"
             [class.start]="row === start[0] && col === start[1]"
             [class.end]="row === end[0] && col === end[1]"
             [class.knight]="knight[0] === row && knight[1] === col"
             [attr.data-rc]="row + '-' + col"
             (click)="move(row, col)">
          <span *ngIf="knight[0] === row && knight[1] === col" class="ch-pawn">♞</span>
        </div>
      </div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level24Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  start: [number, number] = [0, 0];
  end: [number, number] = [4, 4];
  knight: [number, number] = [0, 0];
  path: [number, number][] = [];
  shortest: [number, number][] = [];

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    // Pick start/end with a reachable knight path of length 2-4.
    do {
      this.start = [rnd(5), rnd(5)];
      this.end = [rnd(5), rnd(5)];
      this.shortest = this.bfs(this.start, this.end);
    } while (this.shortest.length < 5 || this.shortest.length > 7);
    this.knight = [...this.start];
    this.path = [[...this.start]];
    this.game.setInstructions(`
      <p><b>Device 24 — Knight's Path</b></p>
      <p>Standard chess knight: L-shape — 2 in one direction + 1 perpendicular.</p>
      <div class="rule">Click a legal destination square to move.</div>
      <div class="rule">Reach the cyan TO square, then DETONATE.</div>
      <div class="rule note">A knight from (r,c) can reach 8 squares: (±1,±2) and (±2,±1) combinations.</div>
    `);
  }

  private moves(from: [number, number]): [number, number][] {
    const [r, c] = from;
    const offs = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
    return offs.map(([dr, dc]) => [r + dr, c + dc] as [number, number])
      .filter(([rr, cc]) => rr >= 0 && rr < 5 && cc >= 0 && cc < 5);
  }

  private bfs(from: [number, number], to: [number, number]): [number, number][] {
    const key = (p: [number, number]) => `${p[0]},${p[1]}`;
    const prev = new Map<string, [number, number]>();
    const seen = new Set<string>([key(from)]);
    const q: [number, number][] = [from];
    while (q.length) {
      const cur = q.shift()!;
      if (key(cur) === key(to)) {
        const path: [number, number][] = [cur];
        let p = key(cur);
        while (prev.has(p)) {
          const par = prev.get(p)!;
          path.unshift(par);
          p = key(par);
        }
        return path;
      }
      for (const m of this.moves(cur)) {
        if (seen.has(key(m))) continue;
        seen.add(key(m));
        prev.set(key(m), cur);
        q.push(m);
      }
    }
    return [];
  }

  onPath(r: number, c: number) {
    return this.path.some(([rr, cc]) => rr === r && cc === c);
  }

  move(r: number, c: number) {
    if (this.knight[0] === r && this.knight[1] === c) return;
    const legal = this.moves(this.knight).some(([rr, cc]) => rr === r && cc === c);
    if (!legal) return this.game.mistake(`(${r + 1},${c + 1}) is not a legal knight move from (${this.knight[0] + 1},${this.knight[1] + 1})`);
    this.audio.click();
    this.knight = [r, c];
    this.path = [...this.path, [r, c]];
    this.game.pushLog({ text: `Knight → (${r + 1},${c + 1})`, kind: 'ok' });
  }

  onDetonate() {
    if (this.knight[0] !== this.end[0] || this.knight[1] !== this.end[1]) return this.game.mistake('Knight not on target square');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const next = this.shortest[1];
    return [
      { tier: 1, html: `Plan 2–3 moves ahead. The knight always changes color.` },
      { tier: 2, html: `Shortest path length is <b>${this.shortest.length - 1}</b> moves. First move: <b>(${next[0] + 1},${next[1] + 1})</b>.` },
      { tier: 3, html: `Full path: ${this.shortest.map(([r, c]) => `(${r + 1},${c + 1})`).join(' → ')}.`, highlight: `.ch-cell[data-rc="${next[0]}-${next[1]}"]` },
    ];
  }
}

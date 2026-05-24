import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game.service';
import { AudioService } from '../services/audio.service';
import { Hint, LevelComponent } from '../services/level.types';
import { shuffle } from '../services/utils';
import { DeviceFrameComponent } from '../shared/device-frame.component';
import { DetonateButtonComponent } from '../shared/detonate-button.component';

interface Star { id: number; x: number; y: number; }

@Component({
  selector: 'app-level30',
  standalone: true,
  imports: [CommonModule, DeviceFrameComponent, DetonateButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-device-frame [serial]="serial"></app-device-frame>

    <p style="text-align:center;color:var(--dim);font-size:11px">
      Connect the stars in numerical order 1 → 8 by clicking each star.
    </p>

    <div class="sky">
      <svg [attr.viewBox]="'0 0 100 60'" preserveAspectRatio="none">
        <line *ngFor="let l of lines"
              [attr.x1]="l.x1" [attr.y1]="l.y1" [attr.x2]="l.x2" [attr.y2]="l.y2"
              stroke="#00f0ff" stroke-width=".25" />
      </svg>
      <div *ngFor="let s of stars"
           class="star"
           [class.lit]="picks.includes(s.id)"
           [style.left.%]="s.x"
           [style.top.%]="s.y"
           [attr.data-id]="s.id"
           (click)="pick(s.id)">
        <span>{{ s.id }}</span>
      </div>
    </div>

    <app-detonate-button (press)="onDetonate()"></app-detonate-button>
  `,
})
export class Level30Component implements OnInit, LevelComponent {
  private game = inject(GameService);
  private audio = inject(AudioService);

  serial = '';
  stars: Star[] = [];
  picks: number[] = [];
  lines: { x1: number; y1: number; x2: number; y2: number }[] = [];

  ngOnInit() {
    this.game.registerLevel(this);
    this.serial = this.game.serial();
    const ids = shuffle([1,2,3,4,5,6,7,8]);
    this.stars = ids.map((id, i) => ({
      id,
      x: 10 + (i % 4) * 25 + (Math.random() * 8 - 4),
      y: 10 + Math.floor(i / 4) * 28 + (Math.random() * 8 - 4),
    }));
    this.game.setInstructions(`
      <p><b>Device 30 — Star Map</b></p>
      <p>8 stars are scattered. Click them in numerical order, 1 through 8.</p>
      <div class="rule">Each correct click draws a line from the previous star.</div>
      <div class="rule note">Wrong star = mistake. Pick the lowest unlit number.</div>
    `);
  }

  pick(id: number) {
    if (this.picks.includes(id)) return;
    this.audio.click();
    const want = this.picks.length + 1;
    if (id !== want) return this.game.mistake(`Picked star ${id}, expected ${want}`);
    const prev = this.picks.length > 0 ? this.stars.find(s => s.id === this.picks[this.picks.length - 1])! : null;
    const cur = this.stars.find(s => s.id === id)!;
    if (prev) this.lines = [...this.lines, { x1: prev.x, y1: prev.y, x2: cur.x, y2: cur.y }];
    this.picks = [...this.picks, id];
  }

  onDetonate() {
    if (this.picks.length < 8) return this.game.mistake('Constellation incomplete');
    this.game.detonateSuccess();
  }

  getHints(): Hint[] {
    const next = this.picks.length + 1;
    return [
      { tier: 1, html: `Just pick numbers in order — 1, 2, 3 … positions are decorative.` },
      { tier: 2, html: `You're at step <b>${next}</b>. Find star labeled <b>${next}</b>.` },
      { tier: 3, html: `Click star <b>${next <= 8 ? next : 'DONE'}</b>.`, highlight: `.star[data-id="${next}"]` },
    ];
  }
}

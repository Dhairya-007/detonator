import { Component, inject, signal, ViewChild, ViewContainerRef, Type } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from './services/game.service';
import { LEVELS } from './levels/registry';
import { TIERS, TierInfo } from './services/level.types';

interface TierCard {
  tier: TierInfo;
  index: number;       // 0..9
  levels: number[];    // 5 levels in this tier
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  styleUrls: ['./app.component.scss'],
  templateUrl: './app.component.html',
})
export class AppComponent {
  game = inject(GameService);
  @ViewChild('levelHost', { read: ViewContainerRef, static: true }) levelHost!: ViewContainerRef;

  /** Tier cards rendered in the level-select view. */
  readonly tiers: TierCard[] = TIERS.map((t, i) => ({
    tier: t,
    index: i,
    levels: [1, 2, 3, 4, 5].map(n => i * 5 + n),
  }));

  /** Currently-expanded tier card (index 0..9) or null when none open. */
  readonly expandedTier = signal<number | null>(null);
  /** Whether the level-select overlay is showing. */
  readonly levelSelectOpen = signal(false);

  ngOnInit() {
    this.game.modal.set({
      kind: 'intro',
      title: 'DETONATE THE BOMB',
      body: `
        <p>You are trapped with a device that <b class="magenta">must be triggered</b>.</p>
        <p><b>${this.game.TOTAL_LEVELS} devices</b> across <b>10 difficulty tiers</b> — from TOO EASY to IMPOSSIBLE. Each device is its own puzzle. Read the manual, deduce the sequence, then DETONATE.</p>
        <p class="dim">
          3 mistakes per level = inert device.<br>
          Hints reduce your score.<br>
          Serial numbers always end with a digit — that's your parity reference.
        </p>
      `,
      actions: [
        { label: 'BEGIN (LVL 1)', primary: true, onClick: () => { this.game.dismissModal(); this.loadLevel(); } },
        { label: 'PICK LEVEL', onClick: () => { this.game.dismissModal(); this.openLevelSelect(); } },
      ],
    });
    this.game.onReload(() => this.loadLevel());
  }

  loadLevel() {
    const idx = this.game.level() - 1;
    const cmp = LEVELS[idx] as Type<any> | undefined;
    if (!cmp) return;
    this.levelHost.clear();
    this.game.beginLevel();
    this.levelHost.createComponent(cmp);
  }

  openLevelSelect() {
    this.expandedTier.set(this.tiers.findIndex(t => t.levels.includes(this.game.level())));
    this.levelSelectOpen.set(true);
  }
  closeLevelSelect() { this.levelSelectOpen.set(false); }
  toggleTier(i: number) { this.expandedTier.update(cur => cur === i ? null : i); }

  pickLevel(n: number) {
    this.closeLevelSelect();
    this.game.jumpToLevel(n);
  }
}

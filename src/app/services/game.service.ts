import { Injectable, signal, computed } from '@angular/core';
import { AudioService } from './audio.service';
import { Hint, LevelComponent, LogEntry, ModalState, TOTAL_LEVELS, TierInfo, tierOf } from './level.types';
import { genSerial } from './utils';

@Injectable({ providedIn: 'root' })
export class GameService {
  readonly TOTAL_LEVELS = TOTAL_LEVELS;
  /** Current level index 1..TOTAL_LEVELS. */
  readonly level = signal(1);
  readonly tier = computed(() => tierOf(this.level()));
  readonly score = signal(0);
  readonly mistakes = signal(0);
  readonly hintsUsed = signal(0);
  readonly instability = signal(0);
  readonly serial = signal(genSerial());
  readonly log = signal<LogEntry[]>([]);
  readonly modal = signal<ModalState | null>(null);
  readonly timeLeft = signal<number | null>(null);
  readonly instructions = signal<string>('');

  setInstructions(html: string) { this.instructions.set(html); }

  readonly timerLabel = computed(() => {
    const t = this.timeLeft();
    if (t == null) return '';
    const sec = Math.max(0, Math.ceil(t));
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  });

  /** The level component currently mounted registers itself here. */
  private currentLevel: LevelComponent | null = null;
  private startTime = 0;
  private timerHandle: any = null;

  constructor(private audio: AudioService) {}

  registerLevel(c: LevelComponent) {
    this.currentLevel = c;
  }

  /** Read the current tier's difficulty configuration. */
  tierConfig(): TierInfo { return this.tier(); }
  /** Complexity factor 1..10. Levels scale wire/choice counts and tolerances from this. */
  complexity(): number { return this.tier().complexity; }
  /** Number of phases this level should run, if it supports phases. */
  phases(): number { return this.tier().phases; }

  beginLevel() {
    this.mistakes.set(0);
    this.hintsUsed.set(0);
    this.instability.set(0);
    this.serial.set(genSerial());
    this.log.set([]);
    this.startTime = Date.now();
    const t = this.tier();
    this.pushLog({ text: `──── DEVICE ${this.level()} ARMED [${t.name}] ────`, kind: 'info' });
    // Default timer driven by tier. Levels may call startTimer() to override.
    this.stopTimer();
    if (t.timerSec > 0) this.startTimer(t.timerSec);
  }

  pushLog(entry: LogEntry) {
    this.log.update(arr => [entry, ...arr].slice(0, 60));
  }

  mistake(why: string) {
    this.mistakes.update(m => m + 1);
    this.instability.update(v => Math.min(100, v + 22));
    this.pushLog({ text: '✗ ' + why, kind: 'bad' });
    this.audio.bad();
    this.flash('#ff3344');
    if (this.mistakes() >= this.tier().maxMistakes) {
      setTimeout(() => this.fail('TOO MANY ERRORS'), 400);
    }
  }

  private flash(color: string) {
    document.body.style.transition = 'none';
    document.body.style.boxShadow = `inset 0 0 80px ${color}`;
    setTimeout(() => {
      document.body.style.transition = 'box-shadow .4s';
      document.body.style.boxShadow = 'none';
    }, 50);
  }

  fail(reason: string) {
    this.stopTimer();
    this.modal.set({
      kind: 'lose',
      title: 'DEVICE DEACTIVATED',
      body: `<p>${reason}</p><p class="dim">The trigger sequence failed. The device went inert.</p>`,
      actions: [
        { label: 'RETRY LEVEL', primary: true, onClick: () => this.restartLevel() },
        { label: 'FULL RESET', onClick: () => this.fullReset() },
      ],
    });
  }

  detonateSuccess() {
    this.stopTimer();
    const elapsed = ((Date.now() - this.startTime) / 1000) | 0;
    const base = 1000;
    const timeBonus = Math.max(0, 300 - elapsed * 2);
    const mistakePen = this.mistakes() * 150;
    const hintPen = this.hintsUsed() * 100;
    const gain = Math.max(50, base + timeBonus - mistakePen - hintPen + this.level() * 100);
    this.score.update(s => s + gain);
    this.audio.boom();
    if (this.level() >= TOTAL_LEVELS) {
      this.modal.set({
        kind: 'win',
        title: 'ALL DEVICES TRIGGERED',
        body: `<p>Final score: <b class="green">${this.score()}</b></p><p class="dim">You mastered all ${TOTAL_LEVELS} devices. The machine is silent.</p>`,
        actions: [{ label: 'PLAY AGAIN', primary: true, onClick: () => this.fullReset() }],
      });
      return;
    }
    this.modal.set({
      kind: 'win',
      title: '✷ DETONATED ✷',
      body: `<p>Level ${this.level()} cleared in ${elapsed}s</p>
             <p>+${gain} pts &mdash; Total: <b class="green">${this.score()}</b></p>`,
      actions: [{ label: 'NEXT DEVICE →', primary: true, onClick: () => this.nextLevel() }],
    });
  }

  nextLevel() {
    this.dismissModal();
    this.level.update(l => l + 1);
    this.reloadCurrent();
  }
  restartLevel() {
    this.dismissModal();
    this.reloadCurrent();
  }
  fullReset() {
    this.dismissModal();
    this.level.set(1);
    this.score.set(0);
    this.reloadCurrent();
  }
  /** Jump to a specific level (1..TOTAL_LEVELS) — keeps cumulative score. */
  jumpToLevel(n: number) {
    if (n < 1 || n > TOTAL_LEVELS) return;
    this.dismissModal();
    this.level.set(n);
    this.reloadCurrent();
  }
  dismissModal() { this.modal.set(null); }

  /** Re-trigger Angular's *ngIf via level reset → keeps it simple. */
  private reloadHandlers: Array<() => void> = [];
  onReload(handler: () => void) { this.reloadHandlers.push(handler); }
  private reloadCurrent() { this.reloadHandlers.forEach(h => h()); }

  requestHint() {
    if (this.hintsUsed() >= 3) return;
    const hints = this.currentLevel?.getHints?.() ?? [];
    const tier = (this.hintsUsed() + 1) as 1 | 2 | 3;
    const h: Hint | undefined = hints.find(x => x.tier === tier);
    if (!h) return;
    this.hintsUsed.update(n => n + 1);
    this.audio.hint();
    this.pushLog({ text: `HINT ${tier}: ${h.html}`, kind: 'hint' });
    if (h.highlight) this.pulseSelector(h.highlight);
  }

  private pulseSelector(sel: string) {
    const nodes = document.querySelectorAll(sel);
    nodes.forEach(n => {
      (n as HTMLElement).animate(
        [
          { boxShadow: '0 0 0 0 rgba(0,240,255,0)' },
          { boxShadow: '0 0 20px 6px rgba(0,240,255,.8)' },
          { boxShadow: '0 0 0 0 rgba(0,240,255,0)' },
        ],
        { duration: 1200, iterations: 2 }
      );
    });
  }

  startTimer(seconds: number) {
    this.stopTimer();
    this.timeLeft.set(seconds);
    this.timerHandle = setInterval(() => {
      const t = (this.timeLeft() ?? 0) - 1;
      this.timeLeft.set(t);
      if (t <= 0) { this.stopTimer(); this.fail('TIMER EXPIRED'); }
    }, 1000);
  }
  stopTimer() {
    if (this.timerHandle) { clearInterval(this.timerHandle); this.timerHandle = null; }
    this.timeLeft.set(null);
  }
}

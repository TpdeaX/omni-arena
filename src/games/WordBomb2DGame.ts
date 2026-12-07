import '../styles/neurolab.css';
import { synthAudio } from '../audio/SynthAudio';
import { GameContext, MiniGame, RunMetrics } from '../types';
import {
  generateWordBombPrompt,
  validateWordBombSubmission,
  WordBombLang,
  WordBombPrompt,
} from './wordbomb/wordBombEngine';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export class WordBomb2DGame implements MiniGame {
  public readonly id = 'wordbomb2d' as const;

  private ctx!: GameContext;
  private wrapper!: HTMLDivElement;
  private boardEl!: HTMLDivElement;

  private lang: WordBombLang = 'es';
  private prompt!: WordBombPrompt;
  private usedWords = new Set<string>();
  private usedLetters = new Set<string>();
  private recentWords: { word: string; frag: string; lang: string }[] = [];

  private roundNum = 1;
  private roundStartMs = 0;
  private fuseMaxSec = 10;
  private fuseLeftSec = 10;

  private feedbackText = 'Escribe cualquier palabra válida que contenga las letras';
  private feedbackTone: 'neutral' | 'good' | 'bad' = 'neutral';
  private draftValue = '';

  private hits = 0;
  private misses = 0;
  private reactionSamples: number[] = [];
  private combo = 0;
  private maxCombo = 0;
  private score = 0;

  private elapsed = 0;
  private readonly standaloneDuration = 75;
  private readonly isGauntletSlice: boolean;
  private paused = false;
  private destroyed = false;

  private fuseBarEl: HTMLDivElement | null = null;
  private fuseTimeEl: HTMLSpanElement | null = null;
  private inputEl: HTMLInputElement | null = null;
  private matchBadgeEl: HTMLSpanElement | null = null;

  constructor(isGauntletSlice = false) {
    this.isGauntletSlice = isGauntletSlice;
  }

  public mount(ctx: GameContext): void {
    this.ctx = ctx;
    this.wrapper = document.createElement('div');
    this.wrapper.className = 'oa-stage oa-stage-puzzle';
    this.boardEl = document.createElement('div');
    this.boardEl.className = 'oa-puzzle-board oa-neuro-board oa-wordbomb-board';
    this.wrapper.appendChild(this.boardEl);
    this.ctx.container.appendChild(this.wrapper);

    this.ctx.setHud({
      dimension: '2D',
      phaseLabel: 'BOMBA LÉXICA',
      accent: '#F59E0B',
      timeLeftSec: this.isGauntletSlice || this.ctx.infiniteMode ? null : this.standaloneDuration,
      subStat: 'ESPAÑOL · 1-3 LETRAS · LIBRE',
    });

    this.nextPrompt();
  }

  private computeFuseSeconds(): number {
    const intensity = this.ctx.getIntensity();
    const progBump =
      this.ctx.infiniteMode || this.ctx.difficulty === 'progressive'
        ? Math.min(3.0, this.roundNum * 0.18)
        : Math.min(1.5, this.roundNum * 0.08);
    const base = 11.5 - (intensity - 0.78) * 5.2 - progBump;
    return Math.max(5.0, Math.min(13.0, Number(base.toFixed(1))));
  }

  private nextPrompt(): void {
    const intensity = this.ctx.getIntensity();
    this.prompt = generateWordBombPrompt(this.lang, intensity, this.roundNum, this.usedWords);
    this.fuseMaxSec = this.computeFuseSeconds();
    this.fuseLeftSec = this.fuseMaxSec;
    this.roundStartMs = performance.now();
    this.draftValue = '';
    this.render();
    this.focusInput();
  }

  private focusInput(): void {
    if (!this.ctx.isTouch && this.inputEl && !this.paused && !this.destroyed) {
      queueMicrotask(() => this.inputEl?.focus());
    }
  }

  private handleLanguageChange(nextLang: WordBombLang): void {
    if (this.lang === nextLang || this.paused || this.destroyed) return;
    this.lang = nextLang;
    this.feedbackTone = 'neutral';
    this.feedbackText =
      nextLang === 'es'
        ? 'Diccionario en Español activo'
        : nextLang === 'en'
        ? 'Diccionario en Inglés activo'
        : 'Modo Bilingüe (Español + Inglés) activo';
    this.nextPrompt();
  }

  private handleSubmit(): void {
    if (this.paused || this.destroyed) return;
    const raw = this.inputEl ? this.inputEl.value : this.draftValue;
    const res = validateWordBombSubmission(raw, this.prompt.fragment, this.lang, this.usedWords);

    if (!res.valid) {
      synthAudio.damage();
      this.feedbackTone = 'bad';
      if (res.reason === 'empty') {
        this.feedbackText = 'Escribe una palabra antes de enviar';
      } else if (res.reason === 'too_short') {
        this.feedbackText = 'Mínimo 3 letras para ser válida';
      } else if (res.reason === 'missing_fragment') {
        this.feedbackText = `Debe contener "${this.prompt.fragment}"`;
      } else if (res.reason === 'already_used') {
        this.feedbackText = `Ya usaste "${res.normalized.toUpperCase()}" en esta partida`;
      } else {
        const langLabel = this.lang === 'es' ? 'ES' : this.lang === 'en' ? 'EN' : 'ES/EN';
        this.feedbackText = `"${res.normalized.toUpperCase()}" no está en el diccionario (${langLabel})`;
      }
      this.renderFeedbackOnly();
      this.focusInput();
      return;
    }

    const rx = Math.max(250, Math.round(performance.now() - this.roundStartMs));
    this.reactionSamples.push(rx);
    this.usedWords.add(res.normalized);

    let newLettersCount = 0;
    for (const ch of res.normalized.toUpperCase()) {
      if (!this.usedLetters.has(ch)) {
        this.usedLetters.add(ch);
        newLettersCount += 1;
      }
    }

    let alphabetSweepBonus = 0;
    if (this.usedLetters.size >= 26) {
      alphabetSweepBonus = 250;
      this.usedLetters.clear();
      this.ctx.heal(1);
      this.ctx.toast('Abecedario completado: +1 Escudo y +250 pts', 'good');
    }

    this.hits += 1;
    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);

    const lengthBonus = Math.max(0, (res.normalized.length - 4) * 20);
    const speedBonus = Math.max(0, Math.round(this.fuseLeftSec * 14));
    const fragBonus = this.prompt.length === 3 ? 60 : this.prompt.length === 2 ? 30 : 10;
    const pts = 120 + lengthBonus + speedBonus + fragBonus + newLettersCount * 8 + alphabetSweepBonus;

    this.score += pts;
    this.ctx.addScore(pts, 1);
    synthAudio.hitmarker(this.combo);

    this.recentWords.unshift({
      word: res.normalized.toUpperCase(),
      frag: this.prompt.fragment,
      lang: (res.matchedLang ?? 'es').toUpperCase(),
    });
    if (this.recentWords.length > 5) this.recentWords.pop();

    this.feedbackTone = 'good';
    this.feedbackText = `Aceptada: ${res.normalized.toUpperCase()} (+${pts} pts · ${rx} ms)`;

    this.roundNum += 1;
    this.updateSubStat();
    this.nextPrompt();
  }

  private handleExplode(skipped = false): void {
    if (this.paused || this.destroyed) return;
    this.misses += 1;
    this.combo = 0;
    this.ctx.breakCombo();
    synthAudio.damage();

    const examples = this.prompt.examples.slice(0, 3).join(', ');
    this.feedbackTone = 'bad';
    this.feedbackText = skipped
      ? `Bomba saltada ("${this.prompt.fragment}"). Ejemplos: ${examples}`
      : `¡Tiempo agotado para "${this.prompt.fragment}"! Ejemplos: ${examples}`;

    if (!this.ctx.practiceMode) {
      const left = this.ctx.damage(1);
      if (left <= 0) {
        this.ctx.finish(this.getMetrics(false));
        return;
      }
    }

    this.roundNum += 1;
    this.updateSubStat();
    this.nextPrompt();
  }

  private updateSubStat(): void {
    const total = this.hits + this.misses;
    const acc = total > 0 ? Math.round((this.hits / total) * 100) : 100;
    const avg =
      this.reactionSamples.length > 0
        ? Math.round(this.reactionSamples.reduce((a, b) => a + b, 0) / this.reactionSamples.length)
        : 0;
    this.ctx.setHud({
      subStat: `PALABRAS ${this.hits} · PREC ${acc}% · MEDIA ${avg} ms`,
    });
  }

  private renderFeedbackOnly(): void {
    const fb = this.boardEl.querySelector<HTMLDivElement>('.oa-wordbomb-feedback');
    if (fb) {
      fb.className = `oa-wordbomb-feedback tone-${this.feedbackTone}`;
      fb.textContent = this.feedbackText;
    }
  }

  private highlightFragment(word: string, frag: string): string {
    const idx = word.indexOf(frag);
    if (idx === -1) return word;
    const before = word.slice(0, idx);
    const mid = word.slice(idx, idx + frag.length);
    const after = word.slice(idx + frag.length);
    return `${before}<mark class="oa-wordbomb-mark">${mid}</mark>${after}`;
  }

  private render(): void {
    if (this.destroyed) return;
    const fusePct = Math.max(0, Math.min(100, (this.fuseLeftSec / this.fuseMaxSec) * 100));

    this.boardEl.innerHTML = `
      <div class="oa-wordbomb-top">
        <div class="oa-wordbomb-langs" role="group" aria-label="Idioma del diccionario">
          <button type="button" class="oa-wordbomb-lang-btn ${this.lang === 'es' ? 'active' : ''}" data-lang="es">ESPAÑOL</button>
          <button type="button" class="oa-wordbomb-lang-btn ${this.lang === 'en' ? 'active' : ''}" data-lang="en">ENGLISH</button>
          <button type="button" class="oa-wordbomb-lang-btn ${this.lang === 'both' ? 'active' : ''}" data-lang="both">ES + EN</button>
        </div>
        <div class="oa-wordbomb-meta">
          Ronda ${this.roundNum} · ${this.prompt.matchCount} palabras posibles
        </div>
      </div>

      <div class="oa-wordbomb-bomb">
        <div class="oa-wordbomb-fuse-row">
          <span class="oa-wordbomb-fuse-label">MECHA</span>
          <div class="oa-wordbomb-fuse-track">
            <div class="oa-wordbomb-fuse-fill" style="width:${fusePct.toFixed(1)}%"></div>
          </div>
          <span class="oa-wordbomb-fuse-time">${this.fuseLeftSec.toFixed(1)}s</span>
        </div>

        <div class="oa-wordbomb-prompt-wrap">
          <span class="oa-wordbomb-prompt-hint">CONTIENE (${this.prompt.length} ${this.prompt.length === 1 ? 'LETRA' : 'LETRAS'})</span>
          <div class="oa-wordbomb-fragment">${this.prompt.fragment}</div>
        </div>
      </div>

      <form class="oa-wordbomb-form" autocomplete="off">
        <input
          type="text"
          class="oa-wordbomb-input"
          placeholder="Ej.: escribe cualquier palabra con ${this.prompt.fragment}..."
          value="${this.draftValue.replace(/"/g, '&quot;')}"
          spellcheck="false"
          autocapitalize="none"
        />
        <span class="oa-wordbomb-match-pill">SIN "${this.prompt.fragment}"</span>
        <button type="submit" class="oa-btn oa-btn-primary oa-wordbomb-submit">ENVIAR</button>
        <button type="button" class="oa-btn oa-wordbomb-skip" title="Cambiar letras">${this.ctx.practiceMode ? 'CAMBIAR' : 'SALTAR (-1)'}</button>
      </form>

      <div class="oa-wordbomb-feedback tone-${this.feedbackTone}">${this.feedbackText}</div>

      <div class="oa-wordbomb-bottom">
        <div class="oa-wordbomb-alpha" aria-label="Progreso de abecedario (${this.usedLetters.size}/26)">
          <span class="oa-wordbomb-alpha-label">ABECEDARIO ${this.usedLetters.size}/26</span>
          <div class="oa-wordbomb-alpha-grid">
            ${ALPHABET.map(
              (ch) => `<span class="oa-wordbomb-letter ${this.usedLetters.has(ch) ? 'lit' : ''}">${ch}</span>`
            ).join('')}
          </div>
        </div>

        <div class="oa-wordbomb-history">
          ${
            this.recentWords.length === 0
              ? '<span class="oa-wordbomb-history-empty">Tus palabras válidas aparecerán aquí.</span>'
              : this.recentWords
                  .map(
                    (item) =>
                      `<span class="oa-wordbomb-chip"><b>[${item.lang}]</b> ${this.highlightFragment(item.word, item.frag)}</span>`
                  )
                  .join('')
          }
        </div>
      </div>
    `;

    this.fuseBarEl = this.boardEl.querySelector('.oa-wordbomb-fuse-fill');
    this.fuseTimeEl = this.boardEl.querySelector('.oa-wordbomb-fuse-time');
    this.inputEl = this.boardEl.querySelector('.oa-wordbomb-input');
    this.matchBadgeEl = this.boardEl.querySelector('.oa-wordbomb-match-pill');

    this.boardEl.querySelectorAll<HTMLButtonElement>('.oa-wordbomb-lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.lang as WordBombLang;
        this.handleLanguageChange(next);
      });
    });

    const form = this.boardEl.querySelector<HTMLFormElement>('.oa-wordbomb-form');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSubmit();
    });

    this.inputEl?.addEventListener('input', () => {
      this.draftValue = this.inputEl?.value ?? '';
      this.updateLiveMatchBadge();
    });

    this.boardEl.querySelector('.oa-wordbomb-skip')?.addEventListener('click', () => {
      this.handleExplode(true);
    });

    this.updateLiveMatchBadge();
  }

  private updateLiveMatchBadge(): void {
    if (!this.matchBadgeEl || !this.inputEl) return;
    const norm = this.inputEl.value
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z]/g, '');
    const frag = this.prompt.fragment.toLowerCase();
    const hasFrag = norm.includes(frag);
    this.matchBadgeEl.classList.toggle('ready', hasFrag && norm.length >= 3);
    this.matchBadgeEl.textContent = hasFrag ? `CONTIENE "${this.prompt.fragment}"` : `FALTA "${this.prompt.fragment}"`;
  }

  public update(dt: number): void {
    if (this.paused || this.destroyed) return;
    this.elapsed += dt;

    this.fuseLeftSec -= dt;
    if (this.fuseBarEl) {
      const pct = Math.max(0, Math.min(100, (this.fuseLeftSec / this.fuseMaxSec) * 100));
      this.fuseBarEl.style.width = `${pct.toFixed(1)}%`;
      this.fuseBarEl.classList.toggle('urgent', this.fuseLeftSec <= 2.8);
    }
    if (this.fuseTimeEl) {
      this.fuseTimeEl.textContent = `${Math.max(0, this.fuseLeftSec).toFixed(1)}s`;
    }

    if (this.fuseLeftSec <= 0) {
      this.handleExplode(false);
      return;
    }

    if (!this.isGauntletSlice && !this.ctx.infiniteMode && this.elapsed >= this.standaloneDuration) {
      this.ctx.finish(this.getMetrics(true));
      return;
    }

    if (!this.isGauntletSlice && !this.ctx.infiniteMode) {
      this.ctx.setHud({
        timeLeftSec: Math.max(0, this.standaloneDuration - this.elapsed),
      });
    }
  }

  public onResize(): void {
    // Responsive CSS grid
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    if (!p) this.focusInput();
  }

  public destroy(): void {
    this.destroyed = true;
    this.wrapper?.remove();
  }

  public getMetrics(survived = true): Omit<RunMetrics, 'modeId' | 'durationSec' | 'difficulty' | 'peakIntensity'> {
    const total = this.hits + this.misses;
    const accuracy = total > 0 ? Math.round((this.hits / total) * 100) : 100;
    const avgReactionMs =
      this.reactionSamples.length > 0
        ? Math.round(this.reactionSamples.reduce((a, b) => a + b, 0) / this.reactionSamples.length)
        : undefined;

    return {
      score: this.score,
      maxCombo: this.maxCombo,
      accuracy,
      avgReactionMs,
      hits: this.hits,
      misses: this.misses,
      puzzlesSolved: this.hits,
      survived,
      axisPerformances: {
        logic: Math.min(1000, Math.round(accuracy * 6 + this.hits * 18 + this.maxCombo * 14)),
      },
    };
  }
}

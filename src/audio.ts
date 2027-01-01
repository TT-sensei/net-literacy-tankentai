// 効果音だけを Web Audio で自作合成する（BGMなし・外部ファイルなし）
const MUTE_KEY = 'tt_sensei_muted_v1';

class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private muted = false;

  constructor() {
    try { this.muted = localStorage.getItem(MUTE_KEY) === '1'; } catch { this.muted = false; }
  }

  private unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.65;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  async unlockAndStartBgm(): Promise<void> {
    // BGMは撤去。効果音の解錠だけ行う
    this.unlock();
  }

  toggleMute(): boolean {
    this.unlock();
    this.muted = !this.muted;
    try { localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0'); } catch { /* ignore */ }
    return this.muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.22,
    delaySec = 0,
  ): void {
    if (this.muted) return;
    this.unlock();
    const ctx = this.ctx;
    const bus = this.master;
    if (!ctx || !bus) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  /** Gentle wooden/bubble "pop" tap sound */
  playTap(): void {
    this.playTone(460, 620, 0.075, 'sine', 0.18, 0);
  }

  /** Bright cheerful sparkle chime for ◎ / ○ */
  playGood(): void {
    this.playTone(523.25, 523.25, 0.16, 'triangle', 0.2, 0);
    this.playTone(659.25, 659.25, 0.18, 'triangle', 0.2, 0.08);
    this.playTone(783.99, 783.99, 0.26, 'sine', 0.22, 0.16);
  }

  /** Soft gentle nudge for △ / × (encouraging, never harsh) */
  playNudge(): void {
    this.playTone(360, 310, 0.14, 'sine', 0.17, 0);
    this.playTone(300, 270, 0.18, 'triangle', 0.14, 0.1);
  }

  /** Discovery clue chime */
  playDiscover(): void {
    this.playTone(587.33, 880, 0.14, 'sine', 0.2, 0);
    this.playTone(880, 1046.5, 0.16, 'triangle', 0.16, 0.07);
  }

  /** Satisfying stamp press + cheerful chord */
  playStamp(): void {
    this.playTone(180, 95, 0.09, 'triangle', 0.28, 0);
    this.playTone(523.25, 523.25, 0.2, 'sine', 0.18, 0.08);
    this.playTone(659.25, 659.25, 0.22, 'sine', 0.18, 0.14);
    this.playTone(1046.5, 1046.5, 0.34, 'triangle', 0.2, 0.2);
  }

  /** Master Detective Badge celebration fanfare */
  playFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, idx === notes.length - 1 ? 0.5 : 0.18, 'triangle', 0.2, idx * 0.09);
    });
  }
}

export const gameAudio = new GameAudio();

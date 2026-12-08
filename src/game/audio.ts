export type MusicMood = 'title' | 'battle' | 'alba' | 'silent';

export class GameAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private enabled = true;
  private mood: MusicMood = 'title';
  private stepTimer: number | null = null;
  private stepIndex = 0;
  private unlocked = false;

  public unlock(): void {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.enabled ? 0.24 : 0;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.enabled ? 0.55 : 0;
      this.sfxGain.connect(this.masterGain);

      this.unlocked = true;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.startSequencer();
    } catch {
      // Browser blocked or lacks Web Audio; remain safely silent
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!this.ctx || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.setTargetAtTime(enabled ? 0.24 : 0, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(enabled ? 0.55 : 0, now, 0.05);
  }

  public setMood(mood: MusicMood): void {
    if (this.mood === mood) return;
    this.mood = mood;
    this.stepIndex = 0;
  }

  private startSequencer(): void {
    if (this.stepTimer !== null) return;
    // Gentle fantasy arpeggio & atmospheric pad loop
    const titleNotes = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 392.0]; // D minor / F major heroic
    const battleNotes = [220.0, 261.63, 329.63, 311.13, 293.66, 261.63, 246.94, 293.66]; // Tense epic minor
    const albaNotes = [261.63, 329.63, 392.0, 493.88, 523.25, 392.0, 349.23, 440.0]; // Hopeful dawn Cmaj7/F

    const tick = () => {
      if (this.ctx && this.musicGain && this.enabled && this.mood !== 'silent' && this.ctx.state === 'running') {
        const scale =
          this.mood === 'battle' ? battleNotes : this.mood === 'alba' ? albaNotes : titleNotes;
        const freq = scale[this.stepIndex % scale.length];
        const now = this.ctx.currentTime;

        // Harp/lute pluck
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = this.mood === 'battle' ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(this.mood === 'battle' ? 1100 : 1650, now);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(this.mood === 'battle' ? 0.16 : 0.13, now + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

        osc.connect(filter);
        filter.connect(env);
        env.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.62);

        // Warm bass drone every 4 steps
        if (this.stepIndex % 4 === 0) {
          const bass = this.ctx.createOscillator();
          const bassEnv = this.ctx.createGain();
          bass.type = 'sine';
          bass.frequency.setValueAtTime(freq * 0.5, now);
          bassEnv.gain.setValueAtTime(0.0001, now);
          bassEnv.gain.linearRampToValueAtTime(0.2, now + 0.14);
          bassEnv.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
          bass.connect(bassEnv);
          bassEnv.connect(this.musicGain);
          bass.start(now);
          bass.stop(now + 1.55);
        }

        this.stepIndex++;
      }
      const interval = this.mood === 'battle' ? 280 : 420;
      this.stepTimer = window.setTimeout(tick, interval);
    };

    this.stepTimer = window.setTimeout(tick, 320);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ): void {
    if (!this.enabled) return;
    if (!this.ctx || !this.sfxGain) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd * jitter), now + duration);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playSwordSlash(comboStep = 1): void {
    const pitch = comboStep === 3 ? 520 : comboStep === 2 ? 440 : 370;
    this.playTone(pitch, 120, 0.15, 'sawtooth', 0.28);
  }

  public playStaffCast(): void {
    this.playTone(620, 1240, 0.18, 'triangle', 0.25);
    this.playTone(460, 880, 0.22, 'sine', 0.22);
  }

  public playHit(heavy = false): void {
    this.playTone(heavy ? 180 : 260, 52, heavy ? 0.22 : 0.12, 'square', heavy ? 0.36 : 0.24);
  }

  public playPlayerHurt(): void {
    this.playTone(210, 75, 0.24, 'sawtooth', 0.34);
  }

  public playJump(): void {
    this.playTone(220, 440, 0.14, 'sine', 0.22);
  }

  public playLand(): void {
    this.playTone(130, 58, 0.1, 'triangle', 0.18);
  }

  public playBrillanoCollect(): void {
    this.playTone(587.33, 880, 0.16, 'triangle', 0.28);
    window.setTimeout(() => {
      this.playTone(880, 1174.66, 0.24, 'sine', 0.26);
    }, 70);
  }

  public playDrevonRoar(): void {
    this.playTone(155, 58, 0.65, 'sawtooth', 0.42);
    this.playTone(112, 46, 0.72, 'square', 0.22);
  }

  public playUiConfirm(): void {
    this.playTone(440, 660, 0.11, 'triangle', 0.22);
  }

  public playUiBack(): void {
    this.playTone(360, 220, 0.1, 'triangle', 0.2);
  }

  public dispose(): void {
    if (this.stepTimer !== null) {
      clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

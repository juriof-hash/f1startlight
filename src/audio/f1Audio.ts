import type { SoundMode } from '../engine/f1Sequence';

interface GearStage {
  startSec: number;
  endSec: number;
  startHz: number;
  endHz: number;
  filterStartHz: number;
  filterEndHz: number;
}

export const LAUNCH_DURATION_SEC = 3.2;

export const LAUNCH_GEAR_STAGES: readonly GearStage[] = [
  { startSec: 0.0, endSec: 0.45, startHz: 128, endHz: 355, filterStartHz: 950, filterEndHz: 2600 },
  { startSec: 0.45, endSec: 1.05, startHz: 245, endHz: 465, filterStartHz: 1400, filterEndHz: 3100 },
  { startSec: 1.05, endSec: 1.85, startHz: 325, endHz: 555, filterStartHz: 1700, filterEndHz: 3400 },
  { startSec: 1.85, endSec: LAUNCH_DURATION_SEC, startHz: 405, endHz: 620, filterStartHz: 2200, filterEndHz: 750 },
];

class F1AudioEngine {
  private ctx: AudioContext | null = null;
  private idleOsc: OscillatorNode | null = null;
  private idleGain: GainNode | null = null;
  private idleFilter: BiquadFilterNode | null = null;
  private activeLaunchStoppers: Array<() => void> = [];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public stopLaunch(): void {
    const stoppers = this.activeLaunchStoppers.splice(0);
    for (const stop of stoppers) {
      try {
        stop();
      } catch {
        // ignore audio node cleanup errors
      }
    }
  }

  public stopIdle(): void {
    const ctx = this.ctx;
    if (this.idleGain && ctx) {
      try {
        const now = ctx.currentTime;
        this.idleGain.gain.cancelScheduledValues(now);
        this.idleGain.gain.setTargetAtTime(0.0001, now, 0.04);
      } catch {
        // ignore audio node cleanup errors
      }
    }
    if (this.idleOsc) {
      const osc = this.idleOsc;
      setTimeout(() => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore
        }
      }, 160);
    }
    this.idleOsc = null;
    this.idleGain = null;
    this.idleFilter = null;
  }

  public stopAll(): void {
    this.stopIdle();
    this.stopLaunch();
  }

  public startOrStepIdle(podNumber: number, mode: SoundMode, volume: number): void {
    if (mode !== 'full' || volume <= 0) {
      this.stopIdle();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const targetFreq = 74 + podNumber * 12;

    if (!this.idleOsc || !this.idleGain || !this.idleFilter) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(targetFreq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(250, now);
      filter.Q.setValueAtTime(2.6, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.01, 0.065 * volume), now + 0.15);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);

      this.idleOsc = osc;
      this.idleFilter = filter;
      this.idleGain = gain;
    } else {
      this.idleOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
      this.idleFilter.frequency.setTargetAtTime(240 + podNumber * 38, now, 0.08);
    }
  }

  public playLightBeep(podNumber: number, mode: SoundMode, volume: number): void {
    if (mode === 'muted' || volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterLevel = Math.min(1, Math.max(0, volume));

    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();

    const baseFreq = podNumber === 5 ? 698.46 : 622.25;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(baseFreq * 2, now);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.14, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.28 * masterLevel, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);

    osc.connect(gain);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 0.21);
    harmonic.stop(now + 0.21);

    this.startOrStepIdle(podNumber, mode, masterLevel);
  }

  private createNoiseBurst(ctx: AudioContext, durationSec: number): AudioBufferSourceNode {
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    return source;
  }

  public playLightsOut(mode: SoundMode, volume: number): void {
    this.stopIdle();
    this.stopLaunch();
    if (mode === 'muted' || volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterLevel = Math.min(1, Math.max(0, volume));

    // 1. Rich Racing Start Fanfare Chord (0.0s - 0.72s)
    const fanfareGain = ctx.createGain();
    const fanfareFilter = ctx.createBiquadFilter();
    fanfareFilter.type = 'lowpass';
    fanfareFilter.frequency.setValueAtTime(3200, now);
    fanfareFilter.frequency.exponentialRampToValueAtTime(1100, now + 0.7);

    fanfareGain.gain.setValueAtTime(0.0001, now);
    fanfareGain.gain.linearRampToValueAtTime(0.28 * masterLevel, now + 0.02);
    fanfareGain.gain.setValueAtTime(0.22 * masterLevel, now + 0.22);
    fanfareGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    fanfareFilter.connect(fanfareGain);
    fanfareGain.connect(ctx.destination);

    const chordNotes = [
      { freq: 523.25, type: 'triangle' as OscillatorType, weight: 0.45 },
      { freq: 659.25, type: 'sine' as OscillatorType, weight: 0.35 },
      { freq: 783.99, type: 'triangle' as OscillatorType, weight: 0.32 },
      { freq: 1046.5, type: 'sine' as OscillatorType, weight: 0.28 },
    ];

    const chordOscs: OscillatorNode[] = [];
    for (const note of chordNotes) {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = note.type;
      osc.frequency.setValueAtTime(note.freq, now);
      noteGain.gain.setValueAtTime(note.weight, now);
      osc.connect(noteGain);
      noteGain.connect(fanfareFilter);
      osc.start(now);
      osc.stop(now + 0.75);
      chordOscs.push(osc);
    }

    this.activeLaunchStoppers.push(() => {
      fanfareGain.gain.cancelScheduledValues(ctx.currentTime);
      fanfareGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
      for (const osc of chordOscs) {
        try {
          osc.stop(ctx.currentTime + 0.08);
        } catch {
          // ignore
        }
      }
    });

    // 2. Multi-Gear F1 Launch Roar & Flyby (0.0s - 3.2s, full mode)
    if (mode === 'full') {
      const engineMaster = ctx.createGain();
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.Q.setValueAtTime(3.6, now);

      const primaryOsc = ctx.createOscillator();
      const detuneOsc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const screamOsc = ctx.createOscillator();

      primaryOsc.type = 'sawtooth';
      detuneOsc.type = 'sawtooth';
      subOsc.type = 'triangle';
      screamOsc.type = 'sawtooth';

      detuneOsc.detune.setValueAtTime(7, now);
      primaryOsc.detune.setValueAtTime(-5, now);

      const primaryGain = ctx.createGain();
      const detuneGain = ctx.createGain();
      const subGain = ctx.createGain();
      const screamGain = ctx.createGain();

      primaryGain.gain.setValueAtTime(0.42, now);
      detuneGain.gain.setValueAtTime(0.36, now);
      subGain.gain.setValueAtTime(0.55, now);
      screamGain.gain.setValueAtTime(0.18, now);

      primaryOsc.connect(primaryGain);
      detuneOsc.connect(detuneGain);
      subOsc.connect(subGain);
      screamOsc.connect(screamGain);

      primaryGain.connect(engineFilter);
      detuneGain.connect(engineFilter);
      subGain.connect(engineFilter);
      screamGain.connect(engineFilter);

      engineFilter.connect(engineMaster);
      engineMaster.connect(ctx.destination);

      // Schedule 4-gear launch acceleration curve
      for (const stage of LAUNCH_GEAR_STAGES) {
        const t0 = now + stage.startSec;
        const t1 = now + stage.endSec;

        primaryOsc.frequency.setValueAtTime(stage.startHz, t0);
        primaryOsc.frequency.exponentialRampToValueAtTime(stage.endHz, t1);

        detuneOsc.frequency.setValueAtTime(stage.startHz * 1.004, t0);
        detuneOsc.frequency.exponentialRampToValueAtTime(stage.endHz * 1.004, t1);

        subOsc.frequency.setValueAtTime(stage.startHz * 0.5, t0);
        subOsc.frequency.exponentialRampToValueAtTime(stage.endHz * 0.5, t1);

        screamOsc.frequency.setValueAtTime(stage.startHz * 2, t0);
        screamOsc.frequency.exponentialRampToValueAtTime(stage.endHz * 2, t1);

        engineFilter.frequency.setValueAtTime(stage.filterStartHz, t0);
        engineFilter.frequency.exponentialRampToValueAtTime(stage.filterEndHz, t1);
      }

      // Loud traction bite -> full power down the straight -> smooth flyby fade
      engineMaster.gain.setValueAtTime(0.0001, now);
      engineMaster.gain.linearRampToValueAtTime(0.24 * masterLevel, now + 0.045);
      engineMaster.gain.setValueAtTime(0.22 * masterLevel, now + 1.85);
      engineMaster.gain.exponentialRampToValueAtTime(0.0001, now + LAUNCH_DURATION_SEC);

      primaryOsc.start(now);
      detuneOsc.start(now);
      subOsc.start(now);
      screamOsc.start(now);

      const stopAt = now + LAUNCH_DURATION_SEC + 0.05;
      primaryOsc.stop(stopAt);
      detuneOsc.stop(stopAt);
      subOsc.stop(stopAt);
      screamOsc.stop(stopAt);

      // Tire traction scrub + gear upshift exhaust pops
      const launchScrub = this.createNoiseBurst(ctx, 0.42);
      const scrubFilter = ctx.createBiquadFilter();
      scrubFilter.type = 'bandpass';
      scrubFilter.frequency.setValueAtTime(1100, now);
      scrubFilter.frequency.exponentialRampToValueAtTime(2100, now + 0.35);
      scrubFilter.Q.setValueAtTime(1.4, now);

      const scrubGain = ctx.createGain();
      scrubGain.gain.setValueAtTime(0.0001, now);
      scrubGain.gain.linearRampToValueAtTime(0.14 * masterLevel, now + 0.02);
      scrubGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

      launchScrub.connect(scrubFilter);
      scrubFilter.connect(scrubGain);
      scrubGain.connect(ctx.destination);
      launchScrub.start(now);
      launchScrub.stop(now + 0.42);

      const shiftPops: AudioBufferSourceNode[] = [];
      for (const shiftAt of [0.45, 1.05, 1.85]) {
        const pop = this.createNoiseBurst(ctx, 0.06);
        const popFilter = ctx.createBiquadFilter();
        popFilter.type = 'lowpass';
        popFilter.frequency.setValueAtTime(900, now + shiftAt);

        const popGain = ctx.createGain();
        popGain.gain.setValueAtTime(0.18 * masterLevel, now + shiftAt);
        popGain.gain.exponentialRampToValueAtTime(0.0001, now + shiftAt + 0.055);

        pop.connect(popFilter);
        popFilter.connect(popGain);
        popGain.connect(ctx.destination);
        pop.start(now + shiftAt);
        pop.stop(now + shiftAt + 0.06);
        shiftPops.push(pop);
      }

      this.activeLaunchStoppers.push(() => {
        const t = ctx.currentTime;
        engineMaster.gain.cancelScheduledValues(t);
        engineMaster.gain.setTargetAtTime(0.0001, t, 0.035);
        scrubGain.gain.cancelScheduledValues(t);
        scrubGain.gain.setTargetAtTime(0.0001, t, 0.02);
        for (const osc of [primaryOsc, detuneOsc, subOsc, screamOsc]) {
          try {
            osc.stop(t + 0.09);
          } catch {
            // ignore
          }
        }
        for (const src of [launchScrub, ...shiftPops]) {
          try {
            src.stop(t + 0.02);
          } catch {
            // ignore
          }
        }
      });
    }
  }

  public playSoundTest(mode: SoundMode, volume: number): void {
    this.stopAll();
    if (mode === 'muted' || volume <= 0) return;

    this.playLightsOut(mode, volume);
  }

  public playAbortTone(mode: SoundMode, volume: number): void {
    this.stopAll();
    if (mode === 'muted' || volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterLevel = Math.min(1, Math.max(0, volume));

    [0, 0.18].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(idx === 0 ? 311.13 : 233.08, now + offset);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now + offset);

      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(0.15 * masterLevel, now + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.15);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.17);
    });
  }

  public playFinishChime(mode: SoundMode, volume: number): void {
    this.stopAll();
    if (mode === 'muted' || volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterLevel = Math.min(1, Math.max(0, volume));

    const notes = [783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.22 * masterLevel, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  }
}

export const f1Audio = new F1AudioEngine();

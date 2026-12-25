export type AmbientSoundChannel = 'rain' | 'wind' | 'fire';

export interface AmbientMixerState {
  rain: number;
  wind: number;
  fire: number;
  masterMuted: boolean;
}

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private channelGains: Record<AmbientSoundChannel, GainNode | null> = {
    rain: null,
    wind: null,
    fire: null,
  };
  private started = false;
  private crackleTimer: number | null = null;
  private state: AmbientMixerState = {
    rain: 0,
    wind: 0,
    fire: 0,
    masterMuted: false,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.state.masterMuted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (!this.started) {
      this.setupChannels(this.ctx);
      this.started = true;
    }

    return this.ctx;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private setupChannels(ctx: AudioContext): void {
    if (!this.masterGain) return;
    const pinkBuffer = this.createPinkNoiseBuffer(ctx, 4);

    // 1. Soft Rain (filtered pink noise through warm lowpass + gentle mid band)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = pinkBuffer;
    rainSrc.loop = true;
    const rainLowpass = ctx.createBiquadFilter();
    rainLowpass.type = 'lowpass';
    rainLowpass.frequency.value = 1350;
    const rainHighpass = ctx.createBiquadFilter();
    rainHighpass.type = 'highpass';
    rainHighpass.frequency.value = 260;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainHighpass);
    rainHighpass.connect(rainLowpass);
    rainLowpass.connect(rainGain);
    rainGain.connect(this.masterGain);
    rainSrc.start();
    this.channelGains.rain = rainGain;

    // 2. Night Wind / Airplane Cabin (warm deep low-pass drone + subtle cabin harmonic)
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = pinkBuffer;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 185;
    windFilter.Q.value = 0.9;
    const windOsc = ctx.createOscillator();
    windOsc.type = 'sine';
    windOsc.frequency.value = 78;
    const windOscGain = ctx.createGain();
    windOscGain.gain.value = 0.035;
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windOsc.connect(windOscGain);
    windOscGain.connect(windGain);
    windGain.connect(this.masterGain);
    windSrc.start();
    windOsc.start();
    this.channelGains.wind = windGain;

    // 3. Fireplace Crackle (warm ember rumble + procedural gentle crackle pops)
    const fireBaseSrc = ctx.createBufferSource();
    fireBaseSrc.buffer = pinkBuffer;
    fireBaseSrc.loop = true;
    const fireRumbleFilter = ctx.createBiquadFilter();
    fireRumbleFilter.type = 'lowpass';
    fireRumbleFilter.frequency.value = 240;
    const fireGain = ctx.createGain();
    fireGain.gain.value = 0;
    fireBaseSrc.connect(fireRumbleFilter);
    fireRumbleFilter.connect(fireGain);
    fireGain.connect(this.masterGain);
    fireBaseSrc.start();
    this.channelGains.fire = fireGain;

    if (typeof window !== 'undefined' && this.crackleTimer === null) {
      this.crackleTimer = window.setInterval(() => {
        if (
          !this.ctx ||
          !this.channelGains.fire ||
          this.state.fire <= 0.02 ||
          this.state.masterMuted
        ) {
          return;
        }
        // Subtle probabilistic gentle crackle burst
        if (Math.random() > 0.55) return;
        const now = this.ctx.currentTime;
        const popLen = Math.floor(this.ctx.sampleRate * 0.035);
        const popBuf = this.ctx.createBuffer(1, popLen, this.ctx.sampleRate);
        const popData = popBuf.getChannelData(0);
        for (let i = 0; i < popLen; i++) {
          const env = Math.exp((-i / popLen) * 6);
          popData[i] = (Math.random() * 2 - 1) * env * 0.65;
        }
        const popSrc = this.ctx.createBufferSource();
        popSrc.buffer = popBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1400 + Math.random() * 2200;
        bp.Q.value = 2.2;
        const popGain = this.ctx.createGain();
        popGain.gain.value = 0.25 + Math.random() * 0.35;
        popSrc.connect(bp);
        bp.connect(popGain);
        popGain.connect(this.channelGains.fire);
        popSrc.start(now);
      }, 170);
    }
  }

  public setChannelVolume(channel: AmbientSoundChannel, volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.state[channel] = clamped;
    if (clamped > 0 || this.started) {
      const ctx = this.ensureContext();
      const gainNode = this.channelGains[channel];
      if (ctx && gainNode) {
        const scale = channel === 'wind' ? 0.45 : channel === 'fire' ? 0.48 : 0.42;
        gainNode.gain.setTargetAtTime(clamped * scale, ctx.currentTime, 0.08);
      }
    }
  }

  public setMasterMute(muted: boolean): void {
    this.state.masterMuted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : 1,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  public setSleepFadeFactor(factor: number): void {
    if (!this.ctx || !this.masterGain || this.state.masterMuted) return;
    const clamped = Math.max(0, Math.min(1, factor));
    this.masterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.12);
  }

  public getState(): AmbientMixerState {
    return { ...this.state };
  }

  public stopAll(): void {
    this.state = { rain: 0, wind: 0, fire: 0, masterMuted: false };
    if (this.crackleTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.crackleTimer);
      this.crackleTimer = null;
    }
    if (this.ctx) {
      try {
        void this.ctx.close();
      } catch {
        // Ignore close errors
      }
      this.ctx = null;
    }
    this.masterGain = null;
    this.channelGains = { rain: null, wind: null, fire: null };
    this.started = false;
  }
}

export const ambientAudio = new AmbientAudioEngine();

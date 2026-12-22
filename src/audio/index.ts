import type { Phase } from '../state'

// Synthesized desktop effects, plus the licensed samples listed in credits.txt.
type Bus = { gain: GainNode; sources: Set<AudioScheduledSourceNode>; retired: boolean }
type ToneOptions = { delay?: number; end?: number; type?: OscillatorType; pan?: number; lowpass?: number }
type NoiseOptions = { delay?: number; type?: BiquadFilterType; pan?: number; attack?: number }
export type SampleOptions = { volume?: number; rate?: number; pan?: number; loop?: boolean; lowpass?: number; delay?: number; fade?: number; offset?: number; duration?: number }
export type Voice = { stop: (fade?: number) => void; volume: (value: number, fade?: number) => void }
type ClipCue = { at: number; frequency: number; end: number; duration: number }

const CLIP_CUES: Record<string, readonly ClipCue[]> = {
  'cat-jump': [
    { at: .5, frequency: 360, end: 470, duration: .12 },
    { at: 1.8, frequency: 410, end: 600, duration: .25 },
    { at: 4.1, frequency: 620, end: 380, duration: .26 },
    { at: 6.1, frequency: 155, end: 65, duration: .25 },
  ],
  toast: [
    { at: .7, frequency: 210, end: 190, duration: .10 },
    { at: 1.6, frequency: 420, end: 720, duration: .20 },
    { at: 3.2, frequency: 720, end: 470, duration: .27 },
    { at: 5.4, frequency: 180, end: 90, duration: .19 },
  ],
}

export class GameAudio {
  private context: AudioContext | null = null
  private master: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null
  private phase: Phase = 'desktop'
  private phaseBus: Bus | null = null
  private roomLayers: { gain: GainNode; volume: number }[] = []
  private clip: { id: string; pause: () => void; bus: Bus | null } | null = null
  private muted: boolean
  private paused = false
  private lastStep = -1
  private readonly samples = new Map<string, Promise<AudioBuffer | null>>()
  private readonly files = new Map<string, Promise<ArrayBuffer | null>>()

  constructor(muted: boolean) {
    this.muted = muted
    document.addEventListener('visibilitychange', () => this.updateMaster())
  }

  unlock() {
    try {
      if (!this.context) {
        const context = new AudioContext()
        this.context = context
        this.master = context.createGain()
        this.master.gain.value = this.muted || this.paused || document.hidden ? 0 : .27
        const limiter = context.createDynamicsCompressor()
        limiter.threshold.value = -20
        limiter.knee.value = 8
        limiter.ratio.value = 8
        this.master.connect(limiter).connect(context.destination)
        this.noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
        const samples = this.noiseBuffer.getChannelData(0)
        let seed = 0x4f1bbcdc
        for (let i = 0; i < samples.length; i++) {
          seed ^= seed << 13
          seed ^= seed >>> 17
          seed ^= seed << 5
          samples[i] = (seed >>> 0) / 0x80000000 - 1
        }
      }
      if (!this.phaseBus) this.phaseBus = this.createBus()
      if (this.context.state !== 'running') void this.context.resume().catch(() => {})
    } catch {
      // Audio is optional; the full game works without Web Audio.
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted
    this.updateMaster()
  }

  setPaused(paused: boolean) {
    this.paused = paused
    this.updateMaster()
  }

  private updateMaster() {
    if (!this.context || !this.master) return
    this.master.gain.setTargetAtTime(this.muted || this.paused || document.hidden ? 0 : .27, this.context.currentTime, .015)
  }

  private createBus(fade = 0): Bus | null {
    if (!this.context || !this.master) return null
    const gain = this.context.createGain()
    gain.gain.value = fade ? 0 : 1
    if (fade) gain.gain.linearRampToValueAtTime(1, this.context.currentTime + fade)
    gain.connect(this.master)
    return { gain, sources: new Set(), retired: false }
  }

  private retire(bus: Bus | null, fade = .06) {
    if (!bus || !this.context || bus.retired) return
    bus.retired = true
    const now = this.context.currentTime
    bus.gain.gain.cancelScheduledValues(now)
    bus.gain.gain.setValueAtTime(bus.gain.gain.value, now)
    bus.gain.gain.linearRampToValueAtTime(0, now + fade)
    for (const source of bus.sources) {
      try { source.stop(now + fade) } catch { /* Already stopped. */ }
    }
    if (bus.sources.size === 0) bus.gain.disconnect()
  }

  private register(bus: Bus, source: AudioScheduledSourceNode, nodes: AudioNode[]) {
    bus.sources.add(source)
    source.addEventListener('ended', () => {
      bus.sources.delete(source)
      source.disconnect()
      for (const node of nodes) node.disconnect()
      if (bus.retired && bus.sources.size === 0) bus.gain.disconnect()
    }, { once: true })
  }

  private envelope(gain: GainNode, at: number, duration: number, volume: number, attack: number) {
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(volume, at + Math.min(attack, duration / 2))
    gain.gain.linearRampToValueAtTime(0, at + duration)
  }

  private tone(bus: Bus | null, frequency: number, duration: number, volume: number, options: ToneOptions = {}) {
    const context = this.context
    if (!context || !bus || bus.retired) return
    const source = context.createOscillator()
    const gain = context.createGain()
    const at = context.currentTime + (options.delay ?? 0)
    source.type = options.type ?? 'sine'
    source.frequency.setValueAtTime(frequency, at)
    if (options.end) source.frequency.exponentialRampToValueAtTime(options.end, at + duration)
    this.envelope(gain, at, duration, volume, .018)
    const nodes: AudioNode[] = [gain]
    let output: AudioNode = source.connect(gain)
    if (options.lowpass) {
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = options.lowpass
      output = output.connect(filter)
      nodes.push(filter)
    }
    if (options.pan !== undefined && context.createStereoPanner) {
      const panner = context.createStereoPanner()
      panner.pan.value = options.pan
      output = output.connect(panner)
      nodes.push(panner)
    }
    output.connect(bus.gain)
    this.register(bus, source, nodes)
    source.start(at)
    source.stop(at + duration + .01)
  }

  private noise(bus: Bus | null, duration: number, volume: number, frequency: number, options: NoiseOptions = {}) {
    const context = this.context
    if (!context || !bus || bus.retired || !this.noiseBuffer) return
    const source = context.createBufferSource()
    source.buffer = this.noiseBuffer
    const filter = context.createBiquadFilter()
    filter.type = options.type ?? 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = .65
    const gain = context.createGain()
    const at = context.currentTime + (options.delay ?? 0)
    this.envelope(gain, at, duration, volume, options.attack ?? .018)
    let output: AudioNode = source.connect(filter).connect(gain)
    const nodes: AudioNode[] = [filter, gain]
    if (options.pan !== undefined && context.createStereoPanner) {
      const panner = context.createStereoPanner()
      panner.pan.value = options.pan
      output = output.connect(panner)
      nodes.push(panner)
    }
    output.connect(bus.gain)
    this.register(bus, source, nodes)
    source.start(at)
    source.stop(at + duration + .01)
  }

  private loop(bus: Bus, frequency: number, volume: number, kind: 'sine' | 'triangle' | 'noise') {
    const context = this.context!
    const gain = context.createGain()
    gain.gain.value = volume
    const nodes: AudioNode[] = [gain]
    let source: AudioScheduledSourceNode
    if (kind === 'noise' && this.noiseBuffer) {
      const buffer = context.createBufferSource()
      buffer.buffer = this.noiseBuffer
      buffer.loop = true
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = frequency
      buffer.connect(filter).connect(gain)
      nodes.push(filter)
      source = buffer
    } else {
      const oscillator = context.createOscillator()
      oscillator.type = kind === 'triangle' ? 'triangle' : 'sine'
      oscillator.frequency.value = frequency
      oscillator.connect(gain)
      source = oscillator
    }
    gain.connect(bus.gain)
    this.register(bus, source, nodes)
    source.start()
    return { gain, volume }
  }

  enter(phase: Phase) {
    this.clip?.pause()
    if (this.clip) this.stopClip(this.clip.id)
    this.retire(this.phaseBus, phase === 'reveal' ? .01 : .18)
    this.phase = phase
    this.phaseBus = this.createBus(.15)
    this.roomLayers = []
    this.lastStep = -1
    const bus = this.phaseBus
    if (!bus) return
    if (phase === 'reveal') {
      this.noise(bus, .22, .18, 2200, { delay: .07, type: 'highpass' })
      this.noise(bus, .36, .08, 710, { delay: .12 })
      this.loop(bus, 47, .065, 'sine')
      this.noise(bus, .75, .055, 1050, { delay: 2.5, attack: .32 })
    } else if (phase === 'room') {
      this.roomLayers = [
        this.loop(bus, 49, .055, 'sine'),
        this.loop(bus, 118, .027, 'triangle'),
        this.loop(bus, 710, .085, 'noise'),
      ]
    } else if (phase === 'ending') {
      this.loop(bus, 380, .07, 'noise')
      for (const delay of [1.8, 5.5, 10.5]) {
        this.tone(bus, 1180, .13, .022, { delay, end: 1570 })
        this.tone(bus, 1510, .1, .019, { delay: delay + .21, end: 1100 })
      }
    }
  }

  /** Starts a clean, silent bus for the next 3D scene. */
  scene(fade = .05) {
    if (this.clip) this.stopClip(this.clip.id)
    this.retire(this.phaseBus, fade)
    this.phase = 'room'
    this.roomLayers = []
    this.phaseBus = this.createBus()
  }

  preload(names: string[]) {
    for (const name of names) void (this.context ? this.sample(name) : this.file(name))
  }

  private file(name: string) {
    if (!__GAME_FILES__.includes(`audio/${name}.mp3`)) return Promise.resolve(null)
    let file = this.files.get(name)
    if (!file) {
      file = fetch(`${import.meta.env.BASE_URL}assets/audio/${name}.mp3`)
        .then(response => response.ok ? response.arrayBuffer() : null).catch(() => null)
      this.files.set(name, file)
    }
    return file
  }

  private sample(name: string) {
    if (name.startsWith('amb_') && !__GAME_FILES__.includes(`audio/${name}.mp3`)) name = 'drone'
    let sample = this.samples.get(name)
    if (!sample) {
      sample = this.file(name).then(data => data && this.context ? this.context.decodeAudioData(data.slice(0)) : null)
        .catch(() => null).then(buffer => buffer ?? this.fallbackSample(name))
      this.samples.set(name, sample)
    }
    return sample
  }

  /** A quiet procedural substitute on the same bus if a recording is unavailable. */
  private fallbackSample(name: string): AudioBuffer | null {
    const context = this.context
    if (!context || !this.noiseBuffer) return null
    const ambient = /^(amb_|wind|forest|buzz|drone|drips|breathing|distort)/.test(name)
    const heart = name === 'heartbeat'
    const duration = ambient ? 2 : heart ? 1.6 : .45
    const buffer = context.createBuffer(1, Math.floor(context.sampleRate * duration), context.sampleRate)
    const output = buffer.getChannelData(0)
    const noise = this.noiseBuffer.getChannelData(0)
    let low = 0
    for (let i = 0; i < output.length; i++) {
      const t = i / context.sampleRate
      low += (noise[i % noise.length] - low) * .035
      if (heart) {
        const pulse = Math.exp(-(((t - .22) * 15) ** 2)) + .4 * Math.exp(-(((t - .44) * 19) ** 2))
        output[i] = Math.sin(t * 58 * Math.PI * 2) * pulse * .25
      } else if (ambient) {
        const edge = Math.sin(Math.PI * t / duration) ** 2
        output[i] = (low * .32 + Math.sin(t * 48 * Math.PI * 2) * .018) * edge
      } else {
        const decay = Math.min(1, t * 100) * Math.exp(-t * 11)
        output[i] = (low * .75 + noise[i % noise.length] * .09) * decay
      }
    }
    return buffer
  }

  /** Plays a recorded sample on the current scene's bus. */
  play(name: string, options: SampleOptions = {}): Voice {
    const context = this.context
    const bus = this.phaseBus
    if (!context || !bus) return { stop() {}, volume() {} }
    const gain = context.createGain()
    let volume = options.volume ?? 1
    const asked = context.currentTime
    let source: AudioBufferSourceNode | null = null
    let stopped = false
    gain.gain.value = options.fade ? 0 : volume
    void this.sample(name).then(buffer => {
      if (!buffer || stopped || bus.retired) return
      // A one-shot that finished decoding too late would land on the wrong beat.
      if (!options.loop && context.currentTime - asked > 1.5) return
      source = context.createBufferSource()
      source.buffer = buffer
      source.loop = options.loop ?? false
      source.playbackRate.value = options.rate ?? 1
      const nodes: AudioNode[] = [gain]
      let output: AudioNode = source
      if (options.lowpass) {
        const filter = context.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.value = options.lowpass
        output = output.connect(filter)
        nodes.push(filter)
      }
      if (options.pan && context.createStereoPanner) {
        const panner = context.createStereoPanner()
        panner.pan.value = Math.max(-1, Math.min(1, options.pan))
        output = output.connect(panner)
        nodes.push(panner)
      }
      output.connect(gain).connect(bus.gain)
      this.register(bus, source, nodes)
      const at = context.currentTime + (options.delay ?? 0)
      if (options.fade) {
        gain.gain.setValueAtTime(0, at)
        gain.gain.linearRampToValueAtTime(volume, at + options.fade)
      }
      source.start(at, (options.offset ?? 0) % buffer.duration)
      if (options.duration) source.stop(at + options.duration)
    })
    return {
      stop: (fade = .05) => {
        if (stopped) return
        stopped = true
        const now = context.currentTime
        gain.gain.cancelScheduledValues(now)
        gain.gain.setValueAtTime(gain.gain.value, now)
        gain.gain.linearRampToValueAtTime(0, now + fade)
        try { source?.stop(now + fade) } catch { /* Not started or already stopped. */ }
      },
      volume: (value, fade = .3) => {
        if (stopped || bus.retired) return
        volume = value
        const now = context.currentTime
        gain.gain.cancelScheduledValues(now)
        gain.gain.setValueAtTime(gain.gain.value, now)
        gain.gain.linearRampToValueAtTime(value, now + fade)
      },
    }
  }

  private lastFoot = 0
  footstep(surface: 'wood' | 'concrete') {
    this.lastFoot = this.lastFoot % 4 + 1
    this.play(`footstep_${surface}_${this.lastFoot}`, { volume: .55, rate: .88 + Math.random() * .16 })
  }

  ring() {
    for (const burst of [0, .42]) for (let i = 0; i < 6; i++) {
      this.tone(this.phaseBus, i % 2 ? 1180 : 940, .055, .1, { delay: burst + i * .055, type: 'square', lowpass: 2600 })
    }
  }

  thud(volume = .6) { this.tone(this.phaseBus, 70, .5, volume, { end: 28 }) }
  tick(high = false) { this.tone(this.phaseBus, high ? 1900 : 1500, .025, .05, { end: 700, type: 'triangle' }) }

  startup() {
    for (const [index, frequency] of [261.63, 392, 523.25].entries()) {
      this.tone(this.phaseBus, frequency, .26, .07, { delay: index * .09 })
    }
  }

  click() {
    if (this.phase === 'desktop') this.tone(this.phaseBus, 520, .047, .045, { end: 340 })
  }

  notification() {
    this.noise(this.phaseBus, .4, .075, 900, { attack: .19 })
    this.tone(this.phaseBus, 320, .23, .075, { delay: .21, end: 670 })
  }

  playClip(id: string, position: number, pause: () => void) {
    if (this.clip && this.clip.id !== id) this.clip.pause()
    if (this.clip) this.retire(this.clip.bus, .02)
    const bus = this.createBus()
    this.clip = { id, pause, bus }
    for (const cue of CLIP_CUES[id] ?? []) {
      if (cue.at < position) continue
      this.tone(bus, cue.frequency, cue.duration, .09, { delay: cue.at - position, end: cue.end, type: 'triangle' })
    }
  }

  stopClip(id: string) {
    if (this.clip?.id !== id) return
    this.retire(this.clip.bus, .02)
    this.clip = null
  }

  memoryClip(id: string) {
    const cues = CLIP_CUES[id]
    if (!cues || this.phase !== 'room') return
    for (const [index, cue] of cues.slice(0, 2).entries()) {
      this.tone(this.phaseBus, cue.frequency * .56, cue.duration * 1.3, .05, {
        delay: index * .27, end: cue.end * .56, lowpass: 420, type: 'triangle',
      })
    }
  }

  restore(progress: number, puzzle: number) {
    if (!this.context || this.phase !== 'room') return
    const now = this.context.currentTime
    this.roomLayers.forEach((layer, index) => {
      const remaining = Math.max(0, 1 - progress * (index === 1 ? 1.8 : 1.12))
      layer.gain.gain.setTargetAtTime(layer.volume * remaining * (puzzle >= 2 ? .28 : 1), now, .22)
    })
  }

  step() {
    if (!this.context || this.phase !== 'room' || this.context.currentTime - this.lastStep < .38) return
    this.lastStep = this.context.currentTime
    this.noise(this.phaseBus, .15, .07, 240)
    this.tone(this.phaseBus, 93, .09, .03, { end: 48 })
  }

  eye(pan: number) {
    if (this.phase !== 'room') return
    this.noise(this.phaseBus, .55, .055, 1300, { pan: Math.max(-.75, Math.min(.75, pan)), attack: .24 })
  }

  puzzle(kind: 'heart' | 'pickup' | 'trash' | 'clothes' | 'assignment' | 'system' | 'uninstall') {
    switch (kind) {
      case 'heart': this.noise(this.phaseBus, .11, .12, 1650); break
      case 'trash': this.tone(this.phaseBus, 190, .18, .075, { end: 85, type: 'triangle' }); break
      case 'clothes': this.noise(this.phaseBus, .28, .055, 510); break
      case 'assignment': this.noise(this.phaseBus, .18, .06, 1700); break
      case 'pickup': this.noise(this.phaseBus, .12, .045, 790); break
      case 'system': this.tone(this.phaseBus, 430, .10, .05, { end: 230 }); break
      case 'uninstall': this.tone(this.phaseBus, 182, .33, .04, { end: 85 }); break
    }
  }

  monitor() {
    this.tone(this.phaseBus, 392, .22, .04)
    this.tone(this.phaseBus, 523.25, .3, .035, { delay: .12 })
  }

  finish() {
    this.retire(this.phaseBus, .28)
    this.phaseBus = null
  }
}

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.isMuted = false;
    this.isMusicPlaying = false;
    
    // Music state
    this.musicInterval = null;
    this.beatIndex = 0;
    this.bpm = 100;
    
    // Ambient spread sound nodes
    this.spreadOsc = null;
    this.spreadFilter = null;
    this.spreadGain = null;
    this.isSpreadingActive = false;
  }

  init() {
    if (this.ctx) return;
    
    // Create AudioContext (fallback for older browsers)
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    // Setup routing nodes
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);
    
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.setValueAtTime(0.7, this.ctx.currentTime);
    this.sfxGain.connect(this.masterGain);
    
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    this.musicGain.connect(this.masterGain);

    this.setupSpreadSquelch();
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.8, this.ctx.currentTime);
    }
    return this.isMuted;
  }

  setMute(state) {
    this.isMuted = state;
    if (this.masterGain) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.8, this.ctx.currentTime);
    }
  }

  // Soft UI hover tick
  playHover() {
    this.init();
    this.resume();
    if (this.isMuted) return;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(600, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.08);

    gainNode.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.08);

    osc.connect(gainNode);
    gainNode.connect(this.sfxGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.09);
  }

  // Satisfying menu click
  playClick() {
    this.init();
    this.resume();
    if (this.isMuted) return;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(250, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(900, this.ctx.currentTime + 0.12);

    gainNode.gain.setValueAtTime(0.25, this.ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);

    osc.connect(gainNode);
    gainNode.connect(this.sfxGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.16);
  }

  // Timer beep or final "GO!" pitch whoosh
  playCountdown(isGo = false) {
    this.init();
    this.resume();
    if (this.isMuted) return;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'sine';
    if (isGo) {
      osc.frequency.setValueAtTime(520, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(1100, this.ctx.currentTime + 0.35);
      gainNode.gain.setValueAtTime(0.35, this.ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);
      osc.connect(gainNode);
      gainNode.connect(this.sfxGain);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.4);
    } else {
      osc.frequency.setValueAtTime(440, this.ctx.currentTime);
      gainNode.gain.setValueAtTime(0.25, this.ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.12);
      osc.connect(gainNode);
      gainNode.connect(this.sfxGain);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.15);
    }
  }

  // Play ink splash splat
  playSplat() {
    this.init();
    this.resume();
    if (this.isMuted) return;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, this.ctx.currentTime + 0.15);

    // Dynamic bandpass sweep simulating splash impact
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(400, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.15);

    gainNode.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.18);

    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.sfxGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.2);
  }

  // Burst Launch Sweep
  playBurstLaunch() {
    this.init();
    this.resume();
    if (this.isMuted) return;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.35);

    // Apply lowpass to smooth sawtooth bite
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(700, this.ctx.currentTime);

    gainNode.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.35);

    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.sfxGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.36);
  }

  // Deep rumble and crackle for ink bursts
  playBurstExplosion() {
    this.init();
    this.resume();
    if (this.isMuted) return;

    const now = this.ctx.currentTime;

    // 1. Deep sub-bass boom
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(65, now);
    osc.frequency.linearRampToValueAtTime(30, now + 0.5);

    gainNode.gain.setValueAtTime(0.7, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    osc.connect(gainNode);
    gainNode.connect(this.sfxGain);
    osc.start();
    osc.stop(now + 0.7);

    // 2. High frequency crackle/noise
    const bufferSize = this.ctx.sampleRate * 0.4;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(1500, now);
    noiseFilter.Q.setValueAtTime(5, now);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.25, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.sfxGain);
    noise.start();
    noise.stop(now + 0.4);
  }

  // Sizzling friction clash sound
  playClash() {
    this.init();
    this.resume();
    if (this.isMuted) return;

    // Synthesize short high-pass noise pulse
    const bufferSize = this.ctx.sampleRate * 0.08;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(3000, this.ctx.currentTime);

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

    noise.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.sfxGain);

    noise.start();
    noise.stop(this.ctx.currentTime + 0.09);
  }

  // Setup low-volume continuous bubbling/squelching sound
  setupSpreadSquelch() {
    // We create a low frequency oscillator (LFO) that modulates a bandpass filter over brown-like noise
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    // Generate simple brown noise (filtered pinkish noise)
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + (0.02 * white)) / 1.02;
      lastOut = data[i];
      data[i] *= 3.5; // Amplify lossy filter
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    this.spreadFilter = this.ctx.createBiquadFilter();
    this.spreadFilter.type = 'bandpass';
    this.spreadFilter.frequency.setValueAtTime(350, this.ctx.currentTime);
    this.spreadFilter.Q.setValueAtTime(1.5, this.ctx.currentTime);

    this.spreadGain = this.ctx.createGain();
    this.spreadGain.gain.setValueAtTime(0, this.ctx.currentTime); // Start silent

    // LFO to modulate filter frequency (creates bubble rate)
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(2.5, this.ctx.currentTime); // 2.5 cycles per second

    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(120, this.ctx.currentTime); // Shift frequency +/- 120Hz

    lfo.connect(lfoGain);
    lfoGain.connect(this.spreadFilter.frequency);
    
    noiseSource.connect(this.spreadFilter);
    this.spreadFilter.connect(this.spreadGain);
    this.spreadGain.connect(this.sfxGain);

    lfo.start();
    noiseSource.start();
  }

  setSpreadingVolume(targetVolume) {
    if (this.isMuted || !this.spreadGain) return;
    // Target volume is scaled (e.g. 0 to 0.15 max)
    const vol = Math.min(targetVolume * 0.15, 0.15);
    this.spreadGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.2);
  }

  // Triumphant ascending arpeggio chord progression
  playWin() {
    this.init();
    this.resume();
    this.stopMusic();
    if (this.isMuted) return;

    const now = this.ctx.currentTime;
    // C Major Triads arpeggio C4, E4, G4, C5, E5, G5, C6
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
    
    notes.forEach((freq, index) => {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + index * 0.08);

      gainNode.gain.setValueAtTime(0, now + index * 0.08);
      gainNode.gain.linearRampToValueAtTime(0.18, now + index * 0.08 + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + index * 0.08 + 0.4);

      osc.connect(gainNode);
      gainNode.connect(this.sfxGain);

      osc.start(now + index * 0.08);
      osc.stop(now + index * 0.08 + 0.45);
    });
  }

  // Sad descending pitch sweep minor chords
  playLose() {
    this.init();
    this.resume();
    this.stopMusic();
    if (this.isMuted) return;

    const now = this.ctx.currentTime;
    // A Minor descending progression A3, E3, C3, A2
    const notes = [220.00, 164.81, 130.81, 110.00];

    notes.forEach((freq, index) => {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + index * 0.12);
      osc.frequency.linearRampToValueAtTime(freq * 0.75, now + index * 0.12 + 0.5);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(400 - (index * 60), now);

      gainNode.gain.setValueAtTime(0, now + index * 0.12);
      gainNode.gain.linearRampToValueAtTime(0.2, now + index * 0.12 + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + index * 0.12 + 0.6);

      osc.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(this.sfxGain);

      osc.start(now + index * 0.12);
      osc.stop(now + index * 0.12 + 0.65);
    });
  }

  // Procedural dynamic soundtrack sequencer
  startMusic() {
    this.init();
    this.resume();
    if (this.isMusicPlaying) return;
    this.isMusicPlaying = true;
    this.beatIndex = 0;
    this.bpm = 100;
    
    const playSequencerStep = () => {
      if (!this.isMusicPlaying || this.isMuted) return;

      const now = this.ctx.currentTime;
      const stepDuration = 60 / this.bpm / 2; // Eighth notes
      
      // Dynamic chord progression depending on step index (Am, F, C, G)
      const bar = Math.floor(this.beatIndex / 16) % 4;
      const chords = [
        [110.00, 220.00, 261.63, 329.63], // Am
        [87.31, 174.61, 220.00, 261.63],  // F
        [130.81, 261.63, 329.63, 392.00], // C
        [98.00, 196.00, 246.94, 293.66]   // G
      ];
      
      const chord = chords[bar];

      // 1. Bass drum thump on beats 0, 4, 8, 12
      const step = this.beatIndex % 16;
      if (step === 0 || step === 4 || step === 8 || step === 12) {
        const kickOsc = this.ctx.createOscillator();
        const kickGain = this.ctx.createGain();
        kickOsc.type = 'sine';
        kickOsc.frequency.setValueAtTime(120, now);
        kickOsc.frequency.exponentialRampToValueAtTime(45, now + 0.15);
        
        kickGain.gain.setValueAtTime(0.3, now);
        kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        
        kickOsc.connect(kickGain);
        kickGain.connect(this.musicGain);
        kickOsc.start();
        kickOsc.stop(now + 0.22);
      }

      // 2. Synthesized hi-hat (short noise spikes) on odd steps
      if (step % 2 === 1) {
        const bufferSize = this.ctx.sampleRate * 0.02;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const hatSource = this.ctx.createBufferSource();
        hatSource.buffer = buffer;

        const hatFilter = this.ctx.createBiquadFilter();
        hatFilter.type = 'highpass';
        hatFilter.frequency.setValueAtTime(8000, now);

        const hatGain = this.ctx.createGain();
        // Louder hats on beats 2, 6, 10, 14
        const volume = (step % 4 === 2) ? 0.05 : 0.025;
        hatGain.gain.setValueAtTime(volume, now);
        hatGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

        hatSource.connect(hatFilter);
        hatFilter.connect(hatGain);
        hatGain.connect(this.musicGain);
        hatSource.start();
        hatSource.stop(now + 0.03);
      }

      // 3. Ambient pad synth on beat subdivisions
      if (step === 0 || step === 6 || step === 10) {
        // Trigger a note from the current chord
        const noteIndex = (step === 0) ? 0 : (step === 6 ? 2 : 3);
        const freq = chord[noteIndex];

        const padOsc = this.ctx.createOscillator();
        const padFilter = this.ctx.createBiquadFilter();
        const padGain = this.ctx.createGain();

        padOsc.type = 'triangle';
        padOsc.frequency.setValueAtTime(freq, now);
        
        padFilter.type = 'lowpass';
        // Open/close filter frequency over time to sound organic
        const filterFreq = 400 + Math.sin(now * 0.5) * 150;
        padFilter.frequency.setValueAtTime(filterFreq, now);

        padGain.gain.setValueAtTime(0, now);
        padGain.gain.linearRampToValueAtTime(0.08, now + 0.15); // Smooth attack
        padGain.gain.exponentialRampToValueAtTime(0.001, now + stepDuration * 3.5);

        padOsc.connect(padFilter);
        padFilter.connect(padGain);
        padGain.connect(this.musicGain);

        padOsc.start();
        padOsc.stop(now + stepDuration * 3.8);
      }

      this.beatIndex++;
      this.musicInterval = setTimeout(playSequencerStep, stepDuration * 1000);
    };

    playSequencerStep();
  }

  setMusicBPM(timerPercent) {
    // Scale BPM from 100 (normal) to 145 (frantic) based on match timer fraction
    // timerPercent is 0.0 (near end) to 1.0 (start)
    if (timerPercent < 0.25) {
      const factor = (0.25 - timerPercent) / 0.25; // 0.0 to 1.0
      this.bpm = 100 + Math.floor(factor * 45); // up to 145
    } else {
      this.bpm = 100;
    }
  }

  stopMusic() {
    this.isMusicPlaying = false;
    if (this.musicInterval) {
      clearTimeout(this.musicInterval);
      this.musicInterval = null;
    }
  }

  // Synthesize power-up spawn (ascending chord chime)
  playPowerUpSpawn() {
    this.init();
    this.resume();
    if (this.isMuted) return;

    const now = this.ctx.currentTime;
    const notes = [440, 554, 659, 880];
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.12, now + idx * 0.08 + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.15);
      
      osc.connect(gainNode);
      gainNode.connect(this.sfxGain);
      
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.16);
    });
  }

  // Synthesize power-up collect (high pentatonic splash arpeggio)
  playPowerUpCollect() {
    this.init();
    this.resume();
    if (this.isMuted) return;

    const now = this.ctx.currentTime;
    const notes = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50]; // C5 pentatonic
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.04);
      
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.15, now + idx * 0.04 + 0.005);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.1);
      
      osc.connect(gainNode);
      gainNode.connect(this.sfxGain);
      
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.12);
    });
  }
}

// Global audio engine singleton
const audio = new AudioEngine();

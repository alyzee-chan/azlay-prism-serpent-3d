/* AZLAY: PRISM SERPENT 3D - Curved Aerial Track & Crystal Marble Engine */
(function () {
  'use strict';

  // =========================================================================
  // CONSTANTS & CONFIGURATION
  // =========================================================================
  const SAVE_KEY = 'azlay_prism_serpent_save_v1';
  const TRACK_WIDTH = 10.4;
  const PLAYABLE_HALF_X = 4.3;
  const LANES = [-4, -2, 0, 2, 4];
  const SEGMENT_LEN = 16;
  const CURVE_STEPS = 4;
  const TOTAL_STAGES = 50;

  const ORB_COLORS = [
    { id: 'cyan', hex: 0x22d3ee, css: '#22d3ee', emissive: 0x0891b2 },
    { id: 'rose', hex: 0xf43f5e, css: '#f43f5e', emissive: 0xbe123c },
    { id: 'emerald', hex: 0x10b981, css: '#10b981', emissive: 0x047857 },
    { id: 'violet', hex: 0xa855f7, css: '#a855f7', emissive: 0x7e22ce }
  ];

  const SKINS = [
    {
      id: 'crystal-cyan',
      name: 'Crystal Cyan',
      price: 0,
      color: 0x22d3ee,
      emissive: 0x0284c7,
      swatch: 'linear-gradient(135deg, #a5f3fc, #06b6d4, #0369a1)',
      rainbow: false
    },
    {
      id: 'ruby-fire',
      name: 'Ruby Fire',
      price: 100,
      color: 0xf43f5e,
      emissive: 0xbe123c,
      swatch: 'linear-gradient(135deg, #fecdd3, #f43f5e, #9f1239)',
      rainbow: false
    },
    {
      id: 'emerald-jade',
      name: 'Emerald Jade',
      price: 200,
      color: 0x10b981,
      emissive: 0x047857,
      swatch: 'linear-gradient(135deg, #a7f3d0, #10b981, #065f46)',
      rainbow: false
    },
    {
      id: 'amethyst-void',
      name: 'Amethyst Void',
      price: 350,
      color: 0xa855f7,
      emissive: 0x6b21a8,
      swatch: 'linear-gradient(135deg, #e9d5ff, #a855f7, #4c1d95)',
      rainbow: false
    },
    {
      id: 'solar-gold',
      name: 'Solar Gold',
      price: 550,
      color: 0xfbbf24,
      emissive: 0xd97706,
      swatch: 'linear-gradient(135deg, #fef9c3, #fbbf24, #b45309)',
      rainbow: false
    },
    {
      id: 'rainbow-prism',
      name: 'Rainbow Prism',
      price: 800,
      color: 0xffffff,
      emissive: 0x38bdf8,
      swatch: 'conic-gradient(#f43f5e, #fbbf24, #10b981, #22d3ee, #a855f7, #f43f5e)',
      rainbow: true
    }
  ];

  // =========================================================================
  // CRAZYGAMES SDK V3 WRAPPER WITH LOCAL FALLBACK
  // =========================================================================
  const CG = {
    sdk: null,
    ready: false,
    runsSinceAd: 0,

    async init() {
      try {
        if (window.CrazyGames && window.CrazyGames.SDK) {
          this.sdk = window.CrazyGames.SDK;
          await this.sdk.init();
          this.ready = true;
        }
      } catch (_) {
        this.ready = false;
      }
    },

    loadingStart() {
      try {
        if (this.ready && this.sdk.game) this.sdk.game.loadingStart();
      } catch (_) {}
    },

    loadingStop() {
      try {
        if (this.ready && this.sdk.game) this.sdk.game.loadingStop();
      } catch (_) {}
    },

    gameplayStart() {
      try {
        if (this.ready && this.sdk.game) this.sdk.game.gameplayStart();
      } catch (_) {}
    },

    gameplayStop() {
      try {
        if (this.ready && this.sdk.game) this.sdk.game.gameplayStop();
      } catch (_) {}
    },

    happytime() {
      try {
        if (this.ready && this.sdk.game) this.sdk.game.happytime();
      } catch (_) {}
    },

    async loadData() {
      const defaults = {
        gems: 40,
        bestScore: 0,
        unlockedStage: 1,
        selectedSkin: 'crystal-cyan',
        unlockedSkins: ['crystal-cyan'],
        muted: false,
        tutorialSeen: false
      };

      try {
        if (this.ready && this.sdk.data) {
          const raw = await this.sdk.data.getItem(SAVE_KEY);
          if (raw) return Object.assign({}, defaults, JSON.parse(raw));
        }
      } catch (_) {}

      try {
        const localRaw = localStorage.getItem(SAVE_KEY);
        if (localRaw) return Object.assign({}, defaults, JSON.parse(localRaw));
      } catch (_) {}

      return defaults;
    },

    async saveData(data) {
      const json = JSON.stringify(data);
      try {
        localStorage.setItem(SAVE_KEY, json);
      } catch (_) {}
      try {
        if (this.ready && this.sdk.data) await this.sdk.data.setItem(SAVE_KEY, json);
      } catch (_) {}
    },

    requestMidgameAd(onDone) {
      this.runsSinceAd += 1;
      if (this.runsSinceAd % 3 !== 0) {
        onDone();
        return;
      }

      if (this.ready && this.sdk.ad) {
        const prevMute = Sound.muted;
        try {
          this.sdk.ad.requestAd('midgame', {
            adStarted: () => Sound.setTemporaryMute(true),
            adFinished: () => {
              Sound.setTemporaryMute(prevMute);
              onDone();
            },
            adError: () => {
              Sound.setTemporaryMute(prevMute);
              onDone();
            }
          });
          return;
        } catch (_) {
          Sound.setTemporaryMute(prevMute);
        }
      }
      onDone();
    },

    requestRewardedAd(onReward, onFail) {
      if (this.ready && this.sdk.ad) {
        const prevMute = Sound.muted;
        try {
          this.sdk.ad.requestAd('rewarded', {
            adStarted: () => Sound.setTemporaryMute(true),
            adFinished: () => {
              Sound.setTemporaryMute(prevMute);
              onReward();
            },
            adError: () => {
              Sound.setTemporaryMute(prevMute);
              if (onFail) onFail();
            }
          });
          return;
        } catch (_) {
          Sound.setTemporaryMute(prevMute);
        }
      }
      onReward();
    }
  };

  // =========================================================================
  // PROCEDURAL WEB AUDIO API ENGINE
  // =========================================================================
  const Sound = {
    ctx: null,
    master: null,
    muted: false,
    tempMuted: false,
    scale: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98],

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.effectiveMuted() ? 0 : 0.65;
      this.master.connect(this.ctx.destination);
    },

    effectiveMuted() {
      return this.muted || this.tempMuted;
    },

    setMuted(flag) {
      this.muted = !!flag;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.effectiveMuted() ? 0 : 0.65, this.ctx.currentTime, 0.02);
      }
    },

    setTemporaryMute(flag) {
      this.tempMuted = !!flag;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.effectiveMuted() ? 0 : 0.65, this.ctx.currentTime, 0.02);
      }
    },

    playGem(comboStep) {
      if (!this.ctx || this.effectiveMuted()) return;
      const now = this.ctx.currentTime;
      const freq = this.scale[Math.min(comboStep, this.scale.length - 1)];

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.28, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);

      const g2 = this.ctx.createGain();
      g2.gain.value = 0.25;

      osc1.connect(gain);
      osc2.connect(g2);
      g2.connect(gain);
      gain.connect(this.master);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.36);
      osc2.stop(now + 0.36);
    },

    playBreak(isBoss) {
      if (!this.ctx || this.effectiveMuted()) return;
      const now = this.ctx.currentTime;

      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(isBoss ? 130 : 105, now);
      sub.frequency.exponentialRampToValueAtTime(36, now + 0.18);
      subGain.gain.setValueAtTime(0.45, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      sub.connect(subGain);
      subGain.connect(this.master);
      sub.start(now);
      sub.stop(now + 0.21);

      const bufferSize = Math.floor(this.ctx.sampleRate * 0.16);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2600;
      filter.Q.value = 1.4;

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.32, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.master);
      noise.start(now);

      for (let k = 0; k < 3; k++) {
        const ping = this.ctx.createOscillator();
        const pGain = this.ctx.createGain();
        const t = now + k * 0.022;
        ping.type = 'sine';
        ping.frequency.setValueAtTime(1900 + Math.random() * 1800, t);
        pGain.gain.setValueAtTime(0.11, t);
        pGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.11);
        ping.connect(pGain);
        pGain.connect(this.master);
        ping.start(t);
        ping.stop(t + 0.12);
      }
    },

    playOverdrive() {
      if (!this.ctx || this.effectiveMuted()) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + idx * 0.055;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.24, t + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.5);
      });
    },

    playJump() {
      if (!this.ctx || this.effectiveMuted()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.22);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.25);
    },

    playBoost() {
      if (!this.ctx || this.effectiveMuted()) return;
      const now = this.ctx.currentTime;
      [659.25, 987.77, 1318.51].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const t = now + i * 0.035;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    },

    playVictory() {
      if (!this.ctx || this.effectiveMuted()) return;
      const now = this.ctx.currentTime;
      const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51];
      const times = [0, 0.09, 0.18, 0.28, 0.4, 0.5, 0.62];
      melody.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const t = now + times[i];
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.22, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    },

    playCrash() {
      if (!this.ctx || this.effectiveMuted()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.38);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.42);
    }
  };

  // =========================================================================
  // DOM REFERENCES
  // =========================================================================
  const dom = {
    canvas: document.getElementById('game-canvas'),
    hud: document.getElementById('hud'),
    powerBadge: document.getElementById('snake-power-badge'),
    powerText: document.getElementById('snake-power-text'),
    floatingDeltas: document.getElementById('floating-deltas'),
    tutorialHint: document.getElementById('tutorial-hint'),
    tutorialHintText: document.getElementById('tutorial-hint-text'),
    toastBanner: document.getElementById('toast-banner'),
    toastText: document.getElementById('toast-text'),
    boostersHud: document.getElementById('boosters-hud'),
    hudModeLabel: document.getElementById('hud-mode-label'),
    stageProgressWrap: document.getElementById('stage-progress-wrap'),
    stageProgressFill: document.getElementById('stage-progress-fill'),
    hudScore: document.getElementById('hud-score'),
    hudMult: document.getElementById('hud-mult'),
    hudGems: document.getElementById('hud-gems'),
    prismComboCard: document.getElementById('prism-combo-card'),
    comboSlots: [
      document.getElementById('combo-slot-0'),
      document.getElementById('combo-slot-1'),
      document.getElementById('combo-slot-2')
    ],
    overdriveBarWrap: document.getElementById('overdrive-bar-wrap'),
    overdriveBarFill: document.getElementById('overdrive-bar-fill'),
    btnMute: document.getElementById('btn-mute'),
    btnMenuMute: document.getElementById('btn-menu-mute'),
    iconSoundOn: document.getElementById('icon-sound-on'),
    iconSoundOff: document.getElementById('icon-sound-off'),
    menuIconSoundOn: document.getElementById('menu-icon-sound-on'),
    menuIconSoundOff: document.getElementById('menu-icon-sound-off'),
    btnPause: document.getElementById('btn-pause'),

    menuOverlay: document.getElementById('menu-overlay'),
    menuBestScore: document.getElementById('menu-best-score'),
    menuGems: document.getElementById('menu-gems'),
    modeStagesBtn: document.getElementById('mode-stages-btn'),
    modeEndlessBtn: document.getElementById('mode-endless-btn'),
    stageSelector: document.getElementById('stage-selector'),
    btnPrevStage: document.getElementById('btn-prev-stage'),
    btnNextStage: document.getElementById('btn-next-stage'),
    selectedStageLabel: document.getElementById('selected-stage-label'),
    btnPlay: document.getElementById('btn-play'),
    btnSkins: document.getElementById('btn-skins'),
    btnMenuHelp: document.getElementById('btn-menu-help'),

    howtoOverlay: document.getElementById('howto-overlay'),
    btnCloseHowto: document.getElementById('btn-close-howto'),
    btnHowtoStart: document.getElementById('btn-howto-start'),

    skinsOverlay: document.getElementById('skins-overlay'),
    skinsGems: document.getElementById('skins-gems'),
    skinsGrid: document.getElementById('skins-grid'),
    btnCloseSkins: document.getElementById('btn-close-skins'),

    pauseOverlay: document.getElementById('pause-overlay'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseHowto: document.getElementById('btn-pause-howto'),
    btnPauseRestart: document.getElementById('btn-pause-restart'),
    btnPauseMenu: document.getElementById('btn-pause-menu'),

    gameoverOverlay: document.getElementById('gameover-overlay'),
    gameoverTitle: document.getElementById('gameover-title'),
    goScore: document.getElementById('go-score'),
    goGems: document.getElementById('go-gems'),
    btnSecondChance: document.getElementById('btn-second-chance'),
    btnGoDoubleGems: document.getElementById('btn-go-double-gems'),
    btnRetry: document.getElementById('btn-retry'),
    btnGoMenu: document.getElementById('btn-go-menu'),

    victoryOverlay: document.getElementById('victory-overlay'),
    victoryTitle: document.getElementById('victory-title'),
    vicScore: document.getElementById('vic-score'),
    vicGems: document.getElementById('vic-gems'),
    btnVicDoubleGems: document.getElementById('btn-vic-double-gems'),
    btnNextStagePlay: document.getElementById('btn-next-stage-play'),
    btnVicMenu: document.getElementById('btn-vic-menu')
  };

  // =========================================================================
  // GAME STATE & CURVE FUNCTIONS
  // =========================================================================
  let saveData = {
    gems: 40,
    bestScore: 0,
    unlockedStage: 1,
    selectedSkin: 'crystal-cyan',
    unlockedSkins: ['crystal-cyan'],
    muted: false,
    tutorialSeen: false
  };

  const state = {
    mode: 'stages',
    selectedStage: 1,
    phase: 'menu',
    howToSource: 'menu',
    score: 0,
    runGems: 0,
    gemsDoubled: false,
    secondChanceUsed: false,
    snakePower: 12,
    currentLaneIndex: 2,
    laneOffset: 0,
    targetLaneOffset: 0,
    keyStepCooldown: 0,
    tutorialHasSteered: false,
    lastColoredPower: -1,
    lastColoredOverdrive: false,
    snakeJumpY: 0,
    snakeVY: 0,
    snakeS: 0,
    isGrounded: true,
    baseSpeed: 17,
    boostTimer: 0,
    overdriveTimer: 0,
    magnetTimer: 0,
    frenzyTimer: 0,
    hasShield: false,
    jumpGraceTimer: 0,
    invulnTimer: 0,
    hitstopTimer: 0,
    screenShake: 0,
    comboColors: [],
    gemComboStreak: 0,
    wallBreakStreak: 0,
    wallStreakTimer: 0,
    stageLength: 900,
    nextSpawnS: 26,
    nextSegmentS: -16,
    finishSpawned: false,
    projectedPower: 12,
    waveIndex: 0,
    curveSeed: 1,
    chipCooldown: 0,
    chipPopupCooldown: 0,
    elapsedTime: 0
  };

  /**
   * Smooth winding 3D ribbon centerline X(s) and elevation Y(s)
   * Curvature and hills intensify smoothly in higher stages.
   */
  function trackCenterX(s) {
    if (s <= 10) return 0;
    const t = s - 10;
    const ramp = Math.min(1, t / 36);
    const stageIdx = state.mode === 'stages' ? state.selectedStage : 6;
    const ampScale = 11 + stageIdx * 0.95;
    const freqScale = 1 + Math.min(0.35, (stageIdx - 1) * 0.025);
    const p = state.curveSeed * 1.37;
    const raw =
      Math.sin(t * 0.022 * freqScale + p) * ampScale +
      Math.sin(t * 0.049 * freqScale - p * 0.6) * (ampScale * 0.45);
    return raw * ramp;
  }

  function trackCenterY(s) {
    if (s <= 14) return 0;
    const t = s - 14;
    const ramp = Math.min(1, t / 40);
    const stageIdx = state.mode === 'stages' ? state.selectedStage : 6;
    const hillAmp = 2.4 + Math.min(2.2, stageIdx * 0.16);
    const p = state.curveSeed * 0.91;
    const raw =
      Math.sin(t * 0.02 + p) * hillAmp +
      Math.cos(t * 0.038 - p) * (hillAmp * 0.42);
    return raw * ramp;
  }

  function trackSlopeX(s) {
    const eps = 0.25;
    return (trackCenterX(s + eps) - trackCenterX(s - eps)) / (2 * eps);
  }

  function trackYaw(s) {
    return -Math.atan(trackSlopeX(s));
  }

  // =========================================================================
  // THREE.JS SCENE, MATERIALS, AND CURVED MESH BUILDER
  // =========================================================================
  let scene, camera, renderer, dirLight, snakeLight;
  let trackGroup, entitiesGroup, shardsGroup, particlesGroup, cloudsGroup;
  let snakeGroup, snakeHeadMesh, crownMesh, shieldBubbleMesh, laneGuideMesh;
  const snakeBodyMeshes = [];
  const pathHistory = [];
  const MAX_VISUAL_BODY = 24;

  const trackSegments = [];
  const blocks = [];
  const orbs = [];
  const powerups = [];
  const ramps = [];
  const portals = [];
  const lasers = [];
  const shards = [];
  const particles = [];
  const clouds = [];
  const shockwaves = [];
  let finishArch = null;

  const blockTextureCache = new Map();
  let marbleMaterial, goldMaterial, chasmedGuideMat;
  let shardGeo, orbGeo, orbRingGeo, particleGeo;

  function createMarbleTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, '#f8fafc');
    grad.addColorStop(1, '#f1f5f9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    for (let v = 0; v < 18; v++) {
      ctx.beginPath();
      let x = Math.random() * 512;
      let y = Math.random() * 512;
      ctx.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += (Math.random() - 0.35) * 140;
        y += (Math.random() - 0.35) * 140;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = v % 3 === 0 ? 'rgba(245, 198, 90, 0.24)' : 'rgba(148, 163, 184, 0.18)';
      ctx.lineWidth = 1 + Math.random() * 2.5;
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function getBlockTexture(value, topHex, botHex, isBoss) {
    const key = `${value}_${topHex}_${isBoss ? 1 : 0}`;
    if (blockTextureCache.has(key)) return blockTextureCache.get(key);

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, topHex);
    grad.addColorStop(1, botHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(256, 0);
    ctx.lineTo(0, 140);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isBoss ? '#fde047' : 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = isBoss ? 16 : 10;
    ctx.strokeRect(8, 8, 240, 240);

    ctx.font = `700 ${value >= 100 ? 86 : 108}px Fredoka, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.fillText(String(value), 128, 138);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(value), 128, 128);

    if (isBoss) {
      ctx.font = '700 28px Fredoka, sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('BOSS', 128, 42);
    }

    const tex = new THREE.CanvasTexture(canvas);
    if (blockTextureCache.size > 160) {
      const firstKey = blockTextureCache.keys().next().value;
      blockTextureCache.get(firstKey).dispose();
      blockTextureCache.delete(firstKey);
    }
    blockTextureCache.set(key, tex);
    return tex;
  }

  /**
   * Builds a smooth curved 3D ribbon prism following trackCenterX(s) and trackCenterY(s).
   */
  function buildCurvedRibbonGeometry(sStart, sEnd, steps, xOffset, halfW, topYOff, height, uvScaleZ) {
    const positions = [];
    const uvs = [];
    const ds = (sEnd - sStart) / steps;

    const pushTri = (ax, ay, az, au, av, bx, by, bz, bu, bv, cx, cy, cz, cu, cv) => {
      positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
      uvs.push(au, av, bu, bv, cu, cv);
    };

    for (let i = 0; i < steps; i++) {
      const s0 = sStart + i * ds;
      const s1 = s0 + ds;
      const cx0 = trackCenterX(s0) + xOffset;
      const cy0 = trackCenterY(s0) + topYOff;
      const cx1 = trackCenterX(s1) + xOffset;
      const cy1 = trackCenterY(s1) + topYOff;

      const l0 = cx0 - halfW;
      const r0 = cx0 + halfW;
      const l1 = cx1 - halfW;
      const r1 = cx1 + halfW;
      const z0 = -s0;
      const z1 = -s1;
      const v0 = (s0 / SEGMENT_LEN) * uvScaleZ;
      const v1 = (s1 / SEGMENT_LEN) * uvScaleZ;

      // Top face (+Y)
      pushTri(l0, cy0, z0, 0, v0, r0, cy0, z0, 1, v0, r1, cy1, z1, 1, v1);
      pushTri(l0, cy0, z0, 0, v0, r1, cy1, z1, 1, v1, l1, cy1, z1, 0, v1);

      if (height > 0) {
        const b0 = cy0 - height;
        const b1 = cy1 - height;
        // Right side (+X)
        pushTri(r0, cy0, z0, 0, v0, r0, b0, z0, 1, v0, r1, b1, z1, 1, v1);
        pushTri(r0, cy0, z0, 0, v0, r1, b1, z1, 1, v1, r1, cy1, z1, 0, v1);
        // Left side (-X)
        pushTri(l0, cy0, z0, 0, v0, l1, cy1, z1, 0, v1, l1, b1, z1, 1, v1);
        pushTri(l0, cy0, z0, 0, v0, l1, b1, z1, 1, v1, l0, b0, z0, 1, v0);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    return geo;
  }

  function initThree() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9be2ff);
    scene.fog = new THREE.FogExp2(0xdbeafe, 0.0068);

    const w = window.innerWidth;
    const h = window.innerHeight;
    camera = new THREE.PerspectiveCamera(55, w / h, 0.5, 260);
    camera.position.set(0, 12, 13);

    renderer = new THREE.WebGLRenderer({
      canvas: dom.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const hemi = new THREE.HemisphereLight(0xffffff, 0xbae6fd, 0.88);
    scene.add(hemi);

    dirLight = new THREE.DirectionalLight(0xfffbeb, 1.25);
    dirLight.position.set(16, 30, 16);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 120;
    const d = 38;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);
    scene.add(dirLight.target);

    snakeLight = new THREE.PointLight(0x38bdf8, 1.4, 15);
    snakeLight.position.set(0, 2, 0);
    scene.add(snakeLight);

    const marbleTex = createMarbleTexture();
    marbleMaterial = new THREE.MeshStandardMaterial({
      map: marbleTex,
      color: 0xffffff,
      roughness: 0.16,
      metalness: 0.08
    });

    goldMaterial = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0x78350f,
      emissiveIntensity: 0.22,
      roughness: 0.24,
      metalness: 0.85
    });

    chasmedGuideMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.36
    });

    shardGeo = new THREE.TetrahedronGeometry(0.28, 0);
    orbGeo = new THREE.OctahedronGeometry(0.46, 2);
    orbRingGeo = new THREE.TorusGeometry(0.62, 0.05, 8, 24);
    particleGeo = new THREE.OctahedronGeometry(0.14, 0);

    cloudsGroup = new THREE.Group();
    trackGroup = new THREE.Group();
    entitiesGroup = new THREE.Group();
    shardsGroup = new THREE.Group();
    particlesGroup = new THREE.Group();
    snakeGroup = new THREE.Group();

    scene.add(cloudsGroup, trackGroup, entitiesGroup, shardsGroup, particlesGroup, snakeGroup);

    const guideGeo = new THREE.PlaneGeometry(1.75, 11);
    guideGeo.rotateX(-Math.PI / 2);
    laneGuideMesh = new THREE.Mesh(
      guideGeo,
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.22,
        depthWrite: false
      })
    );
    laneGuideMesh.visible = false;
    scene.add(laneGuideMesh);

    buildClouds();
    buildSnake();
  }

  function buildClouds() {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.0,
      transparent: true,
      opacity: 0.88
    });
    const puffGeo = new THREE.SphereGeometry(1, 10, 8);

    for (let i = 0; i < 30; i++) {
      const cluster = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const mesh = new THREE.Mesh(puffGeo, cloudMat);
        const s = 2.6 + Math.random() * 2.8;
        mesh.scale.set(s * 1.4, s * 0.72, s);
        mesh.position.set((p - 1) * 2.4, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 1.6);
        cluster.add(mesh);
      }
      const side = i % 2 === 0 ? 1 : -1;
      cluster.position.set(
        side * (16 + Math.random() * 32),
        -8 - Math.random() * 14,
        -i * 8 + 16
      );
      cluster.userData.drift = (Math.random() - 0.5) * 0.6;
      cloudsGroup.add(cluster);
      clouds.push(cluster);
    }
  }

  function getCurrentSkin() {
    return SKINS.find((s) => s.id === saveData.selectedSkin) || SKINS[0];
  }

  function buildSnake() {
    while (snakeGroup.children.length > 0) {
      snakeGroup.remove(snakeGroup.children[0]);
    }
    snakeBodyMeshes.length = 0;

    const skin = getCurrentSkin();
    const headGeo = new THREE.SphereGeometry(0.56, 22, 18);
    const headMat = new THREE.MeshPhysicalMaterial({
      color: skin.color,
      emissive: skin.emissive,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.92
    });

    snakeHeadMesh = new THREE.Mesh(headGeo, headMat);
    snakeHeadMesh.castShadow = true;
    snakeHeadMesh.position.set(0, 0.56, 0);

    const eyeGeo = new THREE.SphereGeometry(0.11, 10, 10);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilGeo = new THREE.SphereGeometry(0.06, 8, 8);
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    [-0.22, 0.22].forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(ex, 0.14, -0.45);
      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(0, 0, -0.07);
      eye.add(pupil);
      snakeHeadMesh.add(eye);
    });

    crownMesh = new THREE.Group();
    const crownRing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.18, 8), goldMaterial);
    crownMesh.add(crownRing);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), goldMaterial);
      spike.position.set(Math.cos(ang) * 0.24, 0.16, Math.sin(ang) * 0.24);
      crownMesh.add(spike);
    }
    crownMesh.position.set(0, 0.58, 0.02);
    snakeHeadMesh.add(crownMesh);

    shieldBubbleMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.98, 20, 16),
      new THREE.MeshPhysicalMaterial({
        color: 0x67e8f9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.4,
        roughness: 0.05,
        transparent: true,
        opacity: 0.34,
        wireframe: false
      })
    );
    shieldBubbleMesh.visible = false;
    snakeHeadMesh.add(shieldBubbleMesh);

    snakeGroup.add(snakeHeadMesh);

    const bodyGeo = new THREE.SphereGeometry(0.48, 18, 14);
    for (let i = 0; i < MAX_VISUAL_BODY; i++) {
      const mat = headMat.clone();
      const seg = new THREE.Mesh(bodyGeo, mat);
      const taper = Math.max(0.58, 1 - i * 0.018);
      seg.scale.setScalar(taper);
      seg.castShadow = true;
      seg.visible = false;
      snakeGroup.add(seg);
      snakeBodyMeshes.push(seg);
    }
  }

  // =========================================================================
  // TRACK & ENTITY SPAWNING (IN CURVED TRACK SPACE)
  // =========================================================================
  function createTrackSegment(sStart, isChasm) {
    const sEnd = sStart + SEGMENT_LEN;
    const segGroup = new THREE.Group();

    if (!isChasm) {
      const slabGeo = buildCurvedRibbonGeometry(
        sStart, sEnd, CURVE_STEPS, 0, TRACK_WIDTH / 2, 0, 1.15, 2.5
      );
      const slab = new THREE.Mesh(slabGeo, marbleMaterial);
      slab.receiveShadow = true;
      segGroup.add(slab);

      // Brushed gold side rails
      [-TRACK_WIDTH / 2 - 0.18, TRACK_WIDTH / 2 + 0.18].forEach((rx) => {
        const railGeo = buildCurvedRibbonGeometry(sStart, sEnd, CURVE_STEPS, rx, 0.2, 0.34, 0.42, 1);
        const rail = new THREE.Mesh(railGeo, goldMaterial);
        rail.castShadow = true;
        rail.receiveShadow = true;
        segGroup.add(rail);
      });

      // Gold lane inlays
      [-3, -1, 1, 3].forEach((lx) => {
        const inlayGeo = buildCurvedRibbonGeometry(sStart, sEnd, CURVE_STEPS, lx, 0.04, 0.02, 0, 1);
        const inlay = new THREE.Mesh(inlayGeo, goldMaterial);
        segGroup.add(inlay);
      });
    } else {
      // Glowing sky rails spanning chasm
      [-TRACK_WIDTH / 2 - 0.18, TRACK_WIDTH / 2 + 0.18].forEach((rx) => {
        const railGeo = buildCurvedRibbonGeometry(sStart, sEnd, CURVE_STEPS, rx, 0.16, -0.05, 0.24, 1);
        const rail = new THREE.Mesh(railGeo, chasmedGuideMat);
        segGroup.add(rail);
      });
    }

    trackGroup.add(segGroup);
    trackSegments.push({ group: segGroup, sStart, sEnd, isChasm });
  }

  function spawnFinishArch(sPos) {
    const arch = new THREE.Group();
    arch.position.set(trackCenterX(sPos), trackCenterY(sPos), -sPos);
    arch.rotation.y = trackYaw(sPos);

    const pillarGeo = new THREE.BoxGeometry(1.1, 7.5, 1.1);
    [-5.4, 5.4].forEach((px) => {
      const pillar = new THREE.Mesh(pillarGeo, marbleMaterial);
      pillar.position.set(px, 3.75, 0);
      pillar.castShadow = true;
      arch.add(pillar);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 1.4), goldMaterial);
      cap.position.set(px, 7.6, 0);
      arch.add(cap);
    });

    const beam = new THREE.Mesh(new THREE.BoxGeometry(12.6, 1.3, 1.3), goldMaterial);
    beam.position.set(0, 8.2, 0);
    beam.castShadow = true;
    arch.add(beam);

    const crownGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.1, 0),
      new THREE.MeshPhysicalMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.7,
        roughness: 0.1
      })
    );
    crownGem.position.set(0, 10.2, 0);
    arch.add(crownGem);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(TRACK_WIDTH, 0.08, 1.8), goldMaterial);
    strip.position.set(0, 0.04, 0);
    arch.add(strip);

    entitiesGroup.add(arch);
    finishArch = { group: arch, s: sPos, gem: crownGem };
  }

  function spawnOrb(laneX, sPos, value, colorDef, yOffset = 0.75) {
    const group = new THREE.Group();
    group.position.set(trackCenterX(sPos) + laneX, trackCenterY(sPos) + yOffset, -sPos);

    const mat = new THREE.MeshPhysicalMaterial({
      color: colorDef.hex,
      emissive: colorDef.emissive,
      emissiveIntensity: 0.6,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0
    });
    const mesh = new THREE.Mesh(orbGeo, mat);
    mesh.castShadow = true;
    group.add(mesh);

    const ring = new THREE.Mesh(
      orbRingGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    entitiesGroup.add(group);
    orbs.push({ group, mesh, ring, laneX, s: sPos, yOffset, value, colorDef, collected: false });
  }

  function spawnPowerup(laneX, sPos, kind) {
    const group = new THREE.Group();
    group.position.set(trackCenterX(sPos) + laneX, trackCenterY(sPos) + 1.05, -sPos);

    let coreMesh;
    if (kind === 'magnet') {
      coreMesh = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.14, 12, 24, Math.PI * 1.45),
        new THREE.MeshPhysicalMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 0.7, roughness: 0.12 })
      );
    } else if (kind === 'colorbomb') {
      coreMesh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.54, 1),
        new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0xa855f7, emissiveIntensity: 0.85, roughness: 0.08, clearcoat: 1 })
      );
    } else if (kind === 'shield') {
      coreMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.54, 1),
        new THREE.MeshPhysicalMaterial({ color: 0x67e8f9, emissive: 0x0284c7, emissiveIntensity: 0.65, roughness: 0.06, transparent: true, opacity: 0.88 })
      );
    } else {
      // frenzy (x2)
      coreMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.56, 0),
        new THREE.MeshPhysicalMaterial({ color: 0xfde047, emissive: 0xd97706, emissiveIntensity: 0.8, roughness: 0.12, metalness: 0.35 })
      );
    }
    coreMesh.castShadow = true;
    group.add(coreMesh);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.74, 0.045, 8, 28),
      goldMaterial
    );
    halo.rotation.x = Math.PI / 2;
    group.add(halo);

    entitiesGroup.add(group);
    powerups.push({ group, coreMesh, halo, laneX, s: sPos, kind, collected: false });
  }

  function spawnShockwave(sPos, colorHex) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.18, 10, 36),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(trackCenterX(sPos), trackCenterY(sPos) + 0.8, -sPos);
    entitiesGroup.add(ring);
    shockwaves.push({ mesh: ring, life: 0.55, maxLife: 0.55 });
  }

  function getBlockTierColors(value, isBoss) {
    if (state.overdriveTimer > 0) {
      return { tier: 'overdrive', topHex: '#fde047', botHex: '#f59e0b', colorHex: 0xfbbf24 };
    }
    if (value < state.snakePower) {
      if (value <= Math.max(2, Math.floor(state.snakePower * 0.48))) {
        return { tier: 'safe', topHex: '#34d399', botHex: '#059669', colorHex: 0x34d399 };
      }
      return { tier: 'caution', topHex: '#fbbf24', botHex: '#d97706', colorHex: 0xfbbf24 };
    }
    return {
      tier: isBoss ? 'boss-fatal' : 'fatal',
      topHex: isBoss ? '#f43f5e' : '#fb7185',
      botHex: isBoss ? '#881337' : '#be123c',
      colorHex: 0xf43f5e
    };
  }

  function syncBlockColorsWithPower(force = false) {
    const inOverdrive = state.overdriveTimer > 0;
    if (!force && state.lastColoredPower === state.snakePower && state.lastColoredOverdrive === inOverdrive) {
      return;
    }
    state.lastColoredPower = state.snakePower;
    state.lastColoredOverdrive = inOverdrive;

    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (b.broken) continue;
      const info = getBlockTierColors(b.value, b.isBoss);
      if (b.tier !== info.tier) {
        b.tier = info.tier;
        b.topHex = info.topHex;
        b.botHex = info.botHex;
        b.colorHex = info.colorHex;
        b.mesh.material.map = getBlockTexture(b.value, b.topHex, b.botHex, b.isBoss);
        b.mesh.material.needsUpdate = true;
      }
    }
  }

  function spawnDeltaPopup(label, variant) {
    if (!dom.floatingDeltas || !snakeHeadMesh || !camera) return;
    if (dom.floatingDeltas.childElementCount >= 8) {
      dom.floatingDeltas.removeChild(dom.floatingDeltas.firstElementChild);
    }
    const proj = snakeHeadMesh.position.clone();
    proj.y += 1.6;
    proj.x += (Math.random() - 0.5) * 0.8;
    proj.project(camera);
    const sx = Math.max(48, Math.min(window.innerWidth - 48, (proj.x * 0.5 + 0.5) * window.innerWidth));
    const sy = Math.max(76, Math.min(window.innerHeight - 64, (-proj.y * 0.5 + 0.5) * window.innerHeight));

    const el = document.createElement('div');
    el.className = `delta-pop ${variant}`;
    el.textContent = label;
    el.style.left = `${sx}px`;
    el.style.top = `${sy}px`;
    dom.floatingDeltas.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1050);
  }

  function nearestLaneIndex(offset) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < LANES.length; i++) {
      const d = Math.abs(offset - LANES[i]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function stepLane(delta) {
    const nextIdx = Math.max(0, Math.min(LANES.length - 1, state.currentLaneIndex + delta));
    if (nextIdx !== state.currentLaneIndex) {
      state.currentLaneIndex = nextIdx;
      state.targetLaneOffset = LANES[nextIdx];
      state.tutorialHasSteered = true;
    }
  }

  function spawnGuaranteedWallRow(sPos, difficulty, forceEasy = false) {
    const guaranteedLowLane = Math.floor(Math.random() * LANES.length);
    const openGapLane = (forceEasy || (state.selectedStage <= 4 && Math.random() < 0.65))
      ? (guaranteedLowLane + 1) % LANES.length
      : -1;
    const hasBoss = !forceEasy && difficulty > 1.45 && Math.random() < Math.min(0.45, 0.16 + difficulty * 0.04);
    const bossLane = (guaranteedLowLane + 2) % LANES.length;

    const effectiveBudget = Math.min(state.projectedPower, Math.max(state.snakePower + 3, 6));
    const safeCap = Math.max(1, Math.min(10, Math.floor(effectiveBudget * 0.38)));
    const safeVal = forceEasy
      ? Math.max(1, Math.min(3, safeCap))
      : Math.max(1, Math.min(safeCap, Math.floor(1 + difficulty * 0.9)));
    let minLaneCost = openGapLane !== -1 ? 0 : safeVal;

    const yaw = trackYaw(sPos);
    const baseCX = trackCenterX(sPos);
    const baseCY = trackCenterY(sPos);

    LANES.forEach((lx, idx) => {
      if (idx === openGapLane) return;
      if (idx !== guaranteedLowLane && state.selectedStage <= 6 && Math.random() < 0.16) {
        minLaneCost = 0;
        return;
      }

      const isBoss = hasBoss && idx === bossLane;
      let val;
      if (idx === guaranteedLowLane) {
        val = safeVal;
      } else if (isBoss) {
        val = Math.floor(15 + difficulty * 8);
      } else {
        val = Math.floor(safeVal + 3 + Math.random() * (4 + difficulty * 4.8));
      }

      const tierInfo = getBlockTierColors(val, isBoss);

      const height = isBoss ? 2.35 : 1.75;
      const geo = new THREE.BoxGeometry(1.88, height, 1.88);
      const tex = getBlockTexture(val, tierInfo.topHex, tierInfo.botHex, isBoss);
      const mat = new THREE.MeshPhysicalMaterial({
        map: tex,
        roughness: 0.15,
        metalness: 0.08,
        clearcoat: 0.9,
        transparent: true,
        opacity: 0.94
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(baseCX + lx, baseCY + height / 2, -sPos);
      mesh.rotation.y = yaw;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      entitiesGroup.add(mesh);

      blocks.push({
        mesh,
        laneX: lx,
        s: sPos,
        halfW: 0.95,
        halfD: 0.95,
        value: val,
        isBoss,
        tier: tierInfo.tier,
        colorHex: tierInfo.colorHex,
        topHex: tierInfo.topHex,
        botHex: tierInfo.botHex,
        broken: false
      });
    });

    state.projectedPower = Math.max(4, state.projectedPower - minLaneCost);
  }

  function spawnJumpRamp(laneX, sPos) {
    const rampGroup = new THREE.Group();
    rampGroup.position.set(trackCenterX(sPos) + laneX, trackCenterY(sPos), -sPos);
    rampGroup.rotation.y = trackYaw(sPos);

    // Full-track crystal launch ramp (8.6 units wide) for fair aerial jumps
    const rampMesh = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.36, 5.2),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.5,
        roughness: 0.2
      })
    );
    rampMesh.rotation.x = 0.24;
    rampMesh.position.set(0, 0.58, 0);
    rampMesh.castShadow = true;
    rampGroup.add(rampMesh);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.16, 0.45), goldMaterial);
    trim.position.set(0, 1.18, -2.4);
    rampGroup.add(trim);

    entitiesGroup.add(rampGroup);
    ramps.push({ group: rampGroup, laneX, s: sPos, halfW: 5.2, halfD: 2.6, triggered: false });
  }

  function spawnBoostPortal(laneX, sPos) {
    const portalGroup = new THREE.Group();
    portalGroup.position.set(trackCenterX(sPos) + laneX, trackCenterY(sPos) + 1.35, -sPos);
    portalGroup.rotation.y = trackYaw(sPos);

    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.16, 12, 28, Math.PI),
      goldMaterial
    );
    portalGroup.add(arch);

    const field = new THREE.Mesh(
      new THREE.CircleGeometry(1.32, 24),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide
      })
    );
    portalGroup.add(field);

    entitiesGroup.add(portalGroup);
    portals.push({ group: portalGroup, field, laneX, s: sPos, radius: 1.75, triggered: false });
  }

  function spawnLaserBarrier(laneX, sPos) {
    const barrierGroup = new THREE.Group();
    barrierGroup.position.set(trackCenterX(sPos) + laneX, trackCenterY(sPos), -sPos);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 1.1, 12), goldMaterial);
    hub.position.y = 0.55;
    hub.castShadow = true;
    barrierGroup.add(hub);

    const beamGeo = new THREE.CylinderGeometry(0.09, 0.09, 4.4, 8);
    beamGeo.rotateZ(Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = 0.65;
    barrierGroup.add(beam);

    entitiesGroup.add(barrierGroup);
    lasers.push({
      group: barrierGroup,
      beam,
      laneX,
      s: sPos,
      angle: Math.random() * Math.PI * 2,
      speed: (Math.random() < 0.5 ? 1 : -1) * 1.85,
      halfLen: 2.2
    });
  }

  function spawnShardExplosion(x, y, z, colorHex, count) {
    const mat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.35,
      roughness: 0.1,
      transparent: true,
      opacity: 0.92
    });

    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(shardGeo, mat);
      m.position.set(
        x + (Math.random() - 0.5) * 1.2,
        y + (Math.random() - 0.5) * 1.0,
        z + (Math.random() - 0.5) * 1.2
      );
      m.scale.setScalar(0.7 + Math.random() * 1.1);
      shardsGroup.add(m);
      shards.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 14,
        vy: 4 + Math.random() * 10,
        vz: (Math.random() - 0.5) * 14,
        rx: (Math.random() - 0.5) * 12,
        ry: (Math.random() - 0.5) * 12,
        life: 0.9 + Math.random() * 0.5
      });
    }
  }

  function spawnSparkParticle(x, y, z, colorHex) {
    if (particles.length > 90) return;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9
    });
    const m = new THREE.Mesh(particleGeo, mat);
    m.position.set(x + (Math.random() - 0.5) * 0.5, y, z + (Math.random() - 0.5) * 0.5);
    particlesGroup.add(m);
    particles.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 2.5,
      vy: 1 + Math.random() * 2.2,
      vz: 1.5 + Math.random() * 2.5,
      life: 0.45
    });
  }

  // =========================================================================
  // LEVEL GENERATION STREAM (GUARANTEED SOLVABLE WAVE DIRECTOR)
  // =========================================================================
  function clearWorld() {
    trackSegments.forEach((s) => trackGroup.remove(s.group));
    trackSegments.length = 0;

    [blocks, orbs, powerups, ramps, portals, lasers, shards, particles, shockwaves].forEach((arr) => {
      arr.forEach((item) => {
        if (item.group) entitiesGroup.remove(item.group);
        else if (item.mesh) {
          entitiesGroup.remove(item.mesh);
          shardsGroup.remove(item.mesh);
          particlesGroup.remove(item.mesh);
        }
      });
      arr.length = 0;
    });

    if (finishArch) {
      entitiesGroup.remove(finishArch.group);
      finishArch = null;
    }
  }

  function streamWorldAhead() {
    const horizonS = state.snakeS + 150;

    // 1. Continuous curved marble track segments (always ahead of any chasm)
    while (state.nextSegmentS <= horizonS + 48) {
      createTrackSegment(state.nextSegmentS, false);
      state.nextSegmentS += SEGMENT_LEN;
    }

    // 2. Finish arch in Stage mode
    if (state.mode === 'stages' && !state.finishSpawned && state.nextSpawnS >= state.stageLength) {
      state.finishSpawned = true;
      spawnFinishArch(state.stageLength);
    }

    // 3. Rhythmic solvable wave director with Candy-Crush Boosters & progressive scaling
    while (state.nextSpawnS <= horizonS) {
      if (state.mode === 'stages' && state.nextSpawnS >= state.stageLength - 24) {
        state.nextSpawnS += 24;
        continue;
      }

      const distFactor = state.nextSpawnS / 380;
      const stageFactor = state.mode === 'stages' ? (state.selectedStage - 1) * 0.14 : 0.55;
      const difficulty = 1 + distFactor + stageFactor;

      // Stage 1 guided opening zone (first 80 units): orbs -> gentle wall -> orbs
      if (state.mode === 'stages' && state.selectedStage === 1 && state.nextSpawnS < 80) {
        if (state.waveIndex === 0) {
          const c = ORB_COLORS[0];
          spawnOrb(0, state.nextSpawnS, 2, c);
          spawnOrb(0, state.nextSpawnS + 4, 2, c);
          spawnOrb(0, state.nextSpawnS + 8, 2, c);
          state.projectedPower += 6;
          state.nextSpawnS += 20;
        } else {
          spawnGuaranteedWallRow(state.nextSpawnS, 1.0, true);
          state.nextSpawnS += 22;
        }
        state.waveIndex += 1;
        continue;
      }

      const realBudget = Math.min(state.projectedPower, Math.max(state.snakePower + 2, 6));
      const forceOrbs = realBudget < 8 || state.waveIndex % 3 === 0;

      if (forceOrbs) {
        const colorDef = ORB_COLORS[Math.floor(Math.random() * ORB_COLORS.length)];
        const startLaneIdx = Math.floor(Math.random() * LANES.length);
        const val = 2 + Math.floor(difficulty * 0.65);
        for (let i = 0; i < 3; i++) {
          const laneIdx = Math.min(LANES.length - 1, Math.max(0, startLaneIdx + (i % 2 === 1 ? 1 : 0)));
          spawnOrb(LANES[laneIdx], state.nextSpawnS + i * 3.6, val, colorDef);
        }
        const oppLane = LANES[(startLaneIdx + 3) % LANES.length];
        const altColor = ORB_COLORS[(ORB_COLORS.indexOf(colorDef) + 1) % ORB_COLORS.length];
        spawnOrb(oppLane, state.nextSpawnS + 3.6, val, altColor);

        // Spawn chic Candy-Crush powerup every few waves
        if (state.waveIndex > 0 && state.waveIndex % 6 === 0) {
          const kinds = ['magnet', 'colorbomb', 'shield', 'frenzy'];
          const kind = kinds[Math.floor(Math.random() * kinds.length)];
          const pLane = LANES[(startLaneIdx + 2) % LANES.length];
          spawnPowerup(pLane, state.nextSpawnS + 7.5, kind);
        }

        state.projectedPower += val * 2;
        state.nextSpawnS += 20;
      } else if (state.waveIndex % 3 === 1) {
        spawnGuaranteedWallRow(state.nextSpawnS, difficulty, false);
        // Double-wall gauntlet only in Stage 6+ or Endless when power allows
        if ((state.selectedStage >= 6 || state.mode === 'endless') && realBudget > 14 && Math.random() < 0.32) {
          spawnOrb(LANES[Math.floor(Math.random() * LANES.length)], state.nextSpawnS + 7.5, 3, ORB_COLORS[0]);
          state.projectedPower += 3;
          spawnGuaranteedWallRow(state.nextSpawnS + 14, difficulty * 1.04, false);
          state.nextSpawnS += 34;
        } else {
          state.nextSpawnS += 22;
        }
      } else {
        const roll = Math.random();
        if (roll < 0.34 && state.nextSpawnS < state.stageLength - 55) {
          const chasmStart = Math.ceil((state.nextSpawnS + 8) / SEGMENT_LEN) * SEGMENT_LEN;
          const rampS = chasmStart - 2.6;
          spawnJumpRamp(0, rampS);
          const guideColor = ORB_COLORS[Math.floor(Math.random() * ORB_COLORS.length)];
          const skyLane = LANES[1 + Math.floor(Math.random() * 3)];
          spawnOrb(skyLane, chasmStart + 4, 3, guideColor, 3.8);
          spawnOrb(skyLane, chasmStart + 8, 3, guideColor, 4.8);
          spawnOrb(skyLane, chasmStart + 12, 3, guideColor, 4.2);
          state.projectedPower += 3;

          for (let i = 0; i < trackSegments.length; i++) {
            const seg = trackSegments[i];
            if (Math.abs(seg.sStart - chasmStart) < 1 && !seg.isChasm) {
              trackGroup.remove(seg.group);
              trackSegments.splice(i, 1);
              createTrackSegment(chasmStart, true);
              break;
            }
          }
          state.nextSpawnS = chasmStart + SEGMENT_LEN + 24;
        } else if (roll < 0.65 || (state.mode === 'stages' && state.selectedStage === 1)) {
          const laneX = LANES[1 + Math.floor(Math.random() * 3)];
          spawnBoostPortal(laneX, state.nextSpawnS);
          const c = ORB_COLORS[Math.floor(Math.random() * ORB_COLORS.length)];
          spawnOrb(laneX, state.nextSpawnS + 4.5, 2, c);
          state.projectedPower += 2;
          state.nextSpawnS += 20;
        } else {
          const laserLane = Math.random() < 0.5 ? -2 : 2;
          spawnLaserBarrier(laserLane, state.nextSpawnS);
          if (state.selectedStage >= 8 || state.mode === 'endless') {
            spawnLaserBarrier(-laserLane, state.nextSpawnS + 10);
          }
          const safeLane = laserLane > 0 ? -3.2 : 3.2;
          const c = ORB_COLORS[Math.floor(Math.random() * ORB_COLORS.length)];
          spawnOrb(safeLane, state.nextSpawnS, 3, c);
          state.projectedPower += 3;
          state.nextSpawnS += state.selectedStage >= 8 ? 26 : 20;
        }
      }

      state.waveIndex += 1;
    }

    // 4. Cull passed segments & entities behind camera
    const cullS = state.snakeS - 32;
    for (let i = trackSegments.length - 1; i >= 0; i--) {
      if (trackSegments[i].sEnd < cullS) {
        trackGroup.remove(trackSegments[i].group);
        trackSegments.splice(i, 1);
      }
    }

    const cullList = (arr) => {
      for (let i = arr.length - 1; i >= 0; i--) {
        if (arr[i].s < cullS || arr[i].broken || arr[i].collected) {
          if (arr[i].group) entitiesGroup.remove(arr[i].group);
          else if (arr[i].mesh) entitiesGroup.remove(arr[i].mesh);
          arr.splice(i, 1);
        }
      }
    };
    cullList(blocks);
    cullList(orbs);
    cullList(powerups);
    cullList(ramps);
    cullList(portals);
    cullList(lasers);
  }

  // =========================================================================
  // GAME FLOW & ACTIONS
  // =========================================================================
  function startRun(preservePosition = false) {
    Sound.init();

    if (!preservePosition) {
      clearWorld();
      state.score = 0;
      state.runGems = 0;
      state.gemsDoubled = false;
      state.secondChanceUsed = false;
      state.snakePower = 12 + (state.mode === 'stages' ? Math.floor((state.selectedStage - 1) * 0.7) : 0);
      state.projectedPower = state.snakePower;
      state.currentLaneIndex = 2;
      state.laneOffset = 0;
      state.targetLaneOffset = 0;
      state.keyStepCooldown = 0;
      state.tutorialHasSteered = false;
      state.lastColoredPower = -1;
      state.lastColoredOverdrive = false;
      state.snakeJumpY = 0;
      state.snakeVY = 0;
      state.snakeS = 0;
      state.isGrounded = true;
      state.baseSpeed = state.mode === 'stages'
        ? 14.5 + Math.min(11.5, (state.selectedStage - 1) * 0.26)
        : 16.0;
      state.boostTimer = 0;
      state.overdriveTimer = 0;
      state.magnetTimer = 0;
      state.frenzyTimer = 0;
      state.hasShield = false;
      state.jumpGraceTimer = 0;
      state.invulnTimer = 0;
      state.hitstopTimer = 0;
      state.screenShake = 0;
      state.comboColors = [];
      state.gemComboStreak = 0;
      state.wallBreakStreak = 0;
      state.wallStreakTimer = 0;
      state.stageLength = 680 + (state.selectedStage - 1) * 45;
      state.nextSpawnS = 24;
      state.nextSegmentS = -16;
      state.finishSpawned = false;
      state.waveIndex = 0;
      state.curveSeed = state.mode === 'stages' ? state.selectedStage * 1.73 : Math.random() * 100;
      state.chipCooldown = 0;
      state.chipPopupCooldown = 0;
      if (dom.floatingDeltas) dom.floatingDeltas.innerHTML = '';

      pathHistory.length = 0;
      for (let i = 0; i < 90; i++) {
        pathHistory.push({ x: 0, y: 0, z: i * 0.35 });
      }

      createTrackSegment(-16, false);
      createTrackSegment(0, false);
      state.nextSegmentS = 16;
      streamWorldAhead();
    } else {
      state.snakePower = 16;
      state.snakeJumpY = 0;
      state.snakeVY = 0;
      state.isGrounded = true;
      state.invulnTimer = 3.0;
      state.overdriveTimer = 0;
      blocks.forEach((b) => {
        if (Math.abs(b.s - state.snakeS) < 12) b.broken = true;
      });
    }

    buildSnake();
    state.phase = 'playing';

    dom.menuOverlay.classList.add('hidden');
    dom.howtoOverlay.classList.add('hidden');
    dom.skinsOverlay.classList.add('hidden');
    dom.pauseOverlay.classList.add('hidden');
    dom.gameoverOverlay.classList.add('hidden');
    dom.victoryOverlay.classList.add('hidden');
    dom.hud.classList.remove('hidden');
    dom.powerBadge.classList.remove('hidden');
    dom.boostersHud.classList.remove('hidden');
    if (laneGuideMesh) laneGuideMesh.visible = true;

    syncBlockColorsWithPower(true);
    updateHUD();
    CG.gameplayStart();
  }

  let toastTimeout = null;
  function showToast(msg, variant = 'overdrive') {
    dom.toastText.textContent = msg;
    dom.toastBanner.className = variant;
    dom.toastBanner.classList.remove('hidden');
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      if (state.overdriveTimer <= 0) dom.toastBanner.classList.add('hidden');
    }, 1600);
  }

  function registerWallSmashCallout() {
    state.wallBreakStreak += 1;
    state.wallStreakTimer = 4.0;
    const words = ['TASTY!', 'SWEET!', 'DIVINE!', 'CRYSTAL CRUSH!', 'SUGAR LEGEND!'];
    if (state.wallBreakStreak >= 2 && state.overdriveTimer <= 0) {
      const idx = Math.min(words.length - 1, state.wallBreakStreak - 2);
      showToast(words[idx], 'sweet');
    }
  }

  function triggerColorBomb(sPos) {
    Sound.playOverdrive();
    showToast('COLOR BOMB!', 'bomb');
    state.screenShake = 0.7;
    state.hitstopTimer = 0.06;
    spawnShockwave(sPos, 0xfbbf24);

    let blasted = 0;
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (!b.broken && b.s >= sPos - 4 && b.s <= sPos + 52) {
        b.broken = true;
        blasted += 1;
        state.score += b.value * 18;
        state.runGems += b.isBoss ? 4 : 1;
        spawnShardExplosion(trackCenterX(b.s) + b.laneX, trackCenterY(b.s) + 1, -b.s, b.colorHex, 14);
      }
    }
    if (blasted > 0) Sound.playBreak(true);
  }

  function triggerOverdrive() {
    state.overdriveTimer = 5.0;
    state.comboColors = [];
    Sound.playOverdrive();
    showToast('PRISM OVERDRIVE!', 'overdrive');
  }

  function triggerGameOver(reasonTitle = 'SHATTERED') {
    if (state.phase !== 'playing') return;
    state.phase = 'gameover';
    Sound.playCrash();
    CG.gameplayStop();

    if (state.score > saveData.bestScore) saveData.bestScore = Math.floor(state.score);
    saveData.gems += state.runGems;
    CG.saveData(saveData);

    dom.powerBadge.classList.add('hidden');
    dom.toastBanner.classList.add('hidden');
    dom.tutorialHint.classList.add('hidden');
    dom.boostersHud.classList.add('hidden');
    if (laneGuideMesh) laneGuideMesh.visible = false;
    dom.gameoverTitle.textContent = reasonTitle;
    dom.goScore.textContent = Math.floor(state.score);
    dom.goGems.textContent = `+${state.runGems}`;
    dom.btnSecondChance.classList.toggle('hidden', state.secondChanceUsed);
    dom.btnGoDoubleGems.classList.toggle('hidden', state.gemsDoubled || state.runGems <= 0);
    dom.gameoverOverlay.classList.remove('hidden');
  }

  function completeStage() {
    if (state.phase !== 'playing') return;
    state.phase = 'victory';
    Sound.playVictory();
    CG.gameplayStop();
    CG.happytime();

    const clearBonus = 35 + state.selectedStage * 6;
    state.runGems += clearBonus;
    state.score += 300;

    if (state.score > saveData.bestScore) saveData.bestScore = Math.floor(state.score);
    if (state.selectedStage >= saveData.unlockedStage && saveData.unlockedStage < TOTAL_STAGES) {
      saveData.unlockedStage = state.selectedStage + 1;
    }
    saveData.gems += state.runGems;
    CG.saveData(saveData);

    dom.powerBadge.classList.add('hidden');
    dom.toastBanner.classList.add('hidden');
    dom.tutorialHint.classList.add('hidden');
    dom.boostersHud.classList.add('hidden');
    if (laneGuideMesh) laneGuideMesh.visible = false;
    dom.victoryTitle.textContent = `STAGE ${state.selectedStage} CLEAR!`;
    dom.vicScore.textContent = Math.floor(state.score);
    dom.vicGems.textContent = `+${state.runGems}`;
    dom.btnVicDoubleGems.classList.toggle('hidden', state.gemsDoubled);
    dom.btnNextStagePlay.textContent = state.selectedStage < TOTAL_STAGES ? 'NEXT STAGE' : 'PLAY STAGE 1';
    dom.victoryOverlay.classList.remove('hidden');
  }

  function setupMenuShowcase() {
    clearWorld();
    state.snakeS = 0;
    state.laneOffset = 0;
    state.snakeJumpY = 0;
    state.curveSeed = state.selectedStage * 1.73;
    for (let s = -16; s <= 96; s += SEGMENT_LEN) {
      createTrackSegment(s, false);
    }
    buildSnake();
    snakeHeadMesh.position.set(0, 0.56, 0);
    for (let i = 0; i < 8; i++) {
      if (snakeBodyMeshes[i]) {
        snakeBodyMeshes[i].visible = true;
        snakeBodyMeshes[i].position.set(Math.sin(i * 0.6) * 0.15, 0.48, (i + 1) * 0.85);
      }
    }
  }

  function returnToMenu() {
    state.phase = 'menu';
    CG.gameplayStop();
    setupMenuShowcase();
    dom.hud.classList.add('hidden');
    dom.powerBadge.classList.add('hidden');
    dom.toastBanner.classList.add('hidden');
    dom.tutorialHint.classList.add('hidden');
    dom.boostersHud.classList.add('hidden');
    if (laneGuideMesh) laneGuideMesh.visible = false;
    dom.pauseOverlay.classList.add('hidden');
    dom.gameoverOverlay.classList.add('hidden');
    dom.victoryOverlay.classList.add('hidden');
    dom.menuOverlay.classList.remove('hidden');
    refreshMenuUI();
  }

  // =========================================================================
  // UI SYNCHRONIZATION
  // =========================================================================
  function updateMuteIcons() {
    const m = Sound.muted;
    dom.iconSoundOn.classList.toggle('hidden', m);
    dom.iconSoundOff.classList.toggle('hidden', !m);
    if (dom.menuIconSoundOn && dom.menuIconSoundOff) {
      dom.menuIconSoundOn.classList.toggle('hidden', m);
      dom.menuIconSoundOff.classList.toggle('hidden', !m);
    }
  }

  function refreshMenuUI() {
    dom.menuBestScore.textContent = saveData.bestScore;
    dom.menuGems.textContent = saveData.gems;
    dom.skinsGems.textContent = saveData.gems;

    dom.modeStagesBtn.classList.toggle('active', state.mode === 'stages');
    dom.modeEndlessBtn.classList.toggle('active', state.mode === 'endless');
    dom.stageSelector.classList.toggle('hidden', state.mode !== 'stages');

    if (state.selectedStage > saveData.unlockedStage) state.selectedStage = saveData.unlockedStage;
    dom.selectedStageLabel.textContent = `STAGE ${state.selectedStage} / ${TOTAL_STAGES}`;
    dom.btnPrevStage.disabled = state.selectedStage <= 1;
    dom.btnNextStage.disabled = state.selectedStage >= saveData.unlockedStage;
    updateMuteIcons();
  }

  function renderSkinsShop() {
    dom.skinsGems.textContent = saveData.gems;
    dom.skinsGrid.innerHTML = '';

    SKINS.forEach((skin) => {
      const unlocked = saveData.unlockedSkins.includes(skin.id);
      const selected = saveData.selectedSkin === skin.id;

      const card = document.createElement('div');
      card.className = `skin-card${selected ? ' selected' : ''}`;

      const swatch = document.createElement('div');
      swatch.className = 'skin-swatch';
      swatch.style.background = skin.swatch;

      const name = document.createElement('div');
      name.className = 'skin-name';
      name.textContent = skin.name;

      const btn = document.createElement('button');
      btn.type = 'button';

      if (selected) {
        btn.className = 'skin-btn selected';
        btn.textContent = 'SELECTED';
      } else if (unlocked) {
        btn.className = 'skin-btn select';
        btn.textContent = 'SELECT';
        btn.addEventListener('click', () => {
          saveData.selectedSkin = skin.id;
          CG.saveData(saveData);
          buildSnake();
          renderSkinsShop();
        });
      } else if (saveData.gems >= skin.price) {
        btn.className = 'skin-btn buy';
        btn.textContent = `UNLOCK ${skin.price}`;
        btn.addEventListener('click', () => {
          saveData.gems -= skin.price;
          saveData.unlockedSkins.push(skin.id);
          saveData.selectedSkin = skin.id;
          CG.saveData(saveData);
          Sound.playOverdrive();
          buildSnake();
          renderSkinsShop();
          refreshMenuUI();
        });
      } else {
        btn.className = 'skin-btn locked';
        btn.textContent = `${skin.price} GEMS`;
      }

      card.append(swatch, name, btn);
      dom.skinsGrid.appendChild(card);
    });
  }

  function updateHUD() {
    dom.hudScore.textContent = Math.floor(state.score);
    dom.hudGems.textContent = saveData.gems + state.runGems;
    dom.powerText.textContent = state.snakePower;
    dom.powerBadge.classList.toggle('overdrive', state.overdriveTimer > 0);

    if (state.mode === 'stages') {
      dom.hudModeLabel.textContent = `STAGE ${state.selectedStage}`;
      dom.stageProgressWrap.classList.remove('hidden');
      const pct = Math.min(100, Math.max(0, (state.snakeS / state.stageLength) * 100));
      dom.stageProgressFill.style.width = `${pct.toFixed(1)}%`;
    } else {
      dom.hudModeLabel.textContent = 'ENDLESS';
      dom.stageProgressWrap.classList.add('hidden');
    }

    for (let i = 0; i < 3; i++) {
      const slot = dom.comboSlots[i];
      const entry = state.comboColors[i];
      if (entry) {
        slot.classList.add('filled');
        slot.style.backgroundColor = entry.css;
        slot.style.color = entry.css;
      } else {
        slot.classList.remove('filled');
        slot.style.backgroundColor = '';
        slot.style.color = '';
      }
    }

    const mult = (state.frenzyTimer > 0 ? 2 : 1) * (state.wallBreakStreak >= 2 ? Math.min(3, state.wallBreakStreak) : 1);
    dom.hudMult.classList.toggle('hidden', mult <= 1);
    if (mult > 1) dom.hudMult.textContent = `x${mult}`;

    const pills = [];
    if (state.magnetTimer > 0) {
      pills.push(
        `<div class="booster-pill magnet"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 4v6a6 6 0 0 0 12 0V4"/><path d="M6 8h3M15 8h3"/></svg><span>MAGNET ${Math.ceil(state.magnetTimer)}s</span></div>`
      );
    }
    if (state.hasShield) {
      pills.push(
        `<div class="booster-pill shield"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"/></svg><span>SHIELD</span></div>`
      );
    }
    if (state.frenzyTimer > 0) {
      pills.push(
        `<div class="booster-pill frenzy"><svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12,2 15,9 22,9.5 16.5,14.5 18.2,21.5 12,17.8 5.8,21.5 7.5,14.5 2,9.5 9,9"/></svg><span>2X FRENZY ${Math.ceil(state.frenzyTimer)}s</span></div>`
      );
    }
    dom.boostersHud.innerHTML = pills.join('');

    const inOverdrive = state.overdriveTimer > 0;
    dom.prismComboCard.classList.toggle('active-overdrive', inOverdrive);
    dom.overdriveBarWrap.classList.toggle('hidden', !inOverdrive);
    if (inOverdrive) {
      dom.overdriveBarFill.style.width = `${Math.max(0, (state.overdriveTimer / 5) * 100)}%`;
    }

    // Live contextual Stage 1 onboarding hints (hide briefly while toast banner is showing)
    if (
      state.phase === 'playing' &&
      state.mode === 'stages' &&
      state.selectedStage === 1 &&
      state.snakeS < 190 &&
      dom.toastBanner.classList.contains('hidden')
    ) {
      let hintMsg = '';
      if (state.snakeS < 42 && !state.tutorialHasSteered) {
        hintMsg = 'SWIPE, TAP SIDES, OR PRESS ARROWS TO SWITCH LANES';
      } else if (state.snakeS < 105) {
        hintMsg = 'ORBS GROW YOUR PWR  •  MATCH 3 COLORS FOR OVERDRIVE!';
      } else {
        hintMsg = 'HIT GREEN BLOCKS (< YOUR PWR)  •  DODGE RED BLOCKS!';
      }
      dom.tutorialHintText.textContent = hintMsg;
      dom.tutorialHint.classList.remove('hidden');
    } else {
      dom.tutorialHint.classList.add('hidden');
    }
  }

  // =========================================================================
  // MAIN SIMULATION LOOP (CURVED SPACE)
  // =========================================================================
  const keys = { left: false, right: false };
  let pointerActive = false;
  let lastPointerX = 0;
  let pointerDownX = 0;
  let pointerMoved = false;

  function updatePhysics(rawDt) {
    state.elapsedTime += rawDt;

    let timeScale = 1;
    if (state.hitstopTimer > 0) {
      state.hitstopTimer = Math.max(0, state.hitstopTimer - rawDt);
      timeScale = 0.22;
    }
    const dt = rawDt * timeScale;

    if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - rawDt);
    if (state.overdriveTimer > 0) {
      state.overdriveTimer = Math.max(0, state.overdriveTimer - rawDt);
      if (state.overdriveTimer === 0) dom.toastBanner.classList.add('hidden');
    }
    if (state.magnetTimer > 0) state.magnetTimer = Math.max(0, state.magnetTimer - rawDt);
    if (state.frenzyTimer > 0) state.frenzyTimer = Math.max(0, state.frenzyTimer - rawDt);
    if (state.jumpGraceTimer > 0) state.jumpGraceTimer = Math.max(0, state.jumpGraceTimer - rawDt);
    if (state.wallStreakTimer > 0) {
      state.wallStreakTimer = Math.max(0, state.wallStreakTimer - rawDt);
      if (state.wallStreakTimer === 0) state.wallBreakStreak = 0;
    }
    if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - rawDt);
    if (state.chipCooldown > 0) state.chipCooldown = Math.max(0, state.chipCooldown - rawDt);
    if (state.chipPopupCooldown > 0) state.chipPopupCooldown = Math.max(0, state.chipPopupCooldown - rawDt);
    if (state.keyStepCooldown > 0) state.keyStepCooldown = Math.max(0, state.keyStepCooldown - rawDt);

    if ((keys.left || keys.right) && state.keyStepCooldown <= 0) {
      if (keys.left && !keys.right) stepLane(-1);
      else if (keys.right && !keys.left) stepLane(1);
      state.keyStepCooldown = 0.15;
    }

    state.targetLaneOffset = Math.max(-PLAYABLE_HALF_X, Math.min(PLAYABLE_HALF_X, state.targetLaneOffset));
    state.laneOffset += (state.targetLaneOffset - state.laneOffset) * Math.min(1, dt * 18);

    let forwardSpeed = state.baseSpeed;
    if (state.mode === 'stages') {
      forwardSpeed += (state.snakeS / Math.max(1, state.stageLength)) * 2.5;
    } else {
      forwardSpeed += Math.min(11, state.snakeS * 0.009);
    }
    if (state.boostTimer > 0) forwardSpeed *= 1.38;
    if (state.overdriveTimer > 0) forwardSpeed *= 1.42;

    const scoreMult = (state.frenzyTimer > 0 ? 2 : 1) * (state.wallBreakStreak >= 2 ? Math.min(3, state.wallBreakStreak) : 1);

    // Single-lane block collision in track space (never hits two side-by-side blocks at once)
    let blockedForward = false;
    let closestBlock = null;
    let closestDist = Infinity;
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (b.broken) continue;

      const dx = Math.abs(state.laneOffset - b.laneX);
      const ds = Math.abs(state.snakeS - b.s);
      if (dx < b.halfW + 0.08 && ds < b.halfD + 0.48 && state.snakeJumpY < 1.6 && dx < closestDist) {
        closestDist = dx;
        closestBlock = b;
      }
    }

    if (closestBlock) {
      const b = closestBlock;
      const wx = trackCenterX(b.s) + b.laneX;
      const wy = trackCenterY(b.s) + 1;
      const wz = -b.s;

      if (state.overdriveTimer > 0) {
        b.broken = true;
        state.score += b.value * 20 * scoreMult;
        state.runGems += b.isBoss ? 5 : 1;
        state.hitstopTimer = 0.03;
        state.screenShake = 0.35;
        Sound.playBreak(b.isBoss);
        registerWallSmashCallout();
        spawnDeltaPopup(`+${b.isBoss ? 5 : 1} GEM`, 'gem');
        spawnShardExplosion(wx, wy, wz, 0xfbbf24, 20);
      } else if (state.snakePower > b.value) {
        state.snakePower -= b.value;
        b.broken = true;
        state.score += b.value * 12 * scoreMult;
        state.runGems += b.isBoss ? 4 : 1;
        state.hitstopTimer = 0.055;
        state.screenShake = b.isBoss ? 0.65 : 0.4;
        Sound.playBreak(b.isBoss);
        registerWallSmashCallout();
        spawnDeltaPopup(`-${b.value} PWR`, 'cost');
        spawnShardExplosion(wx, wy, wz, b.colorHex, b.isBoss ? 26 : 18);
      } else if (state.hasShield) {
        state.hasShield = false;
        state.invulnTimer = 0.9;
        b.broken = true;
        state.score += b.value * 10 * scoreMult;
        state.screenShake = 0.5;
        Sound.playBreak(true);
        showToast('SHIELD SAVED!', 'sweet');
        spawnShardExplosion(wx, wy, wz, 0x67e8f9, 22);
      } else {
        blockedForward = true;
        if (state.chipCooldown <= 0) {
          state.chipCooldown = 0.075;
          state.snakePower -= 1;
          b.value -= 1;
          state.score += 5 * scoreMult;
          state.screenShake = 0.16;
          if (state.chipPopupCooldown <= 0) {
            state.chipPopupCooldown = 0.22;
            spawnDeltaPopup('-1 PWR', 'cost');
          }
          spawnSparkParticle(wx, wy, wz + 0.9, b.colorHex);
          if (b.value <= 0) {
            b.broken = true;
            Sound.playBreak(b.isBoss);
            registerWallSmashCallout();
            spawnShardExplosion(wx, wy, wz, b.colorHex, 18);
          } else {
            b.mesh.material.map = getBlockTexture(b.value, b.topHex, b.botHex, b.isBoss);
            b.mesh.material.needsUpdate = true;
          }
          if (state.snakePower <= 0) {
            state.snakePower = 0;
            triggerGameOver('SHATTERED');
            return;
          }
        }
      }
    }

    if (!blockedForward) {
      const effectiveSpeed = (!state.isGrounded || state.jumpGraceTimer > 0)
        ? Math.max(forwardSpeed, 23)
        : forwardSpeed;
      state.snakeS += effectiveSpeed * dt;
      state.score += effectiveSpeed * dt * 0.8 * scoreMult;
    } else {
      state.snakeS += forwardSpeed * 0.12 * dt;
    }

    // Smoothly ride up ramp slope before launching off the top lip
    if (state.isGrounded) {
      let onRampHeight = 0;
      for (let i = 0; i < ramps.length; i++) {
        const r = ramps[i];
        if (Math.abs(state.laneOffset - r.laneX) < r.halfW && state.snakeS >= r.s - 2.6 && state.snakeS <= r.s + 1.5) {
          const tRamp = Math.min(1, Math.max(0, (state.snakeS - (r.s - 2.6)) / 2.6));
          onRampHeight = tRamp * 1.15;
          if (!r.triggered && state.snakeS >= r.s - 0.1) {
            r.triggered = true;
            state.isGrounded = false;
            state.jumpGraceTimer = 1.65;
            state.snakeJumpY = 1.15;
            state.snakeVY = 14.4;
            state.score += 40 * scoreMult;
            Sound.playJump();
          }
          break;
        }
      }
      if (state.isGrounded) {
        state.snakeJumpY = onRampHeight;
      }
    }

    // Jump & Gravity
    if (!state.isGrounded) {
      state.snakeVY -= 18.5 * dt;
      state.snakeJumpY += state.snakeVY * dt;
      if (state.snakeJumpY <= 0) {
        state.snakeJumpY = 0;
        state.snakeVY = 0;
        state.isGrounded = true;
      }
    }

    // Chasm check (never triggers while airborne or during ramp jumpGraceTimer!)
    if (state.isGrounded && state.jumpGraceTimer <= 0) {
      for (const seg of trackSegments) {
        if (seg.isChasm && state.snakeS > seg.sStart + 1.4 && state.snakeS < seg.sEnd - 1.4) {
          if (state.overdriveTimer > 0 || state.hasShield) {
            state.snakeJumpY = 0.45;
          } else {
            triggerGameOver('FELL INTO THE SKY');
            return;
          }
        }
      }
    } else if (state.jumpGraceTimer > 0) {
      // Safety sky-glide if touching chasm edge near end of jump
      for (const seg of trackSegments) {
        if (seg.isChasm && state.snakeS >= seg.sStart && state.snakeS <= seg.sEnd && state.snakeJumpY < 0.35) {
          state.snakeJumpY = 0.35;
        }
      }
    }

    // Magnet attraction & Collect Orbs
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      if (o.collected) continue;

      if (state.magnetTimer > 0) {
        const dsMag = o.s - state.snakeS;
        if (dsMag > -2 && dsMag < 14) {
          o.laneX += (state.laneOffset - o.laneX) * Math.min(1, dt * 9);
          o.s += (state.snakeS - o.s) * Math.min(1, dt * 6);
          o.group.position.set(trackCenterX(o.s) + o.laneX, trackCenterY(o.s) + o.yOffset, -o.s);
        }
      }

      const dx = state.laneOffset - o.laneX;
      const ds = state.snakeS - o.s;
      const dy = Math.abs((state.snakeJumpY + 0.6) - o.yOffset);
      if (dx * dx + ds * ds < 1.65 * 1.65 && dy < 2.4) {
        o.collected = true;
        const gained = o.value * (state.frenzyTimer > 0 ? 2 : 1);
        state.snakePower += gained;
        state.runGems += state.frenzyTimer > 0 ? 2 : 1;
        state.score += gained * 15 * scoreMult;
        state.gemComboStreak = (state.gemComboStreak + 1) % 9;
        Sound.playGem(state.gemComboStreak);
        spawnDeltaPopup(`+${gained} PWR`, 'gain');
        spawnShardExplosion(trackCenterX(o.s) + o.laneX, trackCenterY(o.s) + o.yOffset, -o.s, o.colorDef.hex, 8);

        if (state.overdriveTimer <= 0) {
          state.comboColors.push(o.colorDef);
          if (state.comboColors.length > 3) state.comboColors.shift();
          if (
            state.comboColors.length === 3 &&
            state.comboColors[0].id === state.comboColors[1].id &&
            state.comboColors[1].id === state.comboColors[2].id
          ) {
            triggerOverdrive();
          }
        }
      }
    }

    // Collect Chic Candy-Crush Powerups
    for (let i = 0; i < powerups.length; i++) {
      const pu = powerups[i];
      if (pu.collected) continue;
      const dx = state.laneOffset - pu.laneX;
      const ds = state.snakeS - pu.s;
      if (dx * dx + ds * ds < 1.65 * 1.65 && state.snakeJumpY < 2.2) {
        pu.collected = true;
        state.score += 120 * scoreMult;
        if (pu.kind === 'magnet') {
          state.magnetTimer = 7.5;
          Sound.playBoost();
          showToast('PRISM MAGNET!', 'sweet');
        } else if (pu.kind === 'colorbomb') {
          triggerColorBomb(state.snakeS);
        } else if (pu.kind === 'shield') {
          state.hasShield = true;
          Sound.playBoost();
          showToast('DIAMOND SHIELD!', 'sweet');
        } else {
          state.frenzyTimer = 8.5;
          Sound.playOverdrive();
          showToast('SUGAR FRENZY x2!', 'overdrive');
        }
      }
    }

    // Boost Portals
    for (let i = 0; i < portals.length; i++) {
      const p = portals[i];
      if (p.triggered) continue;
      const dx = state.laneOffset - p.laneX;
      const ds = state.snakeS - p.s;
      if (dx * dx + ds * ds < p.radius * p.radius) {
        p.triggered = true;
        state.boostTimer = 2.4;
        state.score += 60;
        Sound.playBoost();
        spawnShardExplosion(trackCenterX(p.s) + p.laneX, trackCenterY(p.s) + 1.3, -p.s, 0x22d3ee, 14);
      }
    }

    // Rotating Laser Barriers
    for (let i = 0; i < lasers.length; i++) {
      const l = lasers[i];
      l.angle += l.speed * dt;
      l.beam.rotation.y = l.angle;

      if (state.invulnTimer > 0 || state.snakeJumpY > 0.9) continue;

      const dx = state.laneOffset - l.laneX;
      const dz = -state.snakeS - -l.s;
      if (dx * dx + dz * dz < l.halfLen * l.halfLen) {
        const dirX = Math.cos(l.angle);
        const dirZ = -Math.sin(l.angle);
        const perp = Math.abs(dx * -dirZ + dz * dirX);
        if (perp < 0.55) {
          if (state.overdriveTimer > 0) {
            state.score += 80;
          } else if (state.hasShield) {
            state.hasShield = false;
            state.invulnTimer = 1.0;
            Sound.playBreak(false);
            showToast('SHIELD SAVED!', 'sweet');
          } else {
            state.snakePower = Math.max(1, state.snakePower - 2);
            state.invulnTimer = 0.85;
            state.screenShake = 0.4;
            Sound.playCrash();
            spawnShardExplosion(
              trackCenterX(state.snakeS) + state.laneOffset,
              trackCenterY(state.snakeS) + 0.8,
              -state.snakeS,
              0xf43f5e,
              12
            );
          }
        }
      }
    }

    if (state.mode === 'stages' && state.snakeS >= state.stageLength) {
      completeStage();
      return;
    }

    // Record world-space path breadcrumb for curved articulated body
    const wx = trackCenterX(state.snakeS) + state.laneOffset;
    const wy = trackCenterY(state.snakeS) + state.snakeJumpY;
    const wz = -state.snakeS;

    pathHistory.unshift({ x: wx, y: wy, z: wz });
    if (pathHistory.length > 140) pathHistory.pop();

    if (Math.random() < 0.65) {
      const skin = getCurrentSkin();
      const sparkColor = state.overdriveTimer > 0 ? 0xfbbf24 : skin.color;
      spawnSparkParticle(wx, wy + 0.4, wz + 0.6, sparkColor);
    }

    streamWorldAhead();
    syncBlockColorsWithPower();
    updateHUD();
  }

  function updateVisuals(dt) {
    const t = state.elapsedTime;
    const skin = getCurrentSkin();
    const inOverdrive = state.overdriveTimer > 0;

    const headWorldX = trackCenterX(state.snakeS) + state.laneOffset;
    const headWorldY = trackCenterY(state.snakeS) + state.snakeJumpY;
    const headWorldZ = -state.snakeS;

    const bob = Math.sin(t * 10) * 0.06;
    snakeHeadMesh.position.set(headWorldX, 0.56 + headWorldY + bob, headWorldZ);
    snakeHeadMesh.rotation.y = trackYaw(state.snakeS);
    snakeHeadMesh.rotation.z = -(state.targetLaneOffset - state.laneOffset) * 0.14;

    if (inOverdrive) {
      snakeHeadMesh.material.color.setHex(0xfde047);
      snakeHeadMesh.material.emissive.setHex(0xf59e0b);
      snakeHeadMesh.material.emissiveIntensity = 0.9;
      snakeLight.color.setHex(0xfbbf24);
    } else if (skin.rainbow) {
      const h = (t * 0.5) % 1;
      snakeHeadMesh.material.color.setHSL(h, 0.9, 0.62);
      snakeHeadMesh.material.emissive.setHSL(h, 0.9, 0.4);
      snakeLight.color.setHSL(h, 0.9, 0.6);
    } else {
      snakeHeadMesh.material.color.setHex(skin.color);
      snakeHeadMesh.material.emissive.setHex(skin.emissive);
      snakeHeadMesh.material.emissiveIntensity = 0.45;
      snakeLight.color.setHex(skin.color);
    }

    const blinkHide = state.invulnTimer > 0 && Math.floor(t * 18) % 2 === 0;
    snakeHeadMesh.visible = !blinkHide;
    if (shieldBubbleMesh) {
      shieldBubbleMesh.visible = state.hasShield;
      if (state.hasShield) {
        const sPulse = 1 + Math.sin(t * 8) * 0.05;
        shieldBubbleMesh.scale.setScalar(sPulse);
      }
    }

    const activeCount = Math.min(MAX_VISUAL_BODY, Math.max(2, Math.floor(state.snakePower * 0.72)));
    for (let i = 0; i < MAX_VISUAL_BODY; i++) {
      const seg = snakeBodyMeshes[i];
      if (i >= activeCount) {
        seg.visible = false;
        continue;
      }
      seg.visible = !blinkHide;
      const sampleIdx = Math.min(pathHistory.length - 1, (i + 1) * 3);
      const pt = pathHistory[sampleIdx] || { x: headWorldX, y: headWorldY, z: headWorldZ + (i + 1) * 0.85 };
      const wave = Math.sin(t * 9.5 - i * 0.65) * 0.12;
      seg.position.set(pt.x + wave, 0.48 + pt.y + Math.cos(t * 9 - i * 0.5) * 0.05, pt.z);

      if (inOverdrive) {
        seg.material.color.setHSL(((t * 1.4 - i * 0.05) % 1 + 1) % 1, 0.95, 0.62);
        seg.material.emissive.setHex(0xd97706);
      } else if (skin.rainbow) {
        const h = ((t * 0.5 - i * 0.045) % 1 + 1) % 1;
        seg.material.color.setHSL(h, 0.9, 0.6);
        seg.material.emissive.setHSL(h, 0.85, 0.35);
      } else {
        seg.material.color.setHex(skin.color);
        seg.material.emissive.setHex(skin.emissive);
      }
    }

    snakeLight.position.set(headWorldX, headWorldY + 2.5, headWorldZ);
    dirLight.position.set(headWorldX + 16, headWorldY + 30, headWorldZ + 16);
    dirLight.target.position.set(headWorldX, headWorldY, headWorldZ - 14);

    if (laneGuideMesh && state.phase === 'playing') {
      const guideS = state.snakeS + 6.2;
      const laneCenter = LANES[state.currentLaneIndex] !== undefined ? LANES[state.currentLaneIndex] : 0;
      laneGuideMesh.visible = true;
      laneGuideMesh.position.set(trackCenterX(guideS) + laneCenter, trackCenterY(guideS) + 0.04, -guideS);
      laneGuideMesh.rotation.y = trackYaw(guideS);
      laneGuideMesh.material.color.setHex(inOverdrive ? 0xfbbf24 : 0x38bdf8);
    }

    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      o.mesh.rotation.y += dt * 2.4;
      o.mesh.position.y = Math.sin(t * 4 + o.s) * 0.12;
      o.ring.rotation.z += dt * 1.8;
    }
    for (let i = 0; i < powerups.length; i++) {
      const pu = powerups[i];
      pu.coreMesh.rotation.y += dt * 3.0;
      pu.coreMesh.rotation.x += dt * 1.4;
      pu.halo.rotation.z += dt * 2.5;
      pu.group.position.y = trackCenterY(pu.s) + 1.05 + Math.sin(t * 5 + pu.s) * 0.14;
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt;
      const p = 1 - sw.life / sw.maxLife;
      sw.mesh.scale.setScalar(1 + p * 18);
      sw.mesh.material.opacity = Math.max(0, 1 - p);
      if (sw.life <= 0) {
        entitiesGroup.remove(sw.mesh);
        shockwaves.splice(i, 1);
      }
    }
    for (let i = 0; i < portals.length; i++) {
      portals[i].field.rotation.z += dt * 3;
    }
    if (finishArch && finishArch.gem) {
      finishArch.gem.rotation.y += dt * 1.6;
    }

    for (let i = shards.length - 1; i >= 0; i--) {
      const s = shards[i];
      s.life -= dt;
      s.vy -= 24 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.mesh.rotation.x += s.rx * dt;
      s.mesh.rotation.y += s.ry * dt;
      s.mesh.scale.multiplyScalar(0.975);
      if (s.life <= 0) {
        shardsGroup.remove(s.mesh);
        shards.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.material.opacity = Math.max(0, p.life * 2);
      if (p.life <= 0) {
        particlesGroup.remove(p.mesh);
        particles.splice(i, 1);
      }
    }

    // Recycle Clouds along curved track center
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.position.x += c.userData.drift * dt;
      if (c.position.z > -state.snakeS + 28) {
        c.position.z -= 235;
        const futureS = -c.position.z;
        const side = i % 2 === 0 ? 1 : -1;
        c.position.x = trackCenterX(futureS) + side * (16 + Math.random() * 28);
        c.position.y = trackCenterY(futureS) - 8 - Math.random() * 14;
      }
    }

    // Dynamic Tilted Camera smoothly following curved & hilly ribbon (adapts for mobile portrait)
    const isPortrait = camera.aspect < 0.88;
    const camSmooth = 1 - Math.exp(-7.0 * dt);
    const camDistBack = isPortrait ? 14.8 : 12.8;
    const camHeight = isPortrait ? 13.0 : 11.4;
    const camS = state.snakeS - camDistBack;
    const lookS = state.snakeS + 14.0;

    const targetCamX = trackCenterX(camS) + state.laneOffset * 0.42;
    const targetCamY = trackCenterY(camS) + camHeight + state.snakeJumpY * 0.42;
    const targetCamZ = -camS;

    camera.position.x += (targetCamX - camera.position.x) * camSmooth;
    camera.position.y += (targetCamY - camera.position.y) * camSmooth;
    camera.position.z += (targetCamZ - camera.position.z) * camSmooth;

    if (state.screenShake > 0) {
      camera.position.x += (Math.random() - 0.5) * state.screenShake;
      camera.position.y += (Math.random() - 0.5) * state.screenShake;
      state.screenShake = Math.max(0, state.screenShake - dt * 2.6);
    }

    const baseFov = isPortrait ? 68 : 55;
    const desiredFov =
      baseFov +
      (state.boostTimer > 0 ? 7 : 0) +
      (state.overdriveTimer > 0 ? 9 : 0) +
      (state.mode === 'endless' ? Math.min(5, state.snakeS * 0.005) : 0);

    if (Math.abs(camera.fov - desiredFov) > 0.05) {
      camera.fov += (desiredFov - camera.fov) * Math.min(1, dt * 6);
      camera.updateProjectionMatrix();
    }

    camera.lookAt(
      trackCenterX(lookS) + state.laneOffset * 0.25,
      trackCenterY(lookS) + 0.9 + state.snakeJumpY * 0.22,
      -lookS
    );

    if (state.phase === 'playing') {
      const proj = snakeHeadMesh.position.clone();
      proj.y += 1.35;
      proj.project(camera);
      const sx = (proj.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-proj.y * 0.5 + 0.5) * window.innerHeight;
      dom.powerBadge.style.left = `${sx}px`;
      dom.powerBadge.style.top = `${sy}px`;
    }
  }

  let lastFrameTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    if (state.phase === 'playing') {
      updatePhysics(dt);
      updateVisuals(dt);
    } else {
      state.elapsedTime += dt;
      if (snakeHeadMesh) snakeHeadMesh.position.y = 0.56 + Math.sin(state.elapsedTime * 3) * 0.08;
      camera.position.set(Math.sin(state.elapsedTime * 0.35) * 1.8, 10.8, 11.5);
      camera.lookAt(trackCenterX(18) * 0.25, 0.8, -14);
    }

    renderer.render(scene, camera);
  }

  // =========================================================================
  // INPUT & EVENT LISTENERS
  // =========================================================================
  function bindEvents() {
    window.addEventListener('resize', () => {
      if (!camera || !renderer) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('keydown', (e) => {
      Sound.init();
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (!e.repeat && state.phase === 'playing') {
          stepLane(-1);
          state.keyStepCooldown = 0.17;
        }
        keys.left = true;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        if (!e.repeat && state.phase === 'playing') {
          stepLane(1);
          state.keyStepCooldown = 0.17;
        }
        keys.right = true;
      }
      if (e.key === 'Escape' && state.phase === 'playing') pauseGame();
    });

    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    });

    dom.canvas.addEventListener('pointerdown', (e) => {
      Sound.init();
      pointerActive = true;
      lastPointerX = e.clientX;
      pointerDownX = e.clientX;
      pointerMoved = false;
    });

    window.addEventListener('pointermove', (e) => {
      if (state.phase !== 'playing' || !pointerActive) return;
      const dx = e.clientX - lastPointerX;
      lastPointerX = e.clientX;
      if (Math.abs(e.clientX - pointerDownX) > 10) {
        pointerMoved = true;
        state.tutorialHasSteered = true;
      }
      const mult = e.pointerType === 'touch' ? 1.85 : 1.5;
      const worldDelta = (dx / Math.max(300, window.innerWidth)) * (TRACK_WIDTH * mult);
      state.targetLaneOffset = Math.max(
        -PLAYABLE_HALF_X,
        Math.min(PLAYABLE_HALF_X, state.targetLaneOffset + worldDelta)
      );
      state.currentLaneIndex = nearestLaneIndex(state.targetLaneOffset);
    });

    const releasePointer = (e) => {
      if (!pointerActive) return;
      pointerActive = false;
      if (state.phase !== 'playing') return;
      if (!pointerMoved && e && typeof e.clientX === 'number') {
        stepLane(e.clientX < window.innerWidth * 0.5 ? -1 : 1);
      } else {
        state.currentLaneIndex = nearestLaneIndex(state.targetLaneOffset);
        state.targetLaneOffset = LANES[state.currentLaneIndex];
      }
    };

    window.addEventListener('pointerup', releasePointer);
    window.addEventListener('pointercancel', () => {
      pointerActive = false;
    });

    const toggleMute = () => {
      Sound.init();
      Sound.setMuted(!Sound.muted);
      saveData.muted = Sound.muted;
      CG.saveData(saveData);
      updateMuteIcons();
    };
    dom.btnMute.addEventListener('click', toggleMute);
    dom.btnMenuMute.addEventListener('click', toggleMute);

    const pauseGame = () => {
      if (state.phase !== 'playing') return;
      state.phase = 'paused';
      CG.gameplayStop();
      dom.pauseOverlay.classList.remove('hidden');
    };
    dom.btnPause.addEventListener('click', pauseGame);

    dom.btnResume.addEventListener('click', () => {
      if (state.phase !== 'paused') return;
      state.phase = 'playing';
      dom.pauseOverlay.classList.add('hidden');
      CG.gameplayStart();
    });

    dom.btnPauseRestart.addEventListener('click', () => CG.requestMidgameAd(() => startRun(false)));
    dom.btnPauseMenu.addEventListener('click', returnToMenu);

    dom.modeStagesBtn.addEventListener('click', () => {
      state.mode = 'stages';
      refreshMenuUI();
    });
    dom.modeEndlessBtn.addEventListener('click', () => {
      state.mode = 'endless';
      refreshMenuUI();
    });

    dom.btnPrevStage.addEventListener('click', () => {
      if (state.selectedStage > 1) {
        state.selectedStage -= 1;
        refreshMenuUI();
      }
    });
    dom.btnNextStage.addEventListener('click', () => {
      if (state.selectedStage < saveData.unlockedStage) {
        state.selectedStage += 1;
        refreshMenuUI();
      }
    });

    const openHowTo = (source) => {
      state.howToSource = source;
      if (source === 'pause') {
        dom.pauseOverlay.classList.add('hidden');
      }
      const ctaSpan = dom.btnHowtoStart.querySelector('span');
      if (ctaSpan) {
        ctaSpan.textContent = source === 'pause'
          ? 'BACK TO PAUSE'
          : (source === 'menu' ? 'GOT IT!' : "GOT IT, LET'S PLAY!");
      }
      dom.howtoOverlay.classList.remove('hidden');
    };

    const closeHowTo = (shouldStartIfFirstPlay) => {
      dom.howtoOverlay.classList.add('hidden');
      if (state.howToSource === 'first-play') {
        saveData.tutorialSeen = true;
        CG.saveData(saveData);
        if (shouldStartIfFirstPlay) {
          startRun(false);
        }
      } else if (state.howToSource === 'pause' && state.phase === 'paused') {
        dom.pauseOverlay.classList.remove('hidden');
      }
    };

    dom.btnMenuHelp.addEventListener('click', () => openHowTo('menu'));
    dom.btnPauseHowto.addEventListener('click', () => openHowTo('pause'));
    dom.btnCloseHowto.addEventListener('click', () => closeHowTo(false));
    dom.btnHowtoStart.addEventListener('click', () => closeHowTo(true));

    dom.btnPlay.addEventListener('click', () => {
      if (!saveData.tutorialSeen) {
        openHowTo('first-play');
      } else {
        startRun(false);
      }
    });
    dom.btnSkins.addEventListener('click', () => {
      renderSkinsShop();
      dom.skinsOverlay.classList.remove('hidden');
    });
    dom.btnCloseSkins.addEventListener('click', () => {
      dom.skinsOverlay.classList.add('hidden');
      refreshMenuUI();
    });

    dom.btnSecondChance.addEventListener('click', () => {
      CG.requestRewardedAd(() => {
        state.secondChanceUsed = true;
        startRun(true);
      });
    });

    const handleDoubleGems = (btnEl, gemDisplayEl) => {
      if (state.gemsDoubled) return;
      CG.requestRewardedAd(() => {
        state.gemsDoubled = true;
        saveData.gems += state.runGems;
        state.runGems *= 2;
        CG.saveData(saveData);
        gemDisplayEl.textContent = `+${state.runGems}`;
        btnEl.classList.add('hidden');
        Sound.playOverdrive();
      });
    };

    dom.btnGoDoubleGems.addEventListener('click', () => handleDoubleGems(dom.btnGoDoubleGems, dom.goGems));
    dom.btnVicDoubleGems.addEventListener('click', () => handleDoubleGems(dom.btnVicDoubleGems, dom.vicGems));

    dom.btnRetry.addEventListener('click', () => CG.requestMidgameAd(() => startRun(false)));
    dom.btnGoMenu.addEventListener('click', returnToMenu);

    dom.btnNextStagePlay.addEventListener('click', () => {
      state.selectedStage = state.selectedStage < TOTAL_STAGES ? state.selectedStage + 1 : 1;
      CG.requestMidgameAd(() => startRun(false));
    });
    dom.btnVicMenu.addEventListener('click', returnToMenu);
  }

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  async function boot() {
    await CG.init();
    CG.loadingStart();

    saveData = await CG.loadData();
    Sound.setMuted(saveData.muted);
    state.selectedStage = saveData.unlockedStage || 1;

    initThree();
    setupMenuShowcase();
    bindEvents();
    refreshMenuUI();

    CG.loadingStop();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
        reg.update().catch(() => {});
      }).catch(() => {});
    }
    requestAnimationFrame(animate);
  }

  boot();
})();

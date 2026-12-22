/* 冬至 · 灶边听雪。音色、乐谱和厨房拟音均在本地合成。 */
(() => {
  'use strict';

  const TAU = 2 * Math.PI, SR = 24000, D4 = 293.6648;
  const between = (a, b) => a + Math.random() * (b - a);
  const pitch = n => Math.pow(2, n / 12);
  let ctx, main, musicBus, fx, noise, pipeWave;
  let enabled = true, music = true, hidden = document.hidden, failed = false;
  let requested = null, running = null, clock = null, bar = 0, nextBar = 0;
  const samples = Object.create(null), last = Object.create(null), queue = [];

  function gain(output, volume) {
    const node = ctx.createGain();
    node.gain.value = volume;
    node.connect(output);
    return node;
  }

  function fade(node, value, speed = .025) {
    const now = ctx.currentTime;
    node.gain.cancelScheduledValues(now);
    node.gain.setTargetAtTime(value, now, speed);
  }

  function pan(bus, x) {
    if (!x || !ctx.createStereoPanner) return bus;
    const p = ctx.createStereoPanner();
    p.pan.value = x;
    p.connect(bus);
    return p;
  }

  // Short wooden room: a few early reflections, then diffuse, darkening air.
  function room() {
    if (!ctx.createConvolver) return;
    const rate = ctx.sampleRate, ir = ctx.createBuffer(2, Math.floor(rate * 1.8), rate);
    for (let c = 0; c < 2; c++) {
      const a = ir.getChannelData(c);
      let air = 0;
      for (let i = 0; i < a.length; ++i) {
        const t = i / rate;
        air += (between(-1, 1) - air) * .55 / (1 + t * 3);
        a[i] = air * Math.min(1, t * 23) * Math.exp(-3.75 * t) * .035 * Math.sqrt(44100 / rate);
      }
      a[Math.floor(rate * (.027 + .009 * c))] += .43;
      a[Math.floor(rate * (.068 - .012 * c))] += .26;
    }
    const reverb = ctx.createConvolver();
    reverb.normalize = false;
    reverb.buffer = ir;
    musicBus.connect(reverb);
    reverb.connect(gain(main, .31));
  }

  // Bake a bank of damped string / wood / porcelain modes just once. Upper
  // partials decay sooner and stretch slightly instead of sounding like a saw.
  function instrument(name, root, duration, modes, attack, pick) {
    const buffer = ctx.createBuffer(1, Math.ceil(SR * duration), SR);
    const a = buffer.getChannelData(0);
    for (const [ratio, level, decay] of modes) {
      const w = TAU * root * ratio / SR, r = Math.exp(-1 / (decay * SR));
      const k = 2 * Math.cos(w) * r;
      let prev = -level * Math.sin(w) / r, y = 0;
      for (let i = 0; i < a.length; ++i) {
        a[i] += y;
        const z = k * y - r * r * prev;
        prev = y; y = z;
      }
    }
    let top = 0, grain = 0;
    for (let i = 0; i < a.length; ++i) {
      grain += .55 * (between(-1, 1) - grain);
      if (i < 1050) a[i] += grain * pick * (1 - i / 1050) ** 4;
      a[i] *= Math.min(1, i / (attack * SR), (a.length - 1 - i) / (SR * .12));
      top = Math.max(top, Math.abs(a[i]));
    }
    for (let i = 0; i < a.length; ++i) a[i] /= top;
    samples[name] = { buffer, root };
  }

  function build() {
    main = gain(ctx.destination, 0);
    musicBus = gain(main, 0);
    fx = gain(main, 1);
    room();
    noise = ctx.createBuffer(1, SR * 3, SR);
    const a = noise.getChannelData(0);
    for (let i = 0; i < a.length; ++i) a[i] = between(-1, 1);
    instrument('zheng', D4, 3.4, [
      [1, 1, .77], [1.003, .29, .62], [2.001, .51, .42], [3.004, .26, .28],
      [4.012, .17, .14], [5.025, .082, .092], [7.058, .053, .055], [9.1, .03, .032]
    ], .005, .32);
    instrument('wood', D4, 1.75, [[1, 1, .36], [2, .13, .15], [3.97, .15, .08], [9.16, .044, .035]], .009, .12);
    instrument('bell', D4 * 2, 2.9, [[1, 1, .56], [1.004, .36, .62], [2.01, .18, .32], [3.98, .075, .19], [5.37, .032, .09]], .012, .03);
    pipeWave = ctx.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, .23, .11, .032, .027]));
  }

  function note(kind, n, t, level, x, bus = musicBus, bend = 0) {
    const sample = samples[kind], src = ctx.createBufferSource();
    src.buffer = sample.buffer;
    const rate = D4 * pitch(n) / sample.root;
    src.playbackRate.setValueAtTime(rate * pitch(bend), t);
    if (bend) src.playbackRate.exponentialRampToValueAtTime(rate, t + .088);
    src.connect(gain(pan(bus, x), level));
    src.start(t);
  }

  // Shared envelopes for the short impacts, friction, breath and droplets.
  function envelope(bus, t, len, level, attack, sustain = 0) {
    const out = gain(bus, 0), g = out.gain;
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(level, t + attack);
    if (sustain) g.linearRampToValueAtTime(level * .85, t + sustain);
    g.exponentialRampToValueAtTime(.00004, t + len);
    g.linearRampToValueAtTime(0, t + len + .006);
    return out;
  }

  function hit(t, from, to, len, level, attack = .004) {
    const s = ctx.createOscillator();
    s.frequency.setValueAtTime(from, t);
    s.frequency.exponentialRampToValueAtTime(to, t + len * .68);
    s.connect(envelope(fx, t, len, level, attack));
    s.start(t); s.stop(t + len + .01);
  }

  function brush(t, center, end, len, level, attack, q = .72, bus = fx, sustain = 0) {
    const s = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    s.buffer = noise;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(center, t);
    filter.frequency.exponentialRampToValueAtTime(end, t + len * .8);
    filter.Q.value = q;
    s.connect(filter); filter.connect(envelope(bus, t, len, level, attack, sustain));
    s.start(t, between(0, Math.max(0, 2.95 - len)), len + .01);
  }

  function flute(n, t, len, level) {
    const s = ctx.createOscillator(), vib = ctx.createOscillator(), depth = ctx.createGain();
    s.setPeriodicWave(pipeWave);
    s.frequency.value = D4 * pitch(n);
    s.detune.setValueAtTime(-22, t);
    s.detune.linearRampToValueAtTime(1.8, t + .115);
    s.detune.linearRampToValueAtTime(-7, t + len);
    vib.frequency.value = between(4.42, 4.91);
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(8, t + Math.min(.57, len));
    vib.connect(depth); depth.connect(s.detune);
    const out = pan(musicBus, .17), voice = gain(out, 0);
    voice.gain.setValueAtTime(0, t);
    voice.gain.linearRampToValueAtTime(level, t + .115);
    voice.gain.linearRampToValueAtTime(level * .75, t + len * .74);
    voice.gain.linearRampToValueAtTime(0, t + len + .105);
    brush(t, 1700, 820, len + .12, level * .16, .065, 1, out, len * .7);
    s.connect(voice);
    for (const osc of [s, vib]) { osc.start(t); osc.stop(t + len + .12); }
  }

  // 《灶边听雪》 1 = D, 4/4. Eight eighth-note spaces per bar; a b c are
  // upper 1 2 3, S L lower 5 6. The last column is a dizi line (slot, tone,
  // length); silence and held notes leave space for actions in the kitchen.
  const scale = { S: -5, L: -3, 1: 0, 2: 2, 3: 4, 5: 7, 6: 9, a: 12, b: 14, c: 16 };
  const chords = {
    D: [-12, -5, 4, 7], B: [-15, -8, 0, 4], G: [-19, -12, -3, 2],
    A: [-17, -10, -5, 2], E: [-10, -3, 2, 7], F: [-8, -1, 4, 9]
  };
  const song = [
    ['D', '3..256..'], ['B', '5...3.2.'], ['G', '1.2.3.65'], ['A', '2.....12'],
    ['D', '3..56.a.'], ['F', '6.5.3...'], ['G', '2.1L..2.'], ['D', '1.......'],
    ['B', '......35', [[0,'6',3],[3,'5',2.4]]], ['G', '2.......', [[1,'3',2],[3,'2',3.6]]],
    ['D', '1.....23', [[0,'3',2],[2,'5',3.5]]], ['A', '5..32...', [[0,'2',4]]],
    ['G', 'L.1....2', [[1,'6',3],[4,'a',2.6]]], ['B', '3....65.', [[0,'b',2],[2,'a',2.7]]],
    ['E', '.2.356..', [[0,'5',3.5]]], ['A', '5.......', [[0,'2',5.4]]],
    ['D', 'a..bab5.'], ['B', '6.5.3..5'], ['G', '6.a.6.5.'], ['D', '3.....23'],
    ['E', '5.6ab...'], ['B', 'a..653..'], ['G', '2.3.1.L.'], ['A', 'S.....12'],
    ['D', '3..256..', [[0,'1',4]]], ['B', '5...3.2.', [[0,'6',3.5]]],
    ['G', '1.23..65', [[0,'3',2],[2,'2',2.5]]], ['A', '2.......', [[0,'5',4.9]]],
    ['G', '6..5a.6.'], ['D', '5.3.2..1'], ['A', 'L.12..S.'], ['D', '1.......']
  ];

  function writeBar() {
    const i = bar, [chord, melody, wind] = song[i], voicing = chords[chord];
    const pace = i >= 16 && i < 24 ? 84 : 79;
    const unit = 30 / pace * (i % 8 === 7 ? 1.085 : 1) * (i === 31 ? 1.14 : 1);
    const at = slot => nextBar + slot * unit + (slot % 2 ? .018 : 0) + between(0, .012);
    function add(kind, n, slot, level, x, bend = 0) {
      queue.push({ kind, n, t: at(slot), level: level * between(.93, 1.05), x, bend });
    }
    add('wood', voicing[0], 0, .094, -.23);
    add('zheng', voicing[1], i % 4 === 2 ? 1 : 2, .061, -.32);
    if (i % 8 !== 7) {
      add('wood', voicing[2], 4, .057, .24);
      if (i % 4 === 1 || wind) add('zheng', voicing[3], 5.47, .043, -.28);
    }
    if ([0, 7, 12, 16, 23, 28, 31].includes(i)) add('bell', voicing[2] + 12, 1.53, .044, .4);
    if (wind) for (const [slot, key, beats] of wind) {
      queue.push({ kind: 'flute', n: scale[key], t: at(slot), len: beats * unit - .055, level: .075 });
    }
    for (let j = 0; j < melody.length; ++j) {
      const n = scale[melody[j]];
      if (n == null) continue;
      const accent = j === 0 ? 1.1 : j % 2 ? .78 : .97;
      const kind = i >= 16 && i < 20 ? 'wood' : 'zheng';
      const slide = kind === 'zheng' && melody[j] === '6' && j > 0;
      if (slide && i % 4 === 0) add('zheng', n - 2, j - .19, .065, .08);
      add(kind, n, j, accent * (wind ? .089 : .14), .06, slide ? -.66 : .08);
    }
    queue.sort((a, b) => a.t - b.t);
    nextBar += 8 * unit;
    bar = (i + 1) % song.length;
  }

  function schedule() {
    const now = ctx.currentTime;
    // Do not play a burst of overdue notes after a stalled frame.
    if (nextBar < now - .1) { queue.length = 0; nextBar = now + .06; }
    if (nextBar < now + .3) writeBar();
    while (queue.length && queue[0].t < now + .3) {
      const v = queue.shift();
      if (v.t < now - .045) continue;
      if (v.kind === 'flute') flute(v.n, v.t, v.len, v.level);
      else note(v.kind, v.n, v.t, v.level, v.x, musicBus, v.bend);
    }
  }

  // Render each long texture only on first use. The overlap at the seam is
  // equal-power; no per-frame work or intervals are needed while pouring.
  function texture(name) {
    if (samples[name]) return samples[name];
    const flour = name === 'flour', boil = name === 'boil';
    const count = Math.floor(SR * (flour ? 4.3 : 6.7)), overlap = SR * .2;
    const data = new Float32Array(count + overlap);
    let low = 0, mid = 0, drift = 0;
    for (let i = 0; i < data.length; ++i) {
      const w = between(-1, 1);
      low += .06 * (w - low);
      mid += .47 * (w - mid);
      drift += .00047 * (w - drift);
      const bed = flour ? .047 * (mid - low) + .01 * w : boil ? .078 * low + .024 * mid : .085 * mid + .065 * low;
      data[i] = bed * (1 + Math.tanh(26 * drift) * (flour ? .83 : .37));
    }
    for (let at = 0; at < data.length; at += Math.ceil(between(45, flour ? 520 : boil ? 1850 : 750))) {
      const len = Math.floor(SR * (flour ? .018 : between(.035, .16)));
      const volume = between(.015, flour ? .055 : boil ? .074 : .049);
      const frequency = boil ? between(120, 510) : between(470, 1760);
      let phase = 0;
      for (let j = 0; j < len && at + j < data.length; ++j) {
        const p = j / len;
        phase += TAU * frequency * (1 + p * .69) / SR;
        const wave = flour ? between(-1, 1) : Math.sin(phase);
        data[at + j] += volume * wave * Math.min(1, j / 34) * (1 - p) ** 4;
      }
    }
    for (let i = 0; i < overlap; ++i) {
      const theta = i * Math.PI / (2 * overlap);
      data[i] = data[i] * Math.sin(theta) + data[count + i] * Math.cos(theta);
    }
    const buffer = ctx.createBuffer(1, count, SR);
    buffer.getChannelData(0).set(data.subarray(0, count));
    samples[name] = buffer;
    return buffer;
  }

  function syncLoop() {
    const name = enabled ? requested : null;
    if (!ctx || (running ? running.name : null) === name) return;
    if (running) {
      fade(running.out, 0, .027);
      running.src.stop(ctx.currentTime + .18);
      running = null;
    }
    if (!name || hidden) return;
    const src = ctx.createBufferSource(), out = gain(fx, 0);
    src.buffer = texture(name); src.loop = true;
    src.connect(out); src.start();
    fade(out, name === 'water' ? .78 : 1, .045);
    running = { name, src, out };
  }

  function loop(name) {
    requested = ['flour', 'water', 'boil'].includes(name) ? name : null;
    syncLoop();
  }

  const spacing = { click: .046, knead: .083, chop: .045, stir: .135, roll: .145, sprinkle: .08, error: .24, finish: .8 };
  function effect(name, intensity = 1) {
    if (!ctx || !enabled || hidden || !(intensity > 0)) return;
    const t = ctx.currentTime + .006, v = Math.min(intensity, 1.55);
    if (t - last[name] < (spacing[name] || .06)) return;
    last[name] = t;
    const r = between(.93, 1.07);
    const knock = (dt, f1, f2, d, lv, attack) => hit(t + dt, f1 * r, f2 * r, d, lv * v, attack);
    const rub = (dt, f1, f2, d, lv, attack, q) => brush(t + dt, f1 * r, f2 * r, d, lv * v, attack, q);
    const play = (dt, type, n, lv, x) => note(type, n, t + dt, lv * v, x, fx);
    switch (name) {
      case 'click':
        knock(0, 670, 425, .089, .103); knock(.009, 1040, 915, .066, .035); break;
      case 'ding':
        play(0, 'wood', 7, .132, -.13); play(.116, 'bell', 12, .13, .15); break;
      case 'error':
        knock(0, 315, 252, .24, .13, .014); knock(.13, 242, 174, .31, .118, .022); break;
      case 'finish':
        [0, 4, 7, 9, 12, 16, 19, 24].forEach((n, i) => {
          play(i * .123 + (i > 4 ? .105 : 0), i < 5 ? 'zheng' : 'bell', n, .137 - .006 * i, (i - 4) * .08);
        });
        play(.61, 'wood', -5, .105, -.18); play(1, 'wood', 0, .12, .13); break;
      case 'knead':
        knock(0, 155, 58, .34, .174, .015); rub(0, 570, 185, .43, .46, .038);
        rub(.085, 1150, 430, .24, .128, .028); break;
      case 'chop':
        rub(0, 2600, 930, .119, .24, .002); knock(0, 275, 148, .144, .195, .002);
        knock(.005, 718, 630, .083, .081); knock(.021, 139, 105, .24, .09); break;
      case 'stir':
        rub(0, 620, 1680, .55, .27, .072); rub(.127, 980, 405, .45, .22, .048);
        knock(.182, 1300, 1270, .206, .031); knock(.053, 355, 606, .128, .05); break;
      case 'roll':
        rub(0, 265, 710, .69, .38, .109); rub(.098, 980, 310, .5, .14, .09);
        knock(0, 132, 118, .36, .083, .019); knock(.21, 176, 139, .21, .059); break;
      case 'fill':
        knock(0, 268, 91, .265, .162, .012); rub(0, 1130, 330, .24, .23, .014);
        knock(.039, 430, 285, .134, .082); break;
      case 'pinch':
        knock(0, 380, 610, .117, .107, .007); rub(0, 940, 490, .125, .12, .009); break;
      case 'splash': case 'scoop': {
        const lift = name === 'scoop';
        rub(0, lift ? 520 : 1760, lift ? 1560 : 450, .66, .32, lift ? .104 : .016);
        if (!lift) knock(0, 145, 65, .37, .165, .016);
        for (let i = 0; i < 7; ++i) {
          const f = between(235, 930), dt = between(0, .037) + i * (lift ? .084 : .044);
          knock(dt, f, f * 1.85, between(.09, .22), .093 - i * .009);
        }
        if (lift) knock(.205, 1550, 1510, .29, .041);
        break;
      }
      case 'tear':
        rub(0, 740, 2100, .32, .25, .057); rub(.084, 2300, 510, .19, .24, .006);
        knock(.092, 525, 152, .194, .109); knock(.129, 264, 99, .233, .081); break;
      case 'whoosh':
        rub(0, 330, 1810, .6, .24, .126); rub(.113, 1230, 390, .53, .16, .087); break;
      case 'sprinkle':
        rub(0, 2400, 840, .52, .115, .048);
        for (let i = 0; i < 5; ++i) rub(.042 * i, between(1500, 3400), 990, .104, .11, .004, 1.4);
        break;
    }
  }

  function transport(action) {
    if (!ctx[action] || ctx.state === 'closed') return;
    try {
      const p = ctx[action]();
      if (p && p.catch) p.catch(() => {}); // Another user gesture can resume a blocked context.
    } catch (_) { /* Older WebKit may refuse resume outside a gesture. */ }
  }

  function sync() {
    if (!ctx) return;
    const active = enabled && !hidden, score = active && music;
    if (active && ctx.state !== 'running') transport('resume');
    fade(main, active ? .82 : 0);
    fade(musicBus, score ? .76 : 0, .066);
    if (score && clock === null) {
      schedule();
      clock = setInterval(schedule, 110);
    } else if (!score && clock !== null) {
      clearInterval(clock); clock = null;
    }
    syncLoop();
    if (hidden) transport('suspend');
  }

  function unlock() {
    if (failed) return;
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      try {
        ctx = new Context();
        build();
        nextBar = ctx.currentTime + .11;
      } catch (_) {
        failed = true;
        if (ctx) transport('close');
        ctx = null;
        return;
      }
    } else if (ctx.state === 'running') return;
    sync();
  }

  function setEnabled(value) {
    enabled = !!value;
    sync();
  }

  function setMusic(value) {
    music = !!value;
    sync();
  }

  document.addEventListener('visibilitychange', () => { hidden = document.hidden; sync(); });
  window.KitchenSound = { unlock, setEnabled, setMusic, effect, loop };
})();

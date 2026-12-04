const TAU = Math.PI * 2;
const clamp = (n) => Math.max(0, Math.min(1, Number(n) || 0));
const ease = (n) => 1 - (1 - clamp(n)) ** 3;
const mix = (a, b, t) => a + (b - a) * t;
const fade = (t, start) => 1 - clamp((t - start) / (1 - start));

const THEMES = {
  木: ['#3e8353', '#a9c96b', 'leaf', 196, 'sine', 1.5],
  水: ['#347db5', '#a3e3ed', 'drop', 330, 'sine', 0.57],
  火: ['#d34f32', '#ffd177', 'flame', 160, 'triangle', 0.47],
  風: ['#4b9e92', '#b8e7d7', 'arc', 440, 'sine', 1.22],
  土: ['#9b653c', '#dbb47e', 'rock', 110, 'triangle', 0.54],
  雷: ['#6951be', '#d2cbff', 'bolt', 285, 'triangle', 0.69],
  金: ['#657581', '#e9edf0', 'blade', 520, 'sine', 1.33],
};
const SPELL_ELEMENT = {
  vine: '木', waterBolt: '水', fireball: '火', windBlade: '風',
  earthSpike: '土', lightning: '雷', metalBlade: '金', herbPull: '風',
};

// 輪廓沿用同一套幾何，紙片的大小、色彩與透明度由各階段控制。
const OUTLINES = {
  leaf: [[-.88, -.12], [-.52, .35], [.04, .49], [.87, .32], [.53, -.2], [.06, -.42], [-.5, -.36]],
  drop: [[0, 1], [.36, .44], [.63, -.05], [.57, -.48], [.27, -.72], [-.24, -.73], [-.59, -.48], [-.64, -.04], [-.37, .46]],
  flame: [[-.73, -.45], [-.8, .01], [-.47, .47], [-.32, .1], [.13, .69], [.05, 1], [.59, .55], [.78, .05], [.64, -.44], [.22, -.71], [-.31, -.71]],
  rock: [[-.89, -.46], [-.54, .16], [.03, .64], [.65, .44], [.89, -.25], [.35, -.61]],
  spike: [[-.94, 0], [-.67, .64], [.36, 2], [.62, .64], [.87, 0]],
  facet: [[-.22, 0], [.36, 2], [.57, .61], [.68, 0]],
  bolt: [[-.27, 1], [.31, 1], [.05, .31], [.51, .37], [-.07, -.29], [.22, -.26], [-.51, -1], [-.25, -.39], [-.56, -.44], [-.16, .24], [-.53, .17]],
  blade: [[-1, -.44], [-.55, .19], [.18, .39], [1, .5], [.5, .02], [-.29, -.41]],
  glint: [[0, 1], [.19, .2], [1, 0], [.19, -.2], [0, -1], [-.19, -.2], [-1, 0], [-.19, .2]],
  streak: [[-1, -.07], [.58, -.4], [1, 0], [.42, .4], [-1, .07]],
  crack: [[-1, .65], [-.22, .25], [-.32, -.03], [.32, -.25], [.80, -.82],
    [.20, -.36], [-.48, -.12], [-.35, .21]],
};
const STATUS_STYLE = {
  bind: ['木', ['vineWrap', 'vineWrap', 'vineWrap', 'leaf', 'leaf']],
  wet: ['水', ['orb', 'band', 'drop', 'drop', 'drop', 'drop']],
  burn: ['火', ['flame', 'flame', 'flame', 'smoke', 'smoke', 'smoke']],
  break: ['土', ['crack', 'crack', 'rock', 'blade', 'rock']],
  shock: ['雷', ['bolt', 'bolt', 'bolt', 'glint']],
};
const WEAPON_STYLE = {
  slash: ['sweep', '#fff0c8', '金'], shoot: ['arc', '#f3d49a', '風'], bash: ['band', '#c1e3df', '土'],
};

export function createMagicFx(options = {}) {
  const geometries = new Map();
  const pool = [];
  const effects = new Set();
  const statuses = new Map();
  const statusMaterials = new Map();
  let shield;
  const voices = new Set();
  const counts = { objects: 0, particles: 0 };
  let charging;
  let readyCue;
  let audio;
  let disposed = false;
  let clock = 0;

  // 公開方法與逐幀更新各自隔離，避免特效資源失效時中斷遊戲。
  const safely = (fn) => {
    try { return fn(); } catch { return undefined; }
  };
  const { THREE, scene, camera, volume, sharp } = safely(() => {
    const { THREE, scene, camera, volume, sharp } = options ?? {};
    return { THREE, scene, camera, volume, sharp };
  }) ?? {};

  const bodies = new WeakMap();

  function paperMaterial(params) {
    const material = new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      forceSinglePass: true, toneMapped: false, fog: false, depthTest: !sharp, ...params,
    });
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
        '#ifdef USE_MAP\n  diffuseColor.a *= texture2D(map, vMapUv).a;\n#endif');
      if (!sharp) return;
      shader.uniforms.uSceneDepth = sharp.effectDepth;
      shader.uniforms.uSceneSize = sharp.effectResolution;
      shader.fragmentShader = 'uniform sampler2D uSceneDepth; uniform vec2 uSceneSize;\n' +
        shader.fragmentShader.replace('#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\n' +
          'if (gl_FragCoord.z > texture2D(uSceneDepth, gl_FragCoord.xy / uSceneSize).r + 0.000025) discard;');
    };
    return material;
  }

  function ribbon(segments, edge) {
    const vertices = [], indices = [];
    for (let i = 0; i <= segments; i++) {
      vertices.push(...edge(i / segments, -1, i), ...edge(i / segments, 1, i));
      const j = i * 2;
      if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    return geo;
  }

  function geometry(name) {
    if (!geometries.has(name)) {
      let shape;
      if (name === 'vineWrap') {
        shape = ribbon(36, (t, side) => {
          const angle = t * TAU;
          return [Math.cos(angle) * .5, t + side * .18, Math.sin(angle) * .5];
        });
      } else if (name === 'wall' || name === 'wallLine') {
        shape = ribbon(20, (t, side) => {
          const x = t * 2 - 1;
          const arch = Math.sqrt(Math.max(0, 1 - x * x));
          return [x, name === 'wall' ? arch * (side > 0 ? 1 : .10) : arch * .24 + side * .065, .65 * arch];
        });
      } else if (name === 'arcGlow' || name === 'arcCore') {
        const zigzag = [0, .44, -.40, .66, -.49, .43, -.32, 0];
        shape = ribbon(7, (t, side, i) => [
          t, zigzag[i] + side * (name === 'arcGlow' ? .31 : .15), 0,
        ]);
      } else if (name === 'smoke') {
        const outline = Array.from({ length: 30 }, (_, i) => {
          const a = TAU * i / 30, r = .85 + .13 * Math.cos(a * 5);
          return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
        });
        shape = new THREE.ShapeGeometry(new THREE.Shape(outline));
      } else if (name === 'shell') {
        shape = new THREE.SphereGeometry(1, 16, 12);
      } else if (name === 'ring' || name === 'band') {
        shape = new THREE.RingGeometry(name === 'band' ? .90 : .976, 1, 64);
      } else if (name === 'arc' || name === 'sweep') {
        const width = { arc: .15, sweep: .34 }[name];
        const angle = { arc: 2.8, sweep: 2.65 }[name];
        const points = [];
        for (let side = 0; side < 2; side++) {
          for (let i = 0; i <= 32; i++) {
            const t = (side ? 32 - i : i) / 32;
            const r = 1 - (side ? width * (Math.sin(Math.PI * t) + .04) : 0);
            points.push(new THREE.Vector2(Math.cos(angle * t) * r, Math.sin(angle * t) * r));
          }
        }
        shape = new THREE.ShapeGeometry(new THREE.Shape(points));
      } else if (name === 'tendril') {
        const points = [];
        for (let side = 0; side < 2; side++) {
          for (let i = 0; i <= 24; i++) {
            const t = (side ? 24 - i : i) / 24;
            const x = Math.sin(t * 5.3) * t * .71;
            points.push(new THREE.Vector2(x + (side ? -.22 : .22) * (1 - t), t * 1.66));
          }
        }
        shape = new THREE.ShapeGeometry(new THREE.Shape(points));
      } else if (name === 'orb' || name === 'dust') {
        shape = new THREE.CircleGeometry(1, name === 'orb' ? 24 : 9);
      } else {
        shape = new THREE.ShapeGeometry(new THREE.Shape(OUTLINES[name].map(([x, y]) => new THREE.Vector2(x, y))));
      }
      shape.computeBoundingBox();
      geometries.set(name, shape);
    }
    return geometries.get(name);
  }

  function effect(duration, draw, end) {
    const e = { duration, draw, end, age: 0, meshes: [] };
    effects.add(e);
    return e;
  }

  // Reserve capacity for attached states and shields during simultaneous spell bursts.
  const budget = { total: 320, burst: 248, particles: 190 };
  function piece(e, name, color, particle = false) {
    if (!THREE || !scene?.add || counts.objects >= (e.persistent ? budget.total : budget.burst) ||
        (particle && counts.particles >= budget.particles)) return null;
    const shared = geometry(name);
    let mesh = pool.pop();
    if (!mesh) {
      const material = paperMaterial();
      mesh = new THREE.Mesh(shared, material);
    }
    mesh.geometry = shared;
    mesh.matrixAutoUpdate = true;
    mesh.visible = true;
    mesh.frustumCulled = true;
    mesh.renderOrder = 2;
    mesh.material.color.set(color);
    mesh.material.opacity = 0;
    (sharp?.sharpEffects ?? scene).add(mesh);
    e.meshes.push({ mesh, particle });
    counts.objects++;
    if (particle) counts.particles++;
    return mesh;
  }

  function remove(e) {
    if (!effects.delete(e)) return;
    for (const { mesh, particle } of e.meshes) {
      mesh.removeFromParent();
      if (mesh.fxShared) {
        mesh.material = mesh.fxShared.original;
        delete mesh.fxShared;
      }
      if (mesh.material.map) {
        mesh.material.map = null;
        mesh.material.alphaTest = 0;
        mesh.material.blending = THREE.NormalBlending;
        mesh.material.polygonOffset = false;
        mesh.material.needsUpdate = true;
      }
      mesh.geometry = null;
      pool.push(mesh);
      counts.objects--;
      if (particle) counts.particles--;
    }
    if (e.end) safely(e.end);
  }

  function paint(mesh, x, y, z, sx, sy, turn, alpha, plane = '立', depth = 1) {
    if (!mesh) return;
    mesh.position.set(x, y, z);
    mesh.scale.set(Math.max(.001, sx), Math.max(.001, sy), depth);
    if (plane === '鏡' && camera?.quaternion) {
      mesh.quaternion.copy(camera.quaternion);
      mesh.rotateZ(turn);
    } else {
      mesh.rotation.set(plane === '地' ? -Math.PI / 2 : 0, 0, turn);
    }
    if (mesh.fxShared) {
      const opacity = Math.round(clamp(alpha) * 8) / 8;
      const { color } = mesh.fxShared;
      const key = color + ':' + opacity;
      if (!statusMaterials.has(key)) statusMaterials.set(key, paperMaterial({ color, opacity }));
      mesh.material = statusMaterials.get(key);
      mesh.visible = opacity > 0;
    } else mesh.material.opacity = clamp(alpha);
  }

  function unlock(event) {
    if (disposed || event?.isTrusted === false) return;
    safely(() => {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!audio && Context) audio = new Context();
      if (audio?.state === 'suspended') audio.resume().catch(() => {});
    });
  }
  const gestureEvents = ['pointerdown', 'pointerup', 'keydown', 'click'];
  for (const event of gestureEvents) globalThis.addEventListener?.(event, unlock, { passive: true, capture: true });

  function silence(voice) {
    voices.delete(voice);
    for (const oscillator of voice.oscillators) {
      safely(() => oscillator.stop());
      safely(() => oscillator.disconnect());
    }
    safely(() => voice.gain.disconnect());
  }

  function sound(element, stage, gentle = false) {
    const level = clamp(volume?.());
    if (!level || !audio || audio.state !== 'running' || voices.size >= 8) return;
    const [, , , pitch, wave, glide] = THEMES[element];
    const now = audio.currentTime;
    const isReady = stage === 'ready';
    const isCast = stage === 'cast';
    const length = isReady ? .22 : isCast ? .25 : (element === '水' || element === '風' ? .34 : .23);
    const gain = audio.createGain();
    const voice = { gain, oscillators: [] };
    voices.add(voice);
    try {
      gain.connect(audio.destination);
      gain.gain.setValueAtTime(.0001, now);
      gain.gain.exponentialRampToValueAtTime(level * (gentle ? .033 : .058) + .0001, now + (isCast ? .031 : .018));
      gain.gain.exponentialRampToValueAtTime(.0001, now + length);
      for (let i = 0; i < 2; i++) {
        const oscillator = audio.createOscillator();
        voice.oscillators.push(oscillator);
        const start = now + i * (isReady ? .065 : element === '雷' ? .036 : .016);
        const note = isReady ? 660 * (i ? 1.5 : 1) : pitch * (isCast ? 1 : .8) * (i ? (element === '金' ? 2.76 : 1.51) : 1);
        oscillator.type = isReady || i ? 'sine' : wave;
        oscillator.frequency.setValueAtTime(note, start);
        oscillator.frequency.exponentialRampToValueAtTime(note * (isReady ? .99 : isCast ? glide : glide * .73), now + length);
        oscillator.connect(gain);
        if (i === 1) oscillator.onended = () => silence(voice);
        oscillator.start(start);
        oscillator.stop(now + length + .015);
      }
    } catch {
      silence(voice);
    }
  }

  function circle(e, theme, glyph = theme[2]) {
    const [ink, light] = theme;
    const outer = piece(e, 'band', ink);
    const inner = piece(e, 'ring', light);
    const marks = Array.from({ length: 8 }, (_, i) => piece(e, glyph, i % 2 ? ink : light));
    const arcs = [piece(e, 'arc', light), piece(e, 'arc', light)];
    return (x, y, z, r, rotation, alpha) => {
      paint(outer, x, y, z, r, r, 0, alpha, '地');
      paint(inner, x, y + .004, z, r * .64, r * .64, 0, alpha, '地');
      marks.forEach((m, i) => {
        const a = rotation + TAU * i / marks.length;
        paint(m, x + Math.cos(a) * r * .78, y + .01, z - Math.sin(a) * r * .78,
          r * .16, r * .125, a + Math.PI / 2, alpha, '地');
      });
      arcs.forEach((m, i) => paint(m, x, y + .015, z, r * .995, r * .995, -rotation + i * Math.PI, alpha, '地'));
    };
  }

  function charge(s) {
    const element = SPELL_ELEMENT[s.spellId] || s.element;
    const gentle = s.spellId === 'herbPull';
    const theme = THEMES[element];
    if (!theme || !s.hero) return;
    if (s.showProgress === false) readyCue = undefined;
    if (charging?.spellId !== s.spellId || charging?.theme !== theme) {
      if (charging) chargeEnd('cancel');
      const e = effect(Infinity);
      const drawCircle = circle(e, theme, gentle ? 'leaf' : theme[2]);
      const orbit = Array.from({ length: gentle ? 9 : 13 }, (_, i) =>
        piece(e, gentle && i % 2 ? 'leaf' : theme[2], theme[i % 2], true));
      Object.assign(e, { spellId: s.spellId, theme, state: s });
      e.draw = () => {
        const { hero, aim, progress, ready: armed, showProgress = true } = e.state;
        const hand = e.state.hand ?? { x: hero.x, y: (hero.y ?? 0) + 1.55, z: hero.z };
        const p = showProgress ? clamp(progress) : .52;
        const pulse = showProgress && armed ? Math.sin(clock * 6) : 0;
        const a = e.release || !showProgress ? fade(e.age / e.duration, .28) : 1;
        const r = (.8 + 1.47 * ease(p) + .085 * pulse) * (e.release ? .8 + .2 * a : 1);
        const heading = aim ? Math.atan2(hero.z - aim.z, aim.x - hero.x) : 0;
        const y = hero.y ?? 0;
        drawCircle(hero.x, y + .055, hero.z, r, clock * .9 + heading,
          a * (showProgress && armed ? .90 + .04 * pulse : .75 + .08 * p));
        orbit.forEach((m, i) => {
          const t = (clock * (element === '土' ? .61 : .8) + i * .217) % 1;
          const angle = i * 2.39996 + clock * (element === '水' || element === '風' ? 2.9 : 1.2);
          const distance = mix(.82, .05, t);
          const rise = Math.sin(angle + i) * distance * .65;
          const size = (element === '風' ? .34 : .24) * mix(.5, 1.2, p);
          const flicker = element === '雷' ? .72 + .28 * Math.sin(clock * 15 + i) : 1;
          paint(m, hand.x + Math.cos(angle) * distance, (hand.y ?? y) + rise, hand.z + Math.sin(angle) * distance,
            size, size * (element === '雷' ? 2 : .7), angle + i, a * Math.max(.35, p) * Math.sin(Math.PI * t) * flicker, '鏡');
        });
      };
      charging = e;
    }
    charging.state = s;
    charging.duration = s.showProgress === false ? .24 : Infinity;
    charging.draw();
  }

  function chargeEnd(reason) {
    if (reason !== 'cast') readyCue = undefined;
    if (!charging) return;
    charging.release = true;
    charging.duration = reason === 'cast' ? .23 : .14;
    charging.age = 0;
    charging = undefined;
  }

  function ready(element, hero) {
    if (charging?.state.showProgress !== false) readyCue = { element, point: hero };
  }

  function showReady({ element, point }) {
    const theme = THEMES[element];
    if (!theme || !point) return;
    const e = effect(.42, (t) => {
      const size = .27 + ease(t) * .19;
      paint(glint, point.x, (point.y ?? 0) + t * .21, point.z, size, size, t, .88 * fade(t, .13), '鏡');
    });
    const glint = piece(e, 'glint', theme[1]);
    e.draw(0);
    sound(element, 'ready');
  }

  function cast(c) {
    const element = SPELL_ELEMENT[c.spellId] || c.element;
    const theme = THEMES[element];
    if (!theme || !c.from || !c.to) return;
    const gentle = c.kind === 'gather' || c.spellId === 'herbPull';
    const duration = Number.isFinite(c.travel) ? Math.max(0, c.travel) : 0;
    const r = Math.min(gentle ? 3.2 : 2, Math.max(.3, (Number(c.radius) || 1.1) * .72));
    const { from, to } = c;
    const ground = element === '木' || element === '土' || element === '雷';
    const heading = Math.atan2(from.z - to.z, to.x - from.x);
    const e = effect(duration);
    e.arrival = true;
    e.destination = { spellId: c.spellId, element, x: to.x, z: to.z };
    const [ink, light, glyph] = theme;
    if (ground) {
      const trace = piece(e, 'band', light);
      const bits = Array.from({ length: 7 }, (_, i) => piece(e, glyph, theme[i % 2], true));
      const seal = piece(e, 'arc', ink);
      const spark = piece(e, glyph, light);
      const mound = element === '土' ? piece(e, 'rock', ink) : null;
      e.draw = (t) => {
        const spread = Math.min(r, .25 + r * ease(t));
        const flight = ease(t);
        paint(spark, mix(from.x, to.x, flight), mix(from.y ?? 1.55, .15, flight),
          mix(from.z, to.z, flight), .22, .30, heading, fade(t, .65), '鏡');
        paint(trace, to.x, .063, to.z, spread, spread, 0, t * .75, '地');
        paint(seal, to.x, .072, to.z, spread * .89, spread * .89, heading - t * 5, t * .65, '地');
        paint(mound, to.x, .08, to.z, r * .79 * ease(t), r * .64 * ease(t), heading, t * .32, '地');
        bits.forEach((m, i) => {
          const a = i * TAU / bits.length;
          const d = spread * (.48 + .23 * (i % 2));
          const height = element === '雷' ? 2.1 - t * 1.8 : element === '土' ? .15 + t * (.16 + .08 * Math.sin(clock * 24 + i)) : .15 + t * .37;
          paint(m, to.x + Math.cos(a) * d, height, to.z + Math.sin(a) * d,
            .14 + t * .13, element === '雷' ? .38 : .23, a, t * .58, '鏡');
        });
      };
    } else {
      const names = { 水: ['orb', 'arc'], 火: ['flame', 'flame'], 風: [gentle ? 'arc' : 'sweep', 'arc'], 金: ['blade', 'blade'] }[element];
      const main = piece(e, names[0], ink);
      const edge = piece(e, gentle ? names[1] : names[0], light);
      const detail = gentle || element === '風' ? null : piece(e, names[1], ink);
      const trail = Array.from({ length: 10 }, (_, i) =>
        piece(e, gentle && i % 2 ? 'leaf' : glyph, theme[i % 2], true));
      const generate = Math.min(.19, .055 / (duration || 1));
      const y0 = from.y ?? 1.55;
      const size = { 水: .57, 火: .63, 風: gentle ? .75 : .86, 金: .72 }[element] * (.8 + r * .28);
      const groundPlane = element === '風' || element === '金';
      const flight = (t) => clamp((t - generate) / (1 - generate));
      const height = (u) => mix(y0, to.y ?? .42, u) + Math.sin(Math.PI * u) * .29;
      e.draw = (t) => {
        const u = flight(t);
        const growth = .58 + .42 * ease(t / generate);
        const x = mix(from.x, to.x, u);
        const z = mix(from.z, to.z, u);
        const turn = groundPlane ? heading - (element === '風' ? 1.33 : 0) : element === '水' ? clock * 6 : heading * .45 - .65;
        const plane = groundPlane ? '地' : '鏡';
        const span = size * growth;
        const y = height(u);
        paint(main, x, y, z, span, span, turn, element === '水' ? .63 : gentle ? .45 : .98, plane);
        paint(edge, x, y + .035, z, span * .77, span * .74, turn, element === '水' ? .67 : gentle ? .63 : .90, plane);
        paint(detail, x, y + .07, z, span * .52, span * .49, turn + .32, .98, plane);
        trail.forEach((m, i) => {
          const at = flight(Math.max(0, t - (i + 1) * .023));
          const a = i * 2.4 + t * 13;
          const d = u > 0 ? .13 + i * .022 : (1 - growth) * .95;
          const scale = (.48 - i * .035) * growth;
          paint(m, mix(from.x, to.x, at) + Math.cos(a) * d, height(at) + Math.sin(a) * d,
            mix(from.z, to.z, at) + Math.sin(a) * d,
            scale * (element === '火' ? 1.45 : 1), scale, a, .82 * growth, '鏡');
        });
      };
    }
    e.draw(duration ? 0 : 1);
    sound(element, 'cast', gentle);
  }

  function burst(e, theme, x, y, z, radius, n, gentle = false, hitOnly = false) {
    const [ink, light, glyph] = theme;
    const gravity = glyph === 'rock' ? 2.8 : glyph === 'drop' ? 2.3 : .82;
    const bits = Array.from({ length: n }, (_, i) => {
      const angle = i * 2.39996;
      const distance = radius * (.46 + .49 * (i % 7) / 6);
      const name = gentle ? (i % 3 ? 'leaf' : 'arc') : glyph === 'flame' || glyph === 'blade'
        ? (i % 3 ? 'glint' : glyph) : glyph === 'rock' && i % 3 === 0 ? 'dust' : glyph;
      return { mesh: piece(e, name, i % 3 ? ink : light, true), angle, distance, name };
    });
    return (t) => {
      const spread = ease(t);
      bits.forEach(({ mesh, angle, distance, name }, i) => {
        const angleNow = angle + spread * (gentle || glyph === 'arc' ? 1.9 : .3);
        const d = distance * (.18 + spread * .82);
        const arc = Math.sin(Math.PI * t) * (.49 + (i % 5) * .15);
        const rise = (hitOnly ? .1 : .07) + arc + (gentle || glyph === 'flame' ? .86 * t : 0);
        const height = Math.max(.075, y + rise - gravity * t * t * .3);
        const size = name === 'dust' ? .19 + t * .47 : (.24 + (i % 4) * .08) * (1 - .35 * t);
        paint(mesh, x + Math.cos(angleNow) * d, height, z + Math.sin(angleNow) * d,
          size, size * (name === 'glint' || name === 'drop' ? 1.65 : .87),
          angleNow + t * 3, (name === 'dust' ? .27 : gentle ? .61 : .9) * fade(t, .43), '鏡');
      });
    };
  }

  function researchImpact(c, theme) {
    const { x, z, y = 0 } = c.at, [ink, light, glyph] = theme;
    const variant = c.variant ?? 0;
    const e = effect(c.kind === 'line' ? .54 : c.kind === 'pulse' ? .78 : .67);
    e.visual = { kind: c.kind, spell: c.spellId, pulse: c.pulse };
    const r = Math.min(5, c.radius);
    const shape = c.kind === 'heal' ? 'glint' : c.kind === 'ward' ? 'facet' : c.kind === 'gather' ? 'leaf' : glyph;
    const n = 4 + variant % 4;
    const pieces = Array.from({ length: n }, (_, i) => piece(e, shape, i % 2 ? light : ink, true));
    const line = c.kind === 'line' && c.from;
    const rim = piece(e, line ? 'streak' : c.kind === 'pulse' ? 'band' : 'arc', light);
    const length = line ? Math.hypot(x - line.x, z - line.z) : 0;
    const heading = c.from ? Math.atan2(c.from.z - z, x - c.from.x) : 0;
    e.draw = (t) => {
      const spread = ease(t * 2.5), alpha = (.8 + .2 * Math.sin(t * Math.PI)) * fade(t, .38);
      const shift = (variant * .57 + c.pulse * .84) % TAU;
      const radius = r * (.26 + spread * .74);
      if (line) paint(rim, (line.x + x) / 2, .22, (line.z + z) / 2, length / 2, r * .63, heading, alpha * .90, '地');
      else paint(rim, x, y + .09, z, radius, radius, shift - t, alpha * .95, '地');
      pieces.forEach((mesh, i) => {
        const u = (i + 1) / n, angle = u * TAU + shift;
        if (line) {
          const at = clamp(u * .8 + spread * .2);
          const offset = Math.sin(i * 2.4) * r * .64;
          const span = (.21 + .12 * ease(t)) * (.7 + r * .32);
          paint(mesh, mix(line.x, x, at) + Math.sin(heading) * offset, .27 + spread * .45,
            mix(line.z, z, at) + Math.cos(heading) * offset, span * 2.7, span * 1.55, heading, alpha, '地');
        } else {
          const inward = c.kind === 'gather' || c.kind === 'heal';
          const d = r * (inward ? .85 - .57 * spread : .25 + .55 * spread);
          const height = c.kind === 'ward' ? 1.2 + i * .22 : .23 + spread * (inward ? 2.2 : .72);
          const size = c.kind === 'ward' ? .62 : .34 + .23 * spread + variant % 3 * .04;
          paint(mesh, x + Math.cos(angle) * d, y + height, z + Math.sin(angle) * d,
            size, size * (c.kind === 'heal' ? 1.45 : 1), angle / 4, alpha, '鏡');
        }
      });
    };
    e.draw(0);
  }

  function windWall({ to, dir, radius, spellId, target, seconds }) {
    if (!to || !dir || !Number.isFinite(seconds) || seconds <= 0) return;
    const body = target && bodyBounds(target);
    const width = Math.max(radius * 2, (body?.width ?? 0) * 1.45);
    const height = (body?.height ?? 2) * 1.16;
    const front = (body?.width ?? radius) * .45;
    const yaw = Math.atan2(dir.x, dir.z);
    const e = effect(seconds);
    e.visual = { kind: 'windWall', spell: spellId, radius, seconds };
    const wall = piece(e, 'wall', '#207e83');
    const lines = [piece(e, 'wallLine', '#efffeb'), piece(e, 'wallLine', '#9cf9df')];
    if (wall) wall.renderOrder = 1;
    for (const line of lines) if (line) line.renderOrder = 3;
    e.draw = (t) => {
      if (target && (!target.parent || !target.visible)) return remove(e);
      const p = target ? locate(target) : to;
      const x = p.x + dir.x * front, z = p.z + dir.z * front;
      const y = (p.y ?? 0) + (body?.bottom ?? 0);
      const alpha = fade(t, .70);
      paint(wall, x, y + .08, z, width / 2, height, 0, .86 * alpha, '立', width * .29);
      if (wall) wall.rotation.y = yaw;
      lines.forEach((mesh, i) => {
        const flow = (t * 1.3 + i * .48 + .18) % 1;
        paint(mesh, x + dir.x * .05, y + height * (.24 + flow * .57), z + dir.z * .05,
          width * (.49 - flow * .09), height, 0, alpha * (.58 + .42 * Math.sin(Math.PI * flow)), '立', width * .29);
        if (mesh) mesh.rotation.y = yaw;
      });
    };
    e.draw(0);
  }

  function arc({ from, to, delay = 0 }) {
    const life = .34;
    const e = effect(delay + life);
    e.visual = { kind: 'arc', delay, life };
    const glow = piece(e, 'arcGlow', '#844aff');
    const core = piece(e, 'arcCore', '#fff9ca');
    const flash = piece(e, 'glint', '#fff9c8');
    if (glow) glow.renderOrder = 5;
    if (core) core.renderOrder = 6;
    e.arcCore = core;
    if (flash) flash.renderOrder = 7;
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    const axis = new THREE.Vector3(), normal = new THREE.Vector3(), across = new THREE.Vector3();
    const basis = new THREE.Matrix4();
    const fromHeight = bodyBounds(from), toHeight = bodyBounds(to);
    const centers = () => {
      a.copy(locate(from)); a.y += fromHeight.bottom + fromHeight.height / 2;
      b.copy(locate(to)); b.y += toHeight.bottom + toHeight.height / 2;
    };
    centers();
    e.draw = () => {
      if (from.parent && to.parent) centers();
      const age = e.age - delay;
      const length = axis.subVectors(b, a).length();
      const alpha = age < 0 || length < .01 ? 0 : (.91 + .09 * Math.cos(age * 86)) * fade(age / life, .68);
      e.visual.visible = alpha > 0;
      axis.normalize();
      normal.set(0, 0, 1).applyQuaternion(camera.quaternion);
      across.crossVectors(normal, axis);
      if (across.lengthSq() < .001) across.set(0, 1, 0).cross(axis);
      across.normalize();
      normal.crossVectors(axis, across);
      basis.makeBasis(axis, across, normal);
      for (const mesh of [glow, core]) {
        paint(mesh, a.x, a.y, a.z, length, Math.min(1.24, length * .48), 0, alpha);
        mesh?.quaternion.setFromRotationMatrix(basis);
      }
      const size = .38 + .25 * ease(age * 14);
      paint(flash, b.x, b.y, b.z, size, size, age * 5, alpha * fade(age / life, .10), '鏡');
    };
    e.draw();
  }

  function impact(c) {
    const element = SPELL_ELEMENT[c.spellId] || c.element;
    const theme = THEMES[element];
    if (!theme || !c.at) return;
    const gentle = c.kind === 'gather' || c.spellId === 'herbPull';
    const { x, z } = c.at;
    // 傷害判定接手時，以落點收束同一發特效，兼容遊戲先判定再更新特效的順序。
    for (const shot of effects) {
      const at = shot.destination;
      if (at?.spellId !== c.spellId || at?.element !== element || at.x !== x || at.z !== z) continue;
      shot.draw?.(1);
      remove(shot);
      break;
    }
    if (c.kind === 'pulse' || Number.isInteger(c.variant)) {
      researchImpact(c, theme);
      if (c.kind === 'heal' || c.kind === 'ward' || c.kind === 'line') {
        sound(element, 'impact', c.kind !== 'line');
        return;
      }
    }
    const r = Math.min(gentle ? 2.4 : 1.16, Math.max(.3, Number(c.radius) || 1.1));
    const [ink, light] = theme;
    const e = effect(gentle ? 1.18 : { 木: .96, 水: .84, 火: .8, 風: .77, 土: .94, 雷: .72, 金: .74 }[element]);
    const bits = burst(e, theme, x, 0, z, r, gentle ? 12 : 9, gentle);
    const layers = Array.from({ length: element === '雷' ? 1 : 3 }, (_, i) => {
      const name = { 木: 'tendril', 水: 'band', 火: 'flame', 風: gentle ? 'arc' : 'sweep', 土: 'crack', 雷: 'bolt', 金: i === 2 ? 'blade' : 'sweep' }[element];
      return piece(e, name, i % 2 ? light : ink);
    });
    const spikes = element === '土' ? Array.from({ length: 3 }, (_, i) => [
      piece(e, 'spike', i % 2 ? light : ink), piece(e, 'facet', i % 2 ? ink : light),
    ]) : [];
    const rim = piece(e, gentle ? 'ring' : 'band', ink);
    const echo = piece(e, 'ring', light);
    const sigils = Array.from({ length: 6 }, () => piece(e, theme[2], light, true));
    const flash = element === '雷' ? piece(e, 'glint', light) : null;
    e.draw = (t) => {
      bits(t);
      const spread = ease(t * 3);
      const rRim = r * (.62 + spread * .38);
      const reach = Math.min(4, Math.max(r, Number(c.radius) || r));
      const ripple = reach * (.35 + .65 * ease(t * 1.7));
      paint(echo, x, .066, z, ripple, ripple, -t * .8, .45 * fade(t, .46), '地');
      sigils.forEach((mesh, i) => {
        const a = i * TAU / sigils.length + t * .85;
        paint(mesh, x + Math.cos(a) * ripple * .82, .12 + t * .38, z + Math.sin(a) * ripple * .82,
          .16, .21, a, .62 * fade(t, .39), '鏡');
      });
      paint(rim, x, .057, z, rRim, rRim, 0, (gentle ? .29 : .87) * fade(t, .59), '地');
      layers.forEach((mesh, i) => {
        const angle = i * TAU / layers.length + .45;
        const a = fade(t, gentle ? .22 : .59);
        if (element === '雷') {
          const strike = ease(t / .10);
          paint(mesh, x - r * .3, .85, z + r * .34, .34, .68, -.54,
            .94 * strike * fade(t, .13) ** 4);
        } else if (element === '火') {
          const d = r * (.51 + spread * .16);
          paint(mesh, x + Math.cos(angle) * d, .36 + spread * .72, z + Math.sin(angle) * d,
            r * (.22 + spread * .18), r * (.36 + spread * .22), Math.cos(angle) * .29, a * .94);
        } else if (element === '木') {
          const d = r * .56;
          const reach = .38 + ease(t * 4) * .62;
          paint(mesh, x + Math.cos(angle) * d, .037, z + Math.sin(angle) * d,
            r * .50 * reach, r * .75 * reach, -.59 * Math.cos(angle), a * .94);
        } else {
          const delayed = clamp(.12 + t * 2.6 - i * .14);
          const size = r * (.38 + ease(delayed) * .62);
          const y = element === '風' ? .16 + i * .24 + t * (gentle ? .76 : .36) : .079 + i * .02;
          const blade = element === '金' && i === 2;
          paint(mesh, x, blade ? .65 : y, z, size, size * (blade ? .62 : 1), angle + t * (gentle ? 4 : 2.3),
            Math.min(1, delayed * 9) * a * (gentle ? .53 : .93), '地');
        }
      });
      spikes.forEach(([rock, facet], i) => {
        const a = i * 2.4;
        const d = r * (i === 0 ? .54 : .60 + i * .045);
        const rise = ease(t * 8 - i * .2) * (1 - ease((t - .73) / .27));
        const width = r * (i === 0 ? .39 : .27);
        const height = (i === 0 ? .85 : .58) * rise;
        const xx = x + Math.cos(a) * d;
        const zz = z + Math.sin(a) * d;
        const alpha = rise > .01 ? .95 * fade(t, .74) : 0;
        paint(rock, xx, .025, zz, width, height, 0, alpha);
        paint(facet, xx, .025, zz + .014, width, height, 0, alpha * .84);
      });
      if (flash) paint(flash, x, .095, z, r, r * .79, .35, .96 * ease(t * 11) * fade(t, .18) ** 2, '地');
    };
    e.draw(0);
    sound(element, 'impact', gentle);
  }

  let targetPosition;
  function locate(target) {
    targetPosition ||= new THREE.Vector3();
    return target.getWorldPosition ? target.getWorldPosition(targetPosition) : target.position;
  }

  function hit(h) {
    const { element, target } = h;
    const theme = THEMES[element];
    if (!theme || !target?.position) return;
    const p = locate(target);
    const delay = h.delay ?? 0;
    const e = effect(delay + .43);
    const strength = h.mul > 1 ? 1.2 : h.mul < 1 ? .76 : 1;
    const bits = burst(e, theme, p.x, p.y + (h.boss ? 1.85 : 1.16), p.z,
      (h.boss ? 1.6 : 1.03) * strength, h.mul > 1 ? 8 : 5, false, true);
    const copies = [];
    const tint = new THREE.Color(theme[1]);
    const white = new THREE.Color('#fff8e8');
    // 疊上原紙片的剪影，保留貼圖透明邊界，避免改動魔物材質與動作。
    target.traverseVisible?.((card) => {
      if (copies.length >= 4 || !card.isMesh || !card.material?.map || !card.material.alphaTest) return;
      const mesh = piece(e, 'orb', white);
      if (!mesh) return;
      mesh.geometry = card.geometry;
      mesh.matrixAutoUpdate = false;
      mesh.frustumCulled = false;
      mesh.material.map = card.material.map;
      mesh.material.alphaTest = card.material.alphaTest;
      mesh.material.blending = THREE.NormalBlending;
      mesh.renderOrder = 3;
      mesh.material.polygonOffset = true;
      mesh.material.polygonOffsetFactor = -2;
      mesh.material.polygonOffsetUnits = -2;
      mesh.material.needsUpdate = true;
      copies.push({ mesh, card });
    });
    const pierce = h.pierce ? piece(e, 'blade', '#fff4d1') : null;
    const mark = piece(e, h.mul > 1 ? 'glint' : theme[2], theme[1]);
    const move = { 木: [.10, .48], 水: [.22, .58], 火: [.18, 1.05], 風: [.82, .46],
      土: [.27, .28], 雷: [.33, .32], 金: [.65, .43] }[element];
    e.draw = () => {
      if (e.age < delay) return;
      const t = clamp((e.age - delay) / .43);
      if (!target.parent) return remove(e);
      bits(t);
      for (const { mesh, card } of copies) {
        card.updateWorldMatrix(true, false);
        mesh.matrix.copy(card.matrixWorld);
        const bounce = 1 + .13 * Math.sin(Math.PI * clamp(t / .56));
        for (let i = 0; i < 8; i++) mesh.matrix.elements[i] *= bounce;
        mesh.matrixWorldNeedsUpdate = true;
        mesh.material.opacity = (.30 + .07 * strength) * fade(t, .13) ** 2;
        mesh.material.alphaTest = card.material.alphaTest * mesh.material.opacity;
        mesh.material.color.copy(white).lerp(tint, ease(t * 3));
        mesh.visible = mesh.material.opacity > .035;
      }
      const at = locate(target);
      if (pierce) {
        const { width, height, bottom } = bodyBounds(target);
        paint(pierce, at.x, at.y + bottom + height * .55, at.z,
          width * (.55 + t * .25), height * .29, -.48, fade(t, .35), '鏡');
      }
      const size = (.39 + t * .25) * strength * (h.boss ? 1.21 : 1);
      const height = h.boss ? 2.7 : 1.85;
      paint(mark, at.x + t * move[0], at.y + height + t * move[1], at.z + .3,
        size, size * (element === '雷' ? 1.7 : .85), t * (element === '雷' ? -.8 : 2.7),
        .94 * fade(t, .13), '鏡');
    };
    e.draw();
  }

  function bodyBounds(target, fallback = 1.6) {
    let body = bodies.get(target);
    if (body) return body;
    const originY = locate(target).y;
    target.traverse((node) => {
      const card = node.userData.card;
      if (body || !card?.width || !card?.height) return;
      const scale = node.getWorldScale(new THREE.Vector3());
      body = {
        width: card.width * Math.abs(scale.x),
        height: card.height * Math.abs(scale.y),
        bottom: locate(node).y - originY,
      };
    });
    body ??= { width: fallback, height: fallback, bottom: 0 };
    bodies.set(target, body);
    return body;
  }

  function status({ kind, target, seconds, size = 1.6 }) {
    if (!Object.hasOwn(STATUS_STYLE, kind) || !target?.position || !Number.isFinite(seconds) || seconds <= 0) return;
    const lifetime = seconds + (kind === 'burn' || kind === 'bind' ? .06 : 0);
    const current = statuses.get(target)?.get(kind);
    if (current) {
      current.duration = current.age + lifetime;
      return;
    }
    const slots = statuses.get(target) || new Map();
    statuses.set(target, slots);
    const [element, shapes] = STATUS_STYLE[kind];
    const theme = THEMES[element];
    const attached = !!target.parent;
    const body = bodyBounds(target, size);
    const { width, height, bottom } = body;
    const e = effect(lifetime, () => {
      if ((attached && !target.parent) || !target.visible) return remove(e);
      const p = locate(target);
      const foot = p.y + bottom;
      const grow = ease(e.age / .20);
      const pulse = clamp((e.flashUntil - e.age) / .17);
      const alpha = clamp((e.duration - e.age) / .15);
      tags.forEach((m, i) => {
        const cycle = (e.age * (kind === 'burn' ? .83 : 1.6) + i * .32) % 1;
        const angle = i * 2.4 + e.age * (kind === 'shock' ? 18 : 2);
        const drift = Math.sin(Math.PI * cycle);
        const ox = Math.cos(angle) * width, oz = Math.sin(angle) * width;
        if (kind === 'bind') {
          const shake = Math.sin(e.age * 29 + i) * width * .026;
          if (i < 3) {
            paint(m, p.x + shake, foot + height * (.07 + i * .29) * grow, p.z,
              width * (1.30 - i * .09), height * .32 * grow, 0, .98 * alpha, '立', width * .95);
            if (m) m.rotation.y = i * .65 + shake;
          } else {
            paint(m, p.x + ox * .44 + shake, foot + height * (i - 2) * .24 * grow, p.z + oz * .27,
              width * .21, height * .18, angle, grow, '鏡');
          }
        } else if (kind === 'burn') {
          const smoke = i >= 3;
          const flicker = 1 + .12 * Math.sin(angle + e.age * 16);
          const rise = smoke ? .94 + cycle * 1.40 : .34 + i * .04;
          const span = smoke ? .22 + cycle * .36 : .55 - i * .12 + pulse * .12;
          const face = width * .29, heading = camera?.getWorldDirection(smokeView);
          paint(m, p.x - (heading?.x ?? 0) * face + (smoke ? width * (cycle * .48 - .15) : width * (i - 1) * .13),
            foot + height * rise, p.z - (heading?.z ?? 0) * face,
            width * span, height * (smoke ? span * .79 : (.62 - i * .10 + pulse * .16) * flicker),
            Math.sin(angle) * .15, alpha * (smoke ? drift * .92 : .98), '鏡');
          if (!smoke && m) m.material.color.set(pulse > .30 ? '#fff9d2' : colors.burn[i]);
        } else if (kind === 'wet' && i < 2) {
          const radius = width * (.52 + cycle * .24);
          paint(m, p.x, foot + .12 + i * .03, p.z, radius, radius, 0, alpha * (i ? drift * .85 : .52), '地');
        } else if (kind === 'wet') {
          paint(m, p.x + ox * .54, foot + height * (1.1 - cycle), p.z + oz * .24,
            width * .14, height * .26, .15, alpha * drift, '鏡');
        } else if (kind === 'break') {
          paint(m, p.x + ox * .46, foot + height * (.32 + drift * .52), p.z + oz * .25,
            width * (i < 2 ? .40 : .20), height * (i < 2 ? .38 : .19), angle,
            alpha * (i < 2 ? .96 : drift), '鏡');
        } else {
          paint(m, p.x + ox * .49, foot + height * (.57 + Math.sin(angle) * .39), p.z + oz * .29,
            width * .22, height * .37, angle, alpha * (.66 + drift * .34), '鏡');
        }
      });
    }, () => {
      slots.delete(kind);
      if (!slots.size) statuses.delete(target);
    });
    e.persistent = true;
    e.body = body;
    if (kind === 'bind') e.onExpiry = () => statusEnd({ kind, target, natural: true });
    e.flashUntil = 0;
    slots.set(kind, e);
    const colors = {
      bind: ['#28512c', '#57903b', '#38702c', '#b0dc65', '#8fbf4f'],
      burn: ['#d34120', '#ffab38', '#ffe175', '#55545a', '#777278', '#aaa0a0'],
      shock: ['#7d48e5', '#fff5ad', '#c799ff', '#fffbd3'],
    };
    const smokeView = kind === 'burn' ? new THREE.Vector3() : null;
    const tags = shapes.map((shape, i) => {
      const color = colors[kind]?.[i] ?? theme[i % 2];
      const mesh = piece(e, shape, color);
      if (!mesh) return null;
      if (kind === 'burn' && i < 3) mesh.renderOrder = 2 + i;
      else mesh.fxShared = { color, original: mesh.material };
      return mesh;
    });
    e.draw();
  }

  function burnFlash(target) {
    const e = statuses.get(target)?.get('burn');
    if (!e) return;
    e.flashUntil = e.age + .17;
    e.duration = Math.max(e.duration, e.flashUntil);
  }

  function ward({ target, seconds, element, variant = 0 }) {
    wardEnd();
    const [ink, light, glyph] = THEMES[element];
    const e = effect(seconds, () => {
      const p = locate(target);
      const flash = clamp((e.flashUntil - e.age) / .24);
      const alpha = Math.min(1, (e.duration - e.age) / .23);
      const width = 1.06 + (variant % 4) * .065 + flash * .21;
      paint(shell, p.x, p.y + 1.58, p.z, width, 1.65, 0, alpha * (.24 + flash * .47));
      if (shell) shell.scale.z = width * .81;
      paint(ring, p.x, p.y + .13, p.z, width, width, 0, alpha * (.58 + flash * .4), '地');
      marks.forEach((mesh, i) => {
        const a = clock * 1.6 + TAU * i / marks.length;
        paint(mesh, p.x + Math.cos(a) * width, p.y + 1.27 + Math.sin(a * 2) * .44,
          p.z + Math.sin(a) * width * .79, .31 + flash * .12, .42, a * .3, alpha * .84, '鏡');
      });
    }, () => { shield = undefined; });
    e.persistent = true;
    shield = e;
    e.flashUntil = 0;
    const shell = piece(e, 'shell', light);
    const ring = piece(e, 'band', ink);
    const marks = Array.from({ length: 4 + variant % 3 }, (_, i) => piece(e, glyph, i % 2 ? ink : light));
    e.draw();
  }

  function wardFlash(broken) {
    if (!shield) return;
    shield.flashUntil = shield.age + .24;
    if (broken) shield.duration = Math.min(shield.duration, shield.flashUntil);
  }

  function wardEnd() {
    if (shield) remove(shield);
  }

  function snapshot(e) {
    const result = {
      left: e.duration - e.age,
      flashing: e.flashUntil > e.age,
      pieces: e.meshes.map(({ mesh }) => {
        const local = mesh.geometry.boundingBox;
        const box = new THREE.Box3().setFromObject(mesh);
        return {
          x: mesh.position.x, y: mesh.position.y, z: mesh.position.z, opacity: mesh.material.opacity,
          width: local ? (local.max.x - local.min.x) * mesh.scale.x : 0,
          bounds: { bottom: box.min.y, top: box.max.y },
        };
      }),
    };
    const core = e.arcCore;
    if (core) {
      core.updateMatrixWorld();
      result.from = new THREE.Vector3(0, 0, 0).applyMatrix4(core.matrixWorld).toArray();
      result.to = new THREE.Vector3(1, 0, 0).applyMatrix4(core.matrixWorld).toArray();
    }
    return result;
  }

  function statusEnd({ kind, target, natural = false }) {
    const e = statuses.get(target)?.get(kind);
    if (!e) return;
    if (natural && kind === 'burn' && e.flashUntil > e.age) return;
    const fragments = natural && kind === 'bind' && target.visible && e.age > .15
      ? e.meshes.map(({ mesh }) => ({
        shape: mesh.geometry, color: mesh.material.color.clone(), position: mesh.position.clone(),
        scale: mesh.scale.clone(), rotation: mesh.rotation.clone(),
      })) : [];
    remove(e);
    if (!fragments.length) return;
    const falling = effect(.37);
    falling.visual = { kind: 'bindBreak' };
    const flakes = fragments.map((f) => {
      const mesh = piece(falling, 'leaf', f.color);
      if (mesh) mesh.geometry = f.shape;
      return mesh;
    });
    falling.draw = (t) => flakes.forEach((mesh, i) => {
      const { position, scale, rotation } = fragments[i];
      const side = i % 2 ? 1 : -1;
      paint(mesh, position.x + side * t * e.body.width * .55,
        Math.max(target.position.y + .04, position.y - e.body.height * t * t),
        position.z + t * .31, scale.x * (1 - .65 * t), scale.y, 0, fade(t, .46), '立', scale.z);
      mesh?.rotation.set(rotation.x + t * 2, rotation.y, rotation.z + side * t * 1.7);
    });
    falling.draw(0);
  }

  function weapon({ kind, from, at, dir, side = 1, color }) {
    if (!Object.hasOwn(WEAPON_STYLE, kind) || !from) return;
    const [shape, paper, element] = WEAPON_STYLE[kind];
    const slash = kind === 'slash';
    const shoot = kind === 'shoot';
    const direction = dir ?? { x: 1, z: 0 };
    const heading = Math.atan2(-direction.z, direction.x);
    const e = effect(slash ? .26 : .22);
    const sweep = piece(e, shape, color ?? paper);
    const edge = piece(e, shoot ? 'glint' : 'arc', '#fff5dd');
    const x = slash ? at?.x ?? from.x : from.x;
    const z = slash ? at?.z ?? from.z : from.z;
    const y = from.y ?? 1.5;
    const bits = burst(e, THEMES[element], x, y, z, shoot ? .36 : .54, shoot ? 3 : 5, false, true);
    e.draw = (t) => {
      const travel = ease(t);
      const reach = slash ? .22 : shoot ? .28 : .72;
      const xx = x + direction.x * reach * travel;
      const zz = z + direction.z * reach * travel;
      const scale = (slash ? 1.38 : shoot ? .37 : .59) * (.56 + .44 * travel);
      const turn = heading + (slash ? -(1.32) + side * (travel - .5) * 1.9 : -1.4);
      const plane = shoot ? '鏡' : '地';
      paint(sweep, xx, y, zz, scale, scale * (shoot ? 1.45 : .8), turn, .94 * fade(t, .15), plane);
      paint(edge, xx, y + .04, zz, scale * .86, scale * .64, turn + .16, fade(t, .12), plane);
      bits(t);
    };
    e.draw(0);
  }

  function weaponHit({ kind, at }) {
    if (!Object.hasOwn(WEAPON_STYLE, kind) || !at) return;
    const [, paper, element] = WEAPON_STYLE[kind];
    const e = effect(.26);
    const flash = piece(e, 'glint', paper);
    const y = at.y ?? .66;
    const bits = burst(e, THEMES[element], at.x, y, at.z, .57, 5, false, true);
    e.draw = (t) => {
      const size = .16 + ease(t * 3) * .21;
      paint(flash, at.x, y, at.z, size, size, .25, fade(t, .09) ** 2, '鏡');
      bits(t);
    };
    e.draw(0);
  }

  function update(dt) {
    const delta = Number.isFinite(dt) ? Math.max(0, dt) : 0;
    clock += delta;
    if (readyCue) {
      const cue = readyCue;
      readyCue = undefined;
      safely(() => showReady(cue));
    }
    for (const e of effects) {
      if (e.arrived) {
        remove(e);
        continue;
      }
      safely(() => {
        e.age += delta;
        const t = e.duration ? clamp(e.age / e.duration) : 1;
        e.draw?.(t);
      });
      // 終點已繪製一次，當幀的命中特效可直接接續。
      if (e.age >= e.duration) {
        if (e.arrival) e.arrived = true;
        else {
          if (charging === e) charging = undefined;
          if (e.onExpiry) e.onExpiry();
          else remove(e);
        }
      }
    }
  }

  function clear() {
    charging = undefined;
    readyCue = undefined;
    for (const e of effects) safely(() => remove(e));
    for (const voice of voices) silence(voice);
  }

  function dispose() {
    disposed = true;
    clear();
    for (const event of gestureEvents) globalThis.removeEventListener?.(event, unlock, true);
    for (const mesh of pool) safely(() => mesh.material.dispose());
    for (const g of geometries.values()) safely(() => g.dispose());
    pool.length = 0;
    geometries.clear();
    for (const material of statusMaterials.values()) safely(() => material.dispose());
    statusMaterials.clear();
    if (audio) safely(() => audio.close().catch(() => {}));
    audio = undefined;
  }

  const api = { update, charge, chargeEnd, ready, cast, impact, hit, arc, windWall, status, statusEnd, burnFlash, ward, wardFlash, wardEnd, weapon, weaponHit, clear, dispose };
  return {
    ...Object.fromEntries(Object.entries(api).map(([name, method]) =>
      [name, (...args) => { if (!disposed) safely(() => method(...args)); }])),
    statusSnapshot: (target) => Object.fromEntries(Array.from(statuses.get(target) || [], ([key, e]) => [key, snapshot(e)])),
    bodySnapshot: (target) => {
      const body = bodyBounds(target);
      const p = locate(target);
      return { ...body, center: [p.x, p.y + body.bottom + body.height / 2, p.z] };
    },
    wardSnapshot: () => shield ? snapshot(shield) : null,
    visualSnapshot: () => Array.from(effects).filter((e) => e.visual)
      .map((e) => ({ ...e.visual, ...snapshot(e) })),
    stats: () => ({ ...counts, sounds: voices.size }),
  };
}

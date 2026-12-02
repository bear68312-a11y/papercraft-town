const clamp = (n) => Math.max(0, Math.min(1, n));
const lerp = (a, b, t) => a + (b - a) * t;
const safely = (fn) => { try { return fn(); } catch { return undefined; } };

export function createGroundFx(options = {}) {
  const items = new Map();
  const icons = new Map();
  const badges = new Map();
  const voices = new Set();
  let geometry, shadow, frustum, matrix, point, facing, audio;
  let clock = 0;
  let disposed = false;
  const { THREE, scene, camera, volume } = safely(() => {
    const { THREE, scene, camera, volume } = options ?? {};
    return { THREE, scene, camera, volume };
  }) ?? {};

  function canvasMap(size) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return { canvas, map, ctx: canvas.getContext('2d') };
  }

  function material(map, opacity = 1) {
    return new THREE.MeshBasicMaterial({ map, opacity, transparent: true, depthWrite: false, toneMapped: false });
  }

  function acquire(cache, key, size, draw) {
    let entry = cache.get(key);
    if (!entry) {
      const { canvas, map, ctx } = canvasMap(size);
      entry = { map, normal: material(map), blink: material(map), refs: 0 };
      cache.set(key, entry);
      safely(() => draw(ctx, canvas, entry));
    }
    entry.refs++;
    return entry;
  }

  function release(cache, key) {
    const entry = cache.get(key);
    if (!entry || --entry.refs) return;
    cache.delete(key);
    if (entry.image) entry.image.onload = entry.image.onerror = null;
    entry.normal.dispose();
    entry.blink.dispose();
    entry.map.dispose();
  }

  function drawIcon(svg, ctx, canvas, entry) {
    // 載入期間保留小紙片輪廓。SVG 以圖片模式解碼。
    ctx.fillStyle = '#d3b587';
    ctx.beginPath();
    ctx.moveTo(48, 12); ctx.lineTo(83, 45); ctx.lineTo(52, 84); ctx.lineTo(14, 52);
    ctx.closePath();
    ctx.fill();
    const image = new Image();
    entry.image = image;
    image.onload = () => safely(() => {
      const scale = 88 / Math.max(image.width, image.height);
      const w = image.width * scale;
      const h = image.height * scale;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, (96 - w) / 2, (96 - h) / 2, w, h);
      entry.map.needsUpdate = true;
      entry.image = undefined;
    });
    image.onerror = () => { entry.image = undefined; };
    const standalone = svg.replace(/<svg\b[^>]*>/, (tag) => {
      const bounds = tag.match(/\bviewBox=["']([^"']+)["']/)?.[1].trim().split(/[\s,]+/).map(Number);
      const ns = /\sxmlns=/.test(tag) ? '' : ' xmlns="http://www.w3.org/2000/svg"';
      return tag.slice(0, -1) + ns
        + (/\swidth=/.test(tag) ? '' : ' width="' + (bounds?.[2] || 96) + '"')
        + (/\sheight=/.test(tag) ? '' : ' height="' + (bounds?.[3] || 96) + '"') + '>';
    });
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(standalone);
  }

  function drawBadge(label, ctx) {
    ctx.fillStyle = '#4a3427';
    ctx.strokeStyle = '#f5dfaa';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(3, 12, 58, 40, 12);
    ctx.fill();
    ctx.stroke();
    ctx.font = 'bold 27px "Huninn", "jf-openhuninn", "Microsoft JhengHei", "PingFang TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff3d7';
    ctx.fillText(label, 32, 33, 48);
  }

  function setup() {
    if (geometry) return;
    geometry = new THREE.PlaneGeometry(1, 1);
    const { map, ctx } = canvasMap(32);
    const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, 'rgba(62,43,28,.35)');
    gradient.addColorStop(1, 'rgba(62,43,28,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 32, 32);
    shadow = material(map);
    frustum = new THREE.Frustum();
    matrix = new THREE.Matrix4();
    point = new THREE.Vector3();
    facing = new THREE.Quaternion();
  }

  function setCount(uid, n) {
    const item = items.get(uid);
    if (!item) return;
    const label = n > 999 ? '999+' : n > 1 ? String(Math.floor(n)) : '';
    if (label === item.label) return;
    if (item.badge) {
      item.badge.removeFromParent();
      release(badges, item.label);
    }
    item.label = label;
    item.badge = undefined;
    if (!label) return;
    const entry = acquire(badges, label, 64, (ctx) => drawBadge(label, ctx));
    item.badge = new THREE.Mesh(geometry, entry.normal);
    item.badge.position.set(.36, -.34, .012);
    item.badge.scale.setScalar(.51);
    item.badge.renderOrder = 3;
    item.card.add(item.badge);
  }

  function add({ uid, icon, x, z, n, from }) {
    if (!scene?.add || uid == null || typeof icon !== 'string' || !Number.isFinite(x) || !Number.isFinite(z)) return;
    remove(uid);
    setup();
    const entry = acquire(icons, icon, 96, (ctx, canvas, resource) => drawIcon(icon, ctx, canvas, resource));
    const root = new THREE.Group();
    const card = new THREE.Mesh(geometry, entry.normal);
    card.renderOrder = 2;
    const shade = new THREE.Mesh(geometry, shadow);
    shade.rotation.x = -Math.PI / 2;
    root.add(card, shade);
    const origin = from && Number.isFinite(from.x) && Number.isFinite(from.z) ? { x: from.x, z: from.z } : null;
    const item = { root, card, shade, icon, x, z, origin, visible: true, born: clock, alpha: 1, label: '' };
    items.set(uid, item);
    setCount(uid, n);
    root.visible = false;
    scene.add(root);
  }

  function remove(uid) {
    const item = items.get(uid);
    if (!item) return;
    items.delete(uid);
    item.root.removeFromParent();
    release(icons, item.icon);
    if (item.label) release(badges, item.label);
    item.fadeMaterial?.dispose();
    item.fadeBadge?.dispose();
    if (!items.size) releaseShared();
  }

  function setBlink(uid, on) {
    const item = items.get(uid);
    if (item) item.blink = !!on;
  }

  function setVisible(uid, visible) {
    const item = items.get(uid);
    if (item) {
      item.visible = !!visible;
      if (!visible) item.root.visible = false;
    }
  }

  function fadeOut(uid) {
    const item = items.get(uid);
    if (item && !item.exit) item.exit = { start: clock, duration: .36 };
  }

  function stopVoice(voice) {
    if (!voices.delete(voice)) return;
    safely(() => voice.osc.stop());
    safely(() => voice.osc.disconnect());
    safely(() => voice.gain.disconnect());
  }

  function chime() {
    const level = clamp(Number(typeof volume === 'function' ? volume() : volume ?? 1) || 0);
    const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Audio || level === 0 || voices.size >= 4) return;
    audio ??= new Audio();
    audio.resume().catch(() => {});
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const voice = { osc, gain };
    voices.add(voice);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(880, now + .055);
    gain.gain.setValueAtTime(.001, now);
    gain.gain.linearRampToValueAtTime(.055 * level, now + .021);
    gain.gain.exponentialRampToValueAtTime(.0001, now + .15);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.onended = () => stopVoice(voice);
    osc.start(now);
    osc.stop(now + .16);
  }

  function position(item) {
    const t = clamp((clock - item.born) / .43);
    const hop = item.origin ? Math.sin(Math.PI * t) : 0;
    const rest = item.origin ? t : 1;
    return point.set(
      lerp(item.origin?.x ?? item.x, item.x, t),
      .64 + hop * .92 + rest * .11 * Math.sin(clock * 2.65 + item.x * .73 + item.z),
      lerp(item.origin?.z ?? item.z, item.z, t),
    );
  }

  function pickup(uid, to) {
    const item = items.get(uid);
    if (!item || item.exit?.to || !Number.isFinite(to?.x) || !Number.isFinite(to?.z)) return;
    item.exit = { start: clock, duration: .28, from: position(item).clone(), to: { ...to } };
    safely(chime);
  }

  function update(dt) {
    if (Number.isFinite(dt) && dt > 0) clock += dt;
    if (!items.size) return;
    const cull = !!camera?.projectionMatrix && !!camera?.matrixWorldInverse;
    if (cull) {
      camera.updateWorldMatrix(true, false);
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(matrix, camera.coordinateSystem, camera.reversedDepth);
      camera.getWorldQuaternion(facing);
    }
    const blink = .67 + .33 * Math.cos(clock * Math.PI * 1.6);
    for (const [uid, item] of items) {
      const exit = item.exit;
      const t = exit ? clamp((clock - exit.start) / exit.duration) : 0;
      if (t >= 1) { remove(uid); continue; }
      if (!item.visible) { item.root.visible = false; continue; }
      // 先使用地面座標剔除畫面外物品，移動中的紙片使用當前動畫位置。
      const moving = exit?.to || (item.origin && clock - item.born < .43);
      if (cull && !moving && frustum.planes.some((plane) => plane.distanceToPoint(point.set(item.x, .75, item.z)) < -1.25)) {
        item.root.visible = false;
        continue;
      }
      if (exit?.to) {
        const u = t * t;
        point.set(lerp(exit.from.x, exit.to.x, u), lerp(exit.from.y, exit.to.y ?? 1.6, u) + .33 * Math.sin(t * Math.PI),
          lerp(exit.from.z, exit.to.z, u));
      } else position(item);
      item.root.visible = !cull || frustum.planes.every((plane) => plane.distanceToPoint(point) >= -1.25);
      if (!item.root.visible) continue;
      const opacity = (item.blink && !exit?.to ? blink : 1) * (1 - t);
      const icon = icons.get(item.icon);
      const badge = badges.get(item.label);
      const mode = item.blink ? 'blink' : 'normal';
      item.card.material = icon[mode];
      if (badge) item.badge.material = badge[mode];
      if (exit) {
        item.fadeMaterial ??= material(icon.map);
        item.card.material = item.fadeMaterial;
        if (badge) {
          item.fadeBadge ??= material(badge.map);
          item.fadeBadge.map = badge.map;
          item.badge.material = item.fadeBadge;
        }
      }
      item.card.material.opacity = opacity;
      if (badge) item.badge.material.opacity = opacity;
      item.root.position.set(point.x, 0, point.z);
      item.card.position.y = point.y;
      item.card.quaternion.copy(facing);
      item.card.scale.setScalar(1.16 * (exit?.to ? 1 - .5 * t : 1));
      item.shade.position.y = .028;
      const shadeScale = (1 - t) * (1 - clamp((point.y - .64) * .48));
      item.shade.scale.set(1.36 * shadeScale, .78 * shadeScale, 1);
    }
  }

  function releaseShared() {
    safely(() => geometry?.dispose());
    safely(() => shadow?.map.dispose());
    safely(() => shadow?.dispose());
    geometry = shadow = undefined;
  }

  function clear() {
    for (const uid of items.keys()) safely(() => remove(uid));
    for (const voice of voices) stopVoice(voice);
    releaseShared();
  }

  function dispose() {
    disposed = true;
    clear();
    safely(() => audio?.close().catch(() => {}));
    audio = undefined;
  }

  const methods = { add, setCount, setBlink, fadeOut, setVisible, pickup, remove, update, clear, dispose };
  return {
    ...Object.fromEntries(Object.entries(methods).map(([name, fn]) => [name, (...args) => {
      if (!disposed) safely(() => fn(...args));
    }])),
    stats: () => ({ items: items.size, textures: icons.size + badges.size + Number(!!shadow) }),
  };
}

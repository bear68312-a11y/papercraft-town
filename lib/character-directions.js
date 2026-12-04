import { imageCard } from './paperkit-3d.js';

const OCTANT = Math.PI / 4;
const TAU = Math.PI * 2;
const DISPLAY_TILT = Math.PI / 16;
const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

export function createCharacterCards(H, atlases) {
  const { THREE } = H;
  const cards = [];
  const prints = new Map();
  const pos = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const player = new THREE.Vector3();

  function print(key, height) {
    const cacheKey = key + ':' + height;
    if (prints.has(cacheKey)) return prints.get(cacheKey);
    const sheet = atlases[key];
    const w = sheet.naturalWidth / 4, h = sheet.naturalHeight / 2;
    const geometry = new THREE.PlaneGeometry(height * w / (h - 8), height * h / (h - 8));
    geometry.translate(0, height / 2, 0);
    const frames = Array.from({ length: 8 }, (_, index) => {
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(sheet, index % 4 * w, (index >> 2) * h, w, h, 0, 0, w, h);
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      const options = { map, alphaTest: 0.48, side: THREE.DoubleSide };
      return {
        material: new THREE.MeshStandardMaterial({ ...options, roughness: 0.92 }),
        depth: new THREE.MeshDepthMaterial({ ...options, depthPacking: THREE.RGBADepthPacking }),
      };
    });
    const result = { geometry, frames };
    prints.set(cacheKey, result);
    return result;
  }

  function create(key, original, options) {
    if (!atlases[key]) return imageCard(original, options);
    const { geometry, frames } = print(key, options.height);
    const mesh = new THREE.Mesh(geometry, frames[0].material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.customDepthMaterial = frames[0].depth;
    const node = new THREE.Group();
    node.add(mesh);
    const entry = { mesh, frames, index: 0 };
    node.userData.directional = entry;
    cards.push(entry);
    return node;
  }

  function bind(handle, card, mode = 'stationary') {
    const entry = card.userData.directional;
    if (!entry) return;
    const root = handle.group;
    root.userData.directional = true;
    Object.assign(entry, { root, handle, mode, x: root.position.x, z: root.position.z, heading: null });
  }

  // 轉身要像現代遊戲一樣連續：面向角度平滑地轉過去（途中依序經過中間的面向圖），不會從正面一格跳到背面；
  // 移動方向取「平滑後的速度」，不被單一幀的位移抖動帶著亂轉
  const TURN = 13;            // 一般轉身的平滑速度（約 0.2 秒轉完大半）
  const TURN_FAST = 30;       // 出手瞄準時幾乎立即轉向
  const VEL_SMOOTH = 12;      // 速度平滑
  const MOVE_MIN = 0.12;      // 低於這個速度（單位／秒）視為停下，保留最後的面向
  let lastNow = 0;
  function update(camera) {
    const now = performance.now();
    const dt = lastNow ? Math.min(0.1, Math.max(0, (now - lastNow) / 1000)) : 1 / 60;
    lastNow = now;
    if (H.hero) H.hero.group.getWorldPosition(player);
    const e = camera.matrixWorld.elements;
    const screenView = Math.atan2(e[8], e[10]);
    for (const entry of cards) {
      const { root, handle, mode, mesh, frames } = entry;
      if (!root || !root.visible || !mesh.parent.visible) continue;
      const { x, z } = root.position;
      const dx = x - entry.x, dz = z - entry.z;
      entry.x = x; entry.z = z;
      if (Math.hypot(dx, dz) > 5) { entry.vx = entry.vz = 0; entry.face = null; }   // 傳送、重生：直接重來
      else if (mode === 'moving' && dt > 0) {
        const k = 1 - Math.exp(-VEL_SMOOTH * dt);
        entry.vx = (entry.vx || 0) + (dx / dt - (entry.vx || 0)) * k;
        entry.vz = (entry.vz || 0) + (dz / dt - (entry.vz || 0)) * k;
        if (Math.hypot(entry.vx, entry.vz) > MOVE_MIN) entry.heading = Math.atan2(entry.vx, entry.vz);
      }
      mesh.getWorldPosition(pos);
      forward.setFromMatrixColumn(root.matrixWorld, 2);
      const base = Math.atan2(forward.x, forward.z);
      const view = Math.atan2(camera.position.x - pos.x, camera.position.z - pos.z);
      const offsetX = player.x - pos.x, offsetZ = player.z - pos.z;
      const distance = Math.hypot(offsetX, offsetZ);
      const nearPlayer = mode === 'stationary' && H.hero && distance > 0.01 && distance < 7;
      const aiming = root.userData.aimHeading != null || root.userData.facingHeading != null;
      const heading = root.userData.aimHeading ??
        (mode === 'player' ? H.heroHeading : root.userData.facingHeading ?? root.userData.watchHeading ?? entry.heading) ??
        (nearPlayer ? Math.atan2(offsetX, offsetZ) : base);
      if (entry.face == null) entry.face = heading;
      else entry.face = wrap(entry.face + wrap(heading - entry.face) * (1 - Math.exp(-(aiming ? TURN_FAST : TURN) * dt)));
      const angle = wrap(entry.face - (mode === 'player' ? screenView : view));
      // A small dead band prevents flickering when the view straddles two adjacent directions.
      if (Math.abs(wrap(angle - entry.index * OCTANT)) > OCTANT * 0.54) {
        const next = Math.round((angle + TAU) / OCTANT) % 8;
        entry.index = next;
        mesh.material = frames[next].material;
        mesh.customDepthMaterial = frames[next].depth;
      }
      mesh.rotation.order = 'YXZ';
      mesh.rotation.y = wrap(view - base);
      // Tilt the illustration slightly toward the lens as the paper hinge opens.
      mesh.rotation.x = -DISPLAY_TILT * Math.max(0, Math.min(1, handle.p));
    }
  }

  function remove(card) {
    const index=cards.indexOf(card.userData.directional);
    if(index>=0)cards.splice(index,1);
  }
  return { create, bind, update, remove };
}

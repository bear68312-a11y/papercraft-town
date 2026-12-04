const ink = '#573e34';
const palette = {
  wheat: [1.65, 1.35],
  ribbon: [1.5, 0.86],
  chimes: [1.15, 1.45],
  tracks: [1.65, 1.02],
  runes: [1.3, 1.08],
  stitches: [1.48, 1.02],
};

function strokePath(ctx, points, color, width = 2) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function ellipse(ctx, x, y, rx, ry, color, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function cut(ctx, path, top, bottom) {
  const shape = new Path2D(path);
  const gradient = ctx.createLinearGradient(0, 12, 0, 104);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fill(shape);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.stroke(shape);
}

const draw = {
  wheat(ctx) {
    cut(ctx, 'M34 31 Q47 27 49 22 L46 12 Q61 8 79 13 L75 24 Q94 34 103 59 Q117 92 87 102 L44 102 Q14 97 19 75 Q19 48 34 31Z', '#f4d89e', '#b17b49');
    cut(ctx, 'M36 30 Q55 18 81 25 L85 32 Q58 26 36 37Z', '#b87546', '#8b533b');
    for (const x of [27, 31, 37, 94, 100]) {
      strokePath(ctx, [[x, 63], [x-4, 79], [x+1, 91]], '#986840', 1.5);
    }
    strokePath(ctx, [[60, 82], [63, 64], [68, 47]], '#856232', 2);
    for (const [x,y] of [[58,59],[55,67],[53,74],[67,68],[70,59],[73,51]]) {
      ellipse(ctx,x,y,2,5,'#94652f',x<63?-.62:.72);
    }
    strokePath(ctx, [[37, 44], [48, 36], [54, 36]], '#fff0c6', 2);
  },
  ribbon(ctx) {
    ctx.translate(0, 16);
    cut(ctx, 'M66 67 Q88 49 116 59 L105 68 L112 77 Q87 69 70 84 L57 80Z', '#eba8d5', '#924a92');
    cut(ctx, 'M57 69 Q26 80 11 70 L19 62 L12 51 Q28 58 56 51Z', '#efb3de', '#955094');
    cut(ctx, 'M55 66 Q29 65 20 48 Q14 32 26 30 Q45 24 62 55 Q77 29 96 32 Q113 36 105 51 Q91 65 67 65Z', '#f7c2e5', '#ab5a9d');
    cut(ctx, 'M52 53 Q61 49 70 54 L73 67 Q65 77 53 69Z', '#f6bbde', '#ac669d');
    strokePath(ctx, [[23, 39], [28, 36], [37, 38], [47, 48]], '#ffe9ef', 2);
    strokePath(ctx, [[78, 49], [89, 40], [98, 40]], '#ffe9ef', 2);
    ellipse(ctx, 97, 74, 3, 1.2, '#ffdbf0', -.2);
  },
  chimes(ctx) {
    strokePath(ctx, [[65, 12],[55, 28],[64, 34],[77, 26],[65, 12],[65, 44]], '#87674c', 3);
    cut(ctx, 'M35 82 Q43 76 44 59 Q47 40 62 41 Q82 40 85 60 Q88 76 99 81 Q67 98 35 82Z', '#fff1ac', '#b67a3e');
    ellipse(ctx, 67, 87, 11, 5, '#785039');
    ellipse(ctx, 67, 94, 4, 5, '#bb8350');
    strokePath(ctx, [[55,52],[49,65],[49,73]], '#fff6c8', 2.8);
  },
  tracks(ctx) {
    cut(ctx, 'M22 44 L35 37 L101 51 Q117 65 108 86 L98 93 L29 80 Q12 73 22 44Z', '#ba875b', '#75472f');
    ellipse(ctx,100,73,13,19,'#dfb383',.22);
    strokePath(ctx, [[28, 50],[60, 48],[83, 57]], '#e5ae79', 2.2);
    for (const [x,y] of [[43,62],[57,65],[71,68]]) {
      strokePath(ctx,[[x-8,y-4],[x-1,y],[x-9,y+4]],'#4c3428',2.3);
    }
  },
  runes(ctx) {
    cut(ctx, 'M26 78 L34 48 L53 33 L91 39 L108 75 L95 94 L40 91Z', '#b0c5c8', '#617a85');
    strokePath(ctx, [[41, 72],[57, 62],[74, 64],[87, 56]], '#d8efe3', 3);
    cut(ctx, 'M55 65 L53 45 L65 33 L75 51 L70 67Z', '#bffbe2', '#419e99');
    cut(ctx, 'M76 71 L82 55 L91 51 L95 64 L89 75Z', '#e3fff0', '#69b7ac');
  },
  stitches(ctx) {
    cut(ctx, 'M23 51 L101 48 L107 82 L93 92 L29 89 L17 78Z', '#a6d8ce', '#529e99');
    cut(ctx, 'M22 52 L51 42 L100 48 L93 79 L29 83Z', '#d1ebe1', '#7bb9ae');
    for(let i=0;i<8;i++) strokePath(ctx, [[30+i*8,73],[34+i*8,68]], '#a36155', 2);
    strokePath(ctx, [[24, 85], [42, 81], [55, 85], [83, 82]], '#ffe4ba', 2);
  },
};

/** Create the render object at exactly the interaction marker supplied by gameplay. */
export function createQuestPropArt(THREE, scene, marker) {
  const paint = draw[marker.id];
  if (!paint) return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ellipse(ctx, 64, 101, 50, 9, '#452b2140');
  paint(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const prop = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.03,
    depthWrite: false,
  }));
  const [width,height] = palette[marker.id];
  prop.name = 'quest-prop:' + marker.id;
  prop.center.set(0.5, 0.2);
  prop.scale.set(width, height, 1);
  prop.position.set(marker.x, marker.y ?? 0.12, marker.z);
  prop.visible = false;
  scene.add(prop);
  return prop;
}

/** A short upward pop with a paper-cut heart and two sparks. */
export function createAffinityHeart() {
  if (!document.getElementById('quest-art-css')) {
    const style = document.createElement('style');
    style.id = 'quest-art-css';
    style.textContent = `
      .pc-act-emote:has(.pc-affinity-heart) { background:none; border:0; padding:0; box-shadow:none; }
      .pc-affinity-heart { display:block; position:relative; width:48px; height:42px; filter:drop-shadow(1px 2px 0 #59334659); animation:pc-affinity-rise 1.5s ease-out both; }
      .pc-affinity-heart canvas { display:block; width:48px; height:42px; }
      @keyframes pc-affinity-rise {
        0% { opacity:0; transform:translateY(8px) scale(.55); }
        22% { opacity:1; transform:translateY(-3px) scale(1.16); }
        43% { transform:translateY(-7px) scale(1); }
        73% { opacity:1; }
        100% { opacity:0; transform:translateY(-17px) scale(.96); }
      }
      @media (prefers-reduced-motion: reduce) { .pc-affinity-heart { animation:none; } }
    `;
    document.head.appendChild(style);
  }
  const art = document.createElement('span');
  art.className = 'pc-affinity-heart';
  art.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  canvas.width = 144;
  canvas.height = 126;
  const ctx = canvas.getContext('2d');
  cut(ctx, 'M72 38 C57 14 25 19 26 45 C28 70 55 91 72 105 C92 89 115 69 117 45 C118 19 86 14 72 38Z', '#ff9dbe', '#d84f77');
  strokePath(ctx, [[40,47],[42,39],[50,35]], '#ffe3eb', 5);
  for (const [x,y] of [[17,21],[125,25],[118,83]]) {
    const r = x===125 ? 8 : 6;
    strokePath(ctx, [[x-r,y],[x+r,y]], '#f9d269', 2.6);
    strokePath(ctx, [[x,y-r],[x,y+r]], '#f9d269', 2.6);
  }
  art.append(canvas);
  return art;
}

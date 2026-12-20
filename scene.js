// 3D preview: a building on its plot, on a Riyadh boulevard at sunset or at night.
window.World = (() => {
  const T = THREE, C = h => new T.Color(h).convertSRGBToLinear(), rnd = (a, b) => a + R() * (b - a);
  let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // same city on every visit
  const SKY = {
    day: { top: 0x1b3366, mid: 0x7d92c2, low: 0xf1c99a, glow: 0xffd6a0, star: 0, env: .95, sun: 2.4, sunC: 0xffc98f, hemi: .26, exp: .95, fog: 0xcdbfb8 },
    night: { top: 0x02060f, mid: 0x08132b, low: 0x1e2b4f, glow: 0x2a3654, star: 1, env: 1, sun: .42, sunC: 0xc8d6ff, hemi: .3, exp: 1.2, fog: 0x121c33 }
  };
  const CARS = [0xf2ece8, 0x1f1610, 0x5a3a22, 0xb9b0a4, 0x3a2a1c, 0xc19a6b, 0x8a8f94].map(C);
  const SUN = new T.Vector3(-.78, .2, -.42).normalize(), LIGHT = new T.Vector3(-.75, .62, .75).normalize();
  let el, ren, scene, cam, sun, hemi, sky, envs = {}, mats, plot, mark, cars = [], picks = [], onPick = () => {}, onFrame;
  let night = false, grow = 1, size = { H: 100, W: 40 }, az = .62, azV = 0, dist = 0, view = { x: 0, y: 0, v: .6, w: .6 }, sel = null, calm = false, visible = true;

  /* ---------- small builders ---------- */
  const unit = new T.BoxGeometry(1, 1, 1), O = new T.Object3D();
  // a lumpy ball for shrubs and tree crowns; the bumps depend on position only, so shared corners stay joined
  const ballG = (() => { const g = new T.IcosahedronGeometry(.5, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .1 * Math.sin(x * 13 + y * 7) * Math.cos(z * 11 + x * 5); p.setXYZ(i, x * k, y * k, z * k); }
    g.computeVertexNormals(); g.userData.keep = 1; return g; })();
  function batch(group) { // many boxes (or balls), one draw call per shape and material
    const m = new Map(), put = (geo, mat, v) => { let g = m.get(geo); if (!g) m.set(geo, g = new Map()); if (!g.has(mat)) g.set(mat, []); g.get(mat).push(v); };
    return {
      box(mat, x, y, z, w, h, d, ry = 0, rz = 0, col) { put(unit, mat, [x, y, z, w, h, d, ry, rz, col]); },
      ball(mat, x, y, z, w, h, d) { put(ballG, mat, [x, y, z, w, h, d, R() * 6, 0]); },
      done(shadow = true) {
        m.forEach((g, geo) => g.forEach((l, mat) => {
          const i = new T.InstancedMesh(geo, mat, l.length); i.frustumCulled = false;
          l.forEach((b, k) => { O.position.set(b[0], b[1], b[2]); O.rotation.set(0, b[6], b[7], 'YXZ'); O.scale.set(b[3], b[4], b[5]); O.updateMatrix(); i.setMatrixAt(k, O.matrix); if (b[8]) i.setColorAt(k, b[8]); });
          i.castShadow = i.receiveShadow = shadow; group.add(i);
        }));
      }
    };
  }
  // texture by world position, so a stretched box shows stone, paving or asphalt at its true size
  function worldTex(m, map, metres) { m.map = map; m.userData.ws = { value: 1 / metres }; m.onBeforeCompile = worldUV; return m; }
  function worldUV(sh) {
    sh.uniforms.wScale = this.userData.ws;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      vec4 wp4 = vec4(transformed, 1.0); vec3 wn = objectNormal;
      #ifdef USE_INSTANCING
        wp4 = instanceMatrix * wp4; wn = mat3(instanceMatrix) * wn;
      #endif
      vWP = (modelMatrix * wp4).xyz; vWN = mat3(modelMatrix) * wn;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform float wScale;').replace('#include <map_fragment>', `vec3 an = abs(normalize(vWN));
      vec2 wuv = an.y > max(an.x, an.z) ? vWP.xz : an.x > an.z ? vWP.zy : vWP.xy;
      diffuseColor *= mapTexelToLinear(texture2D(map, wuv * wScale));`);
  }
  function surfaces() { // stone, paving, asphalt, sand and grass, drawn once and tiled
    const N = 256, noise = (g, base, spread, n) => { g.fillStyle = base; g.fillRect(0, 0, N, N); for (let i = 0; i < n; i++) { const v = (R() - .5) * spread; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect(R() * N, R() * N, 1 + R() * 2, 1 + R() * 2); } };
    const stone = tex(N, N, g => { // crackled stone like the render's facade: cells with thin darker joints
      const pts = Array.from({ length: 30 }, () => [R() * N, R() * N, (R() - .5) * 10]), img = g.createImageData(N, N);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        let d1 = 1e9, d2 = 1e9, c = 0;
        for (const [px, py, cv] of pts) { const dx = Math.min(Math.abs(x - px), N - Math.abs(x - px)), dy = Math.min(Math.abs(y - py), N - Math.abs(y - py)), d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; c = cv; } else if (d < d2) d2 = d; }
        const e = Math.max(0, 1 - (d2 - d1) / 2.2), v = 242 + c - e * 52 + (R() - .5) * 4, k = (y * N + x) * 4;
        img.data[k] = v; img.data[k + 1] = v - 4; img.data[k + 2] = v - 10; img.data[k + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
    const pavers = tex(N, N, g => { noise(g, '#9a948c', .2, 900); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 222 + (R() - .5) * 16; g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } });
    const asphalt = tex(N, N, g => noise(g, '#5a5856', .35, 9000));
    const sand = tex(N, N, g => noise(g, '#ddc39c', .22, 7000));
    const grass = tex(N, N, g => noise(g, '#7d9a52', .4, 9000));
    return { stone, pavers, asphalt, sand, grass };
  }
  function tex(w, h, draw, srgb = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = T.sRGBEncoding; return t;
  }
  function slabGeo(w, d, r, h) {
    const s = new T.Shape(), x = w / 2, y = d / 2;
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    return new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2);
  }
  function glass(fh) { // window wall: 8 panes per 12 m, four patterns of lit rooms
    return [0, 1, 2, 3].map(() => {
      const map = tex(512, 128, (g, w, h) => {
        g.fillStyle = '#7e7a74'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(44,28,18,${.12 + R() * .3})`; g.fillRect(i * 64, 0, 64, h); }
        g.fillStyle = '#14110f'; for (let i = 0; i < 8; i++) g.fillRect(i * 64, 0, 6, h); g.fillRect(0, 94, w, 5); // black frames
      });
      const em = tex(512, 128, (g, w, h) => {
        g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 8; i++) {
          const a = R(); if (a < .34) continue; const l = g.createLinearGradient(0, 0, 0, h);
          l.addColorStop(0, `rgba(255,196,130,${a})`); l.addColorStop(.35, `rgba(255,170,100,${a * .8})`); l.addColorStop(1, `rgba(120,55,35,${a * .7})`);
          g.fillStyle = l; g.fillRect(i * 64 + 3, 4, 61, h - 8);
          if (R() < .5) { g.fillStyle = 'rgba(40,16,14,.7)'; g.fillRect(i * 64 + 12 + R() * 20, 78, 22, 46); }
        }
      });
      map.repeat.set(1 / 12, 1 / fh); em.repeat.set(1 / 12, 1 / fh);
      const m = new T.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, metalness: .82, roughness: .1 }); m.userData.lit = 1; return m;
    });
  }
  function slats() { // vertical wood slats; the same texture glows warm at night as if lit from the base
    const map = tex(256, 64, (g, w, h) => { g.fillStyle = '#2e1a0c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = `hsl(${24 + R() * 6},${30 + R() * 10}%,${24 + R() * 8}%)`; g.fillRect(i * 16 + 2, 0, 12, h); } });
    const m = new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: C(0xffb070), roughness: .6 }); m.userData.glow = [0, .5]; return m;
  }
  const std = (c, o = {}) => new T.MeshStandardMaterial({ color: C(c), roughness: .85, ...o });
  const glow = (c, d, n) => { const m = new T.MeshStandardMaterial({ color: 0x120c08, emissive: C(c) }); m.userData.glow = [d, n]; return m; };

  /* ---------- buildings ---------- */
  // One house style for every type, after the Luluat Al-Omran render: white stone frame, black window
  // surrounds, full-height wood-slat panels, glass balconies under black pergolas with cream shades, warm uplights.
  const FH = { office: 4.1, apts: 3.5, villas: 3.6 };
  const pick = (x, y, z, w, h, d, info) => { const p = new T.Mesh(unit, mats.stone); p.visible = false; p.position.set(x, y + h / 2, z); p.scale.set(w, h, d); p.userData = info; plot.add(p); picks.push(p); };
  const faces = (w, d) => [[0, 1, w, d / 2], [0, -1, w, d / 2], [1, 0, d, w / 2], [-1, 0, d, w / 2]]; // normal x, z, length, distance out
  // a box on a face: u runs along it, out is measured from the centre, a is the length along the face and t the depth
  const fbox = (b, m, [nx, nz], x, z, u, out, y, a, h, t) => nz ? b.box(m, x + u, y, z + nz * out, a, h, t) : b.box(m, x + nx * out, y, z + u, t, h, a);

  // Stone piers with black reveals and uplights; chosen bays get a wood-slat panel edged with light.
  function facade(b, x, z, y0, H, w, d, slats) {
    const yc = y0 + H / 2;
    faces(w, d).forEach((f, fi) => {
      const len = f[2], o = f[3], k = Math.max(2, Math.round(len / 6.5)), cw = len / k;
      for (let c = 0; c <= k; c++) {
        const u = -len / 2 + c * cw, pw = c % k ? .9 : 1.7;
        fbox(b, mats.stone, f, x, z, u, o + .1, yc, pw, H, 1.2);
        if (c % k) for (const q of [-1, 1]) fbox(b, mats.frame, f, x, z, u + q * (pw / 2 + .08), o - .05, yc, .16, H, .9);
        fbox(b, mats.strip, f, x, z, u, o + .74, y0 + .12, pw * .5, .14, .1);
      }
      for (let c = 0; c < k; c++) if (slats(c, k, fi)) {
        const sw = Math.min(2.4, cw * .36), u = -len / 2 + (c + .5) * cw + (c < k / 2 ? -1 : 1) * (cw / 2 - .6 - sw / 2);
        fbox(b, mats.slat, f, x, z, u, o - .1, yc, sw, H, .6);
        for (const q of [-1, 1]) fbox(b, mats.strip, f, x, z, u + q * (sw / 2 + .06), o + .1, yc, .08, H, .08);
      }
    });
  }
  function pergola(b, x, z, y, w, d, h = 3.2) {
    for (const [qx, qz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(mats.frame, x + qx * w / 2, y + h / 2, z + qz * d / 2, .25, h, .25);
    for (const q of [-1, 1]) b.box(mats.frame, x, y + h, z + q * d / 2, w + .25, .28, .28);
    for (let i = 0, m = Math.max(3, Math.round(w / 1.4)); i <= m; i++) b.box(mats.frame, x - w / 2 + i * w / m, y + h + .12, z, .12, .2, d + .25);
    b.box(mats.fabric, x, y + h - .18, z, w - .3, .05, d - .3);
  }
  function tower(b, x, z, y, w, d, n, fh, use, glassM, balc) {
    const L = use === 'office' ? 7 : 5, top = y + L + n * fh, core = slabGeo(w - 1.6, d - 1.6, .2, fh), F = faces(w, d);
    const lob = new T.Mesh(slabGeo(w - 1.6, d - 1.6, .2, L), glassM[0]); lob.position.set(x, y, z); plot.add(lob);
    for (let i = 0; i < n; i++) {
      const yy = y + L + i * fh, g = new T.Mesh(core, glassM[(i * 7 + 3) % 4]); g.position.set(x, yy, z); g.castShadow = true; plot.add(g);
      b.box(mats.stone, x, yy + .25, z, w + .3, .5, d + .3);
      for (const f of F) fbox(b, mats.frame, f, x, z, 0, f[3] - .55, yy + fh - .3, f[2] - .5, .3, .5); // black window heads
      pick(x, yy, z, w + 1, fh, d + 1, { floor: i + 1, y: yy - y, area: w * d, use });
    }
    facade(b, x, z, y, L + n * fh, w, d, balc ? (c, k, fi) => k > 2 && (fi > 1 ? c % 2 === 0 : c === 0 || c === k - 1) : (c, k) => c === 0 || c === k - 1);
    if (balc) for (const f of F.slice(0, 2)) { // glass balconies, each under its own pergola
      const len = f[2], k = Math.max(2, Math.round(len / 6.5)), cw = len / k, a = cw - 1.1, bd = 1.8, e = f[3] + .7, c0 = k > 2 ? 1 : 0;
      for (let i = 0; i < n; i++) for (let c = c0; c < k - c0; c++) {
        const u = -len / 2 + (c + .5) * cw, yy = y + L + i * fh;
        fbox(b, mats.stone, f, x, z, u, e + bd / 2, yy + .2, a, .4, bd);
        fbox(b, mats.rail, f, x, z, u, e + bd - .06, yy + .95, a, 1.1, .06);
        fbox(b, mats.frame, f, x, z, u, e + bd - .1, yy + fh - .2, a, .2, .2);
        for (const q of [-1, 1]) fbox(b, mats.frame, f, x, z, u + q * a / 2, e + bd - .1, yy + fh / 2, .12, fh, .12);
        fbox(b, mats.fabric, f, x, z, u, e + bd / 2, yy + fh - .34, a - .2, .05, bd - .2);
        if ((c + i) % 3 === 0) fbox(b, mats.leaf, f, x, z, u + a * .33, e + bd - .55, yy + .9, .8, 1, .7);
      }
    }
    const ew = Math.min(9, w * .3), fr = F[0]; // entrance: canopy with downlight between two slat panels
    fbox(b, mats.stone, fr, x, z, 0, fr[3] + 2, y + L - 1.2, ew, .5, 4); fbox(b, mats.strip, fr, x, z, 0, fr[3] + 2, y + L - 1.5, ew - .6, .08, 3.4);
    for (const q of [-1, 1]) fbox(b, mats.slat, fr, x, z, q * (ew / 2 + .9), fr[3] + .3, y + L / 2, 1.6, L, .5);
    b.box(mats.strip, x, y + L - .25, z, w - 1.4, .2, d - 1.4);
    // roof terrace
    b.box(mats.stone, x, top + .3, z, w + .6, .6, d + .6);
    for (const f of F) fbox(b, mats.rail, f, x, z, 0, f[3] + .25, top + 1.15, f[2] + .4, 1.1, .06);
    pergola(b, x - w * .17, z, top + .6, w * .55, d * .62, 3.4);
    b.box(mats.stone, x + w * .3, top + 2.3, z - d * .15, Math.min(7, w * .22), 3.4, Math.min(6, d * .3));
    for (let i = 0; i < 8; i++) b.ball(mats.leaf, x + rnd(-.42, .42) * w, top + 1.05, z + (i % 2 ? 1 : -1) * (d / 2 - 1), rnd(1, 1.8), .9, .9);
    return L + n * fh + 4.4;
  }
  const office = (b, s, n, x = 0, z = 0, y = 0) => tower(b, x, z, y, s, s, n, FH.office, 'office', mats.glassO, false);
  const apts = (b, s, n, x = 0, z = 0, y = 0) => tower(b, x, z, y, s * 1.2, s / 1.2, n, FH.apts, 'apts', mats.glassA, true);
  function villas(b, side, cover, n, pal) {
    const fh = FH.villas, count = Math.max(1, Math.min(30, Math.round(side * side / 330))), cols = Math.ceil(Math.sqrt(count)), rows = Math.ceil(count / cols), cw = side / cols, cd = side / rows;
    const lv = Math.max(1, Math.min(3, n));
    for (let i = 0; i < count; i++) {
      const x = -side / 2 + (i % cols + .5) * cw, z = -side / 2 + ((i / cols | 0) + .5) * cd, w = cw * Math.sqrt(cover) * .98, d = cd * Math.sqrt(cover) * .98;
      const A = [x - w * .17, w * .66, lv, z, d], B = [x + w * .33, w * .34, Math.max(1, lv - 1), z + d * .08, d * .84];
      for (const [bx, bw, f, bz, bd] of [A, B]) {
        const h = f * fh; b.box(mats.stone, bx, h / 2 + .3, bz, bw, h, bd); b.box(mats.stone, bx, h + .45, bz, bw + .4, .3, bd + .4);
        for (const q of [-1, 1]) b.box(mats.rail, bx, h + 1.15, bz + q * (bd / 2 + .1), bw + .3, 1.1, .05);
        for (let l = 0; l < f; l++) {
          const wy = .3 + l * fh, k = Math.max(1, Math.round(bw / 3.6));
          for (let c = 0; c < k; c++) for (const q of [-1, 1]) {
            const wx = bx - bw / 2 + (c + .5) * bw / k, ww = bw / k * .5, wh = l ? 2.1 : 2.6;
            b.box(mats.frame, wx, wy + 1.6, bz + q * (bd / 2 + .04), ww + .35, wh + .35, .12);
            b.box((c + l + i) % 3 ? mats.win : mats.winOff, wx, wy + 1.6, bz + q * (bd / 2 + .1), ww, wh, .06);
          }
          pick(bx, wy, bz, bw + .3, fh, bd + .3, { floor: l + 1, y: l * fh, area: bw * bd, use: 'villas', unit: i + 1 });
        }
      }
      const fz = z + d / 2, h = lv * fh, sx = A[0] - A[1] * .4; // slat panel edged with light, door under a stone canopy
      b.box(mats.slat, sx, h / 2 + .3, fz + .15, 1.4, h, .25); for (const q of [-1, 1]) b.box(mats.strip, sx + q * .76, h / 2 + .3, fz + .2, .07, h, .07);
      b.box(mats.door, sx + 1.7, 1.6, fz + .14, 1.5, 2.6, .12); b.box(mats.stone, sx + 1.7, 3.2, fz + 1, 3, .25, 2); b.box(mats.strip, sx + 1.7, 3.05, fz + 1, 2.4, .05, 1.6);
      pergola(b, B[0], B[3], B[2] * fh + .6, B[1] * .8, B[4] * .6, 2.8);
      b.box(mats.strip, A[0], .38, fz + .3, A[1] * .9, .08, .08); b.ball(mats.leaf, A[0], .7, fz + .9, A[1] * .8, .8, .9);
      for (const q of [-1, 1]) { b.box(mats.stone, x, .85, z + q * (cd / 2 - .2), cw - .3, 1.3, .3); b.box(mats.stone, x + q * (cw / 2 - .2), .85, z, .3, 1.3, cd - .3); }
      b.box(mats.pool, x + w * .3, .34, z + cd * .42 - .6, w * .28, .1, Math.max(1.2, cd * .1));
      pal.push([x - cw / 2 + 1.6, z + cd / 2 - 1.6, rnd(7, 9)]);
    }
    return lv * fh + 3.5;
  }

  /* ---------- fuel station, car park, stables, park, mall: same house style ---------- */
  const car = (b, x, z, y, ry, i) => { const s = Math.sin(ry), k = Math.cos(ry); b.box(mats.car, x, y + .75, z, 4.4, .75, 1.85, ry, 0, CARS[i % CARS.length]); b.box(mats.dark, x - .2 * k, y + 1.35, z + .2 * s, 2.4, .6, 1.6, ry); };
  const lowBlock = (b, x, z, w, d, h, info) => { // one-storey shop or clubhouse: warm glass behind stone piers, roof edge
    const g = new T.Mesh(slabGeo(w - 1.6, d - 1.6, .2, h), mats.glassO[1]); g.position.set(x, .3, z); plot.add(g);
    facade(b, x, z, .3, h, w, d, (c, k) => c === 0 || c === k - 1); b.box(mats.stone, x, h + .6, z, w + .6, .6, d + .6); pick(x, .3, z, w + 1, h, d + 1, info);
  };
  // rows of stalls 2.6 m wide, back to back across 6 m aisles; shade adds a cream canopy over each row
  function lot(b, cx, cz, w, d, y, shade) {
    b.box(mats.road, cx, y + .03, cz, w, .06, d);
    const n = Math.max(1, Math.floor(w / 2.6)), x0 = cx - n * 1.3;
    for (let zr = cz - d / 2 + 2.5, r = 0; zr + 2.5 <= cz + d / 2; zr += r % 2 ? 5 : 11, r++) {
      for (let i = 0; i < n; i++) { b.box(mats.line, x0 + i * 2.6, y + .07, zr, .12, .02, 5); if (R() < .7) car(b, x0 + (i + .5) * 2.6, zr, y, Math.PI / 2, i + r); }
      if (shade) { b.box(mats.fabric, cx, y + 2.8, zr, n * 2.6, .06, 5.4); for (let i = 0; i <= n; i += 3) b.box(mats.frame, x0 + i * 2.6, y + 1.4, zr - 2.2, .16, 2.8, .16); }
    }
  }
  function station(b, side) {
    const cw = Math.min(side * .7, 36), cd = Math.min(side * .38, 16), cz = side * .1, ch = 6, k = Math.max(2, Math.round(cw / 9));
    b.box(mats.road, 0, .33, 0, side - 1, .06, side - 1);
    for (let i = 0; i < k; i++) { // pump islands, each with two dispensers, under a stone canopy on wood-clad columns
      const x = -cw / 2 + (i + .5) * cw / k;
      b.box(mats.stone, x, .5, cz, 1.6, .35, cd * .6); b.box(mats.slat, x, ch / 2 + .3, cz, .8, ch, .8);
      for (const q of [-1, 1]) { b.box(mats.frame, x, 1.5, cz + q * cd * .17, .8, 1.9, .55); b.box(mats.lamp, x + .41, 1.9, cz + q * cd * .17, .02, .45, .4); }
    }
    b.box(mats.stone, 0, ch + .9, cz, cw, 1.2, cd); b.box(mats.strip, 0, ch + .27, cz, cw - .6, .05, cd - .6);
    for (const q of [-1, 1]) b.box(mats.slat, 0, ch + .9, cz + q * (cd / 2 + .03), cw * .5, .8, .05);
    pick(0, .3, cz, cw, ch + 1.5, cd, { floor: 1, y: 0, area: cw * cd, use: 'station', label: ['مظلة المضخات', 'Pump canopy'] });
    const sw = Math.min(side * .5, 24), sd = Math.min(side * .22, 12), sz = -side / 2 + sd / 2 + 4;
    lowBlock(b, 0, sz, sw, sd, 4.6, { floor: 1, y: 0, area: sw * sd, use: 'station', label: ['المتجر', 'Shop'] });
    pergola(b, 0, sz + sd / 2 + 2, .3, sw * .6, 3.4, 3.4);
    const px = side / 2 - 3.5, pz = side / 2 - 3.5; // price pylon
    b.box(mats.stone, px, 4.3, pz, 2.2, 8, .9); for (const q of [-1, 1]) { b.box(mats.slat, px, 3.8, pz + q * .47, 1.3, 6, .05); b.box(mats.strip, px, 7.5, pz + q * .47, 1.8, .45, .05); }
    return ch + 2;
  }
  function parking(b, side, s, n) { // n levels; the top one is open, with shades
    const fh = 3.2, w = Math.min(side * .94, s * 1.25), d = Math.min(side * .94, s * s / w), H = (n - 1) * fh;
    if (n === 1) { lot(b, 0, 0, side - 6, side - 6, .3, true); pick(0, .3, 0, side - 6, 3, side - 6, { floor: 1, y: 0, area: side * side, use: 'parking' }); return 6; }
    for (let i = 0; i < n; i++) {
      const y = .3 + i * fh;
      if (i) { b.box(mats.stone, 0, y - .2, 0, w, .4, d); for (const f of faces(w, d)) fbox(b, mats.stone, f, 0, 0, 0, f[3] - .15, y + .55, f[2], 1.1, .3); }
      lot(b, 0, 0, w - 4, d - 4, y + (i ? 0 : .02), i === n - 1);
      pick(0, y, 0, w + 1, fh, d + 1, { floor: i + 1, y: y - .3, area: w * d, use: 'parking' });
    }
    for (const f of faces(w, d)) { // stone columns, wood-slat screens in every other bay, warm uplights
      const len = f[2], o = f[3], k = Math.max(2, Math.round(len / 8)), cw = len / k;
      for (let c = 0; c <= k; c++) fbox(b, mats.stone, f, 0, 0, -len / 2 + c * cw, o - .3, .3 + H / 2, .8, H, .8);
      for (let c = 0; c < k; c++) if (c % 2 === 0) { const u = -len / 2 + (c + .5) * cw; fbox(b, mats.slat, f, 0, 0, u, o - .05, .3 + H / 2 + .5, cw * .78, H - 1, .12); fbox(b, mats.strip, f, 0, 0, u, o + .1, .45, cw * .6, .1, .1); }
    }
    b.box(mats.stone, w / 2 - 3.5, .3 + (H + 3.4) / 2, -d / 2 + 3.5, 6, H + 3.4, 6); b.box(mats.lobby, w / 2 - .45, .3 + (H + 3.4) / 2, -d / 2 + 3.5, .1, H + 2.4, 1.2); // stair and lift core
    const fr = faces(w, d)[0]; fbox(b, mats.stone, fr, 0, 0, 0, fr[3] + 2, 3.2, 9, .45, 4); fbox(b, mats.strip, fr, 0, 0, 0, fr[3] + 2, 2.95, 8.4, .06, 3.4);
    return H + 4;
  }
  function stables(b, side) {
    const bw = Math.min(side * .86, 72), bd = 10, h = 4.2, z = -side / 2 + bd / 2 + 4, k = Math.max(3, Math.floor(bw / 3.6));
    b.box(mats.stone, 0, h / 2 + .3, z, bw, h, bd); b.box(mats.stone, 0, h + .45, z + 1.3, bw + .6, .4, bd + 2.6); b.box(mats.strip, 0, h + .2, z + bd / 2 + 1.8, bw - 1, .05, .8);
    for (let i = 0; i < k; i++) { const x = -bw / 2 + (i + .5) * bw / k; b.box(mats.frame, x, 1.55, z + bd / 2 + .03, 2, 2.6, .06); b.box(mats.slat, x, 1.5, z + bd / 2 + .08, 1.6, 2.4, .06); }
    for (let i = 0; i <= k; i += 2) b.box(mats.frame, -bw / 2 + i * bw / k, h / 2 + .3, z + bd / 2 + 2.4, .18, h, .18);
    pick(0, .3, z, bw, h, bd, { floor: 1, y: 0, area: bw * bd, use: 'stables', label: ['الإسطبل', 'Stable block'] });
    const top = z + bd / 2 + 6, ad = Math.max(10, Math.min(side / 2 - 3 - top, 40)), aw = Math.max(14, Math.min(side * .56, 64)), ax = side / 2 - aw / 2 - 3, az = top + ad / 2;
    b.box(mats.arena, ax, .36, az, aw, .1, ad); // sand arena with a white rail
    for (const [x, zz, w, d] of [[ax, az - ad / 2, aw, .12], [ax, az + ad / 2, aw, .12], [ax - aw / 2, az, .12, ad], [ax + aw / 2, az, .12, ad]]) for (const y of [.8, 1.35]) b.box(mats.stone, x, y, zz, w, .12, d);
    for (let t = 0; t <= 1; t += 1 / Math.round(aw / 3)) for (const q of [-1, 1]) b.box(mats.stone, ax - aw / 2 + t * aw, .75, az + q * ad / 2, .14, 1.5, .14);
    const gw = Math.max(6, side - aw - 9); b.box(mats.grass, -side / 2 + 2 + gw / 2, .35, az, gw, .08, ad);
    const cw2 = Math.min(16, gw * .8); lowBlock(b, -side / 2 + 2 + cw2 / 2, side / 2 - 8, cw2, 9, 4.2, { floor: 1, y: 0, area: cw2 * 9, use: 'stables', label: ['النادي', 'Clubhouse'] });
    return h + 2;
  }
  function park(b, side, pal) {
    const g = side - 1, c = Math.min(12, side * .2);
    b.box(mats.grass, 0, .36, 0, g, .1, g);
    for (const [w, d, ry] of [[g, 3.2, 0], [3.2, g, 0], [g * 1.36, 2.4, Math.PI / 4], [g * 1.36, 2.4, -Math.PI / 4]]) b.box(mats.pave, 0, .43, 0, w, .04, d, ry);
    b.box(mats.stone, 0, .5, 0, c + 3, .2, c + 3); pergola(b, 0, 0, .6, c, c, 3.4); // pavilion
    const px = -side * .24, pz = side * .2, pw = side * .2, pd = side * .13; b.box(mats.stone, px, .42, pz, pw + 1, .14, pd + 1); b.box(mats.pool, px, .48, pz, pw, .06, pd);
    const kz = -side * .26, kx = side * .24; lowBlock(b, kx, kz, Math.min(10, side * .18), 7, 3.8, { floor: 1, y: 0, area: 70, use: 'park', label: ['المقهى', 'Café'] });
    for (let t = -g / 2 + 6; t < g / 2 - 3; t += 9) for (const [x, z] of [[t, 2.4], [t, -2.4], [2.4, t], [-2.4, t]]) if (Math.abs(t) > c / 2 + 2) { b.box(mats.frame, x, 2, z, .14, 3.4, .14); b.box(mats.lamp, x, 3.75, z, .35, .14, .35); }
    for (let x = -g / 2 + 5; x < g / 2 - 3; x += 11) for (let z = -g / 2 + 5; z < g / 2 - 3; z += 11) {
      const free = Math.abs(x) > 5 && Math.abs(z) > 5 && Math.abs(Math.abs(x) - Math.abs(z)) > 4 && !(Math.abs(x - px) < pw / 2 + 3 && Math.abs(z - pz) < pd / 2 + 3) && !(Math.abs(x - kx) < 9 && Math.abs(z - kz) < 8);
      if (free) R() < .65 ? pal.push([x + rnd(-2, 2), z + rnd(-2, 2), rnd(6, 9)]) : b.ball(mats.leaf, x, .8, z, rnd(2, 3.5), 1, rnd(2, 3.5));
    }
    pick(0, .3, 0, g, 1.2, g, { floor: 0, y: 0, area: side * side, use: 'park', label: ['الحديقة', 'Park'] });
    return 10;
  }
  function mall(b, side, s, n) {
    const fh = 5.5, H = n * fh, w = Math.min(side * .92, s * 1.25), d = Math.min(side * .56, s * s / w), zc = -side / 2 + d / 2 + 3, F = faces(w, d);
    b.box(mats.stone, 0, .3 + H / 2 + fh / 2, zc, w - .4, H - fh, d - .4);
    const g = new T.Mesh(slabGeo(w - 1.6, d - 1.6, .2, fh), mats.glassO[3]); g.position.set(0, .3, zc); plot.add(g); // shopfronts all round the ground floor
    for (let i = 1; i <= n; i++) b.box(mats.stone, 0, .3 + i * fh - .25, zc, w + .3, .5, d + .3);
    for (const f of F) {
      const len = f[2], o = f[3], k = Math.max(2, Math.round(len / 12)), cw = len / k;
      for (let c = 0; c <= k; c++) fbox(b, mats.stone, f, 0, zc, -len / 2 + c * cw, o + .1, .3 + H / 2, c % k ? 1 : 1.8, H, 1.2);
      for (let c = 0; c < k; c++) { const u = -len / 2 + (c + .5) * cw;
        if (n > 1 && c % 2) { fbox(b, mats.slat, f, 0, zc, u, o + .05, .3 + fh + (H - fh) / 2, cw * .7, H - fh - .6, .3); for (const q of [-1, 1]) fbox(b, mats.strip, f, 0, zc, u + q * (cw * .35 + .06), o + .25, .3 + fh + (H - fh) / 2, .08, H - fh - .6, .08); }
        for (let m = 1; m < 4; m++) fbox(b, mats.frame, f, 0, zc, u - cw / 2 + m * cw / 4, o - .55, .3 + fh / 2, .12, fh - .6, .1);
        fbox(b, mats.strip, f, 0, zc, u, o + .75, .42, cw * .4, .12, .1);
      }
    }
    const fr = F[0], aw = Math.min(22, w * .3); // glass atrium and entrance canopy
    fbox(b, mats.lobby, fr, 0, zc, 0, fr[3] + 1.5, .3 + (H + 2) / 2, aw, H + 2, 3); for (let m = 0; m <= 8; m++) fbox(b, mats.frame, fr, 0, zc, -aw / 2 + m * aw / 8, fr[3] + 3.05, .3 + (H + 2) / 2, .14, H + 2, .12);
    fbox(b, mats.stone, fr, 0, zc, 0, fr[3] + 5, fh - .6, aw + 4, .5, 7); fbox(b, mats.strip, fr, 0, zc, 0, fr[3] + 5, fh - .9, aw + 3, .06, 6.4);
    b.box(mats.stone, 0, H + .6, zc, w + .6, .6, d + .6); for (const f of F) fbox(b, mats.rail, f, 0, zc, 0, f[3] + .25, H + 1.45, f[2] + .4, 1.1, .06);
    pergola(b, -w * .2, zc, H + .9, w * .3, d * .45, 3.4); b.box(mats.winOff, w * .2, H + 1.4, zc, w * .25, .8, d * .3);
    for (let i = 0; i < n; i++) pick(0, .3 + i * fh, zc, w + 1, fh, d + 1, { floor: i + 1, y: i * fh, area: w * d, use: 'mall' });
    const ztop = zc + d / 2 + 13, zd = side / 2 - 2 - ztop; // drop-off road, then shaded parking
    b.box(mats.road, 0, .33, zc + d / 2 + 9.5, w, .06, 7); if (zd > 8) lot(b, 0, ztop + zd / 2, Math.min(side - 4, w * 1.1), zd, .3, true);
    return H + 4.4;
  }

  /* ---------- setting ---------- */
  function palmGeo() {
    const p = [], N = 8;
    for (let f = 0; f < 18; f++) {
      const a = f * 2.4, up = f < 7 ? 1.9 : f < 13 ? 1.1 : .3, L = 3.5 + (f % 3) * .3, ca = Math.cos(a), sa = Math.sin(a);
      const at = (t, s) => { const r = t * L * (1 - .12 * t), w = .42 * Math.sin(Math.PI * Math.min(1, t * .88 + .1)) * s, y = up * t - (1.1 + up * 1.05) * t * t - Math.abs(s) * .16; return [ca * r - sa * w, y, sa * r + ca * w]; };
      for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const t0 = i / N, t1 = (i + 1) / N, q = [at(t0, 0), at(t1, 0), at(t0, s), at(t1, 0), at(t1, s), at(t0, s)]; (s > 0 ? q : q.reverse()).forEach(v => p.push(...v)); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
  }
  let palmG; // [trunk, fronds], shared by the city and the plot
  function palmRow(list, parent) { // list of [x, z, height]
    if (!palmG) { palmG = [new T.CylinderGeometry(.2, .36, 1, 7), palmGeo()]; palmG.forEach(g => g.userData.keep = 1); }
    const inst = (geo, mat, f) => { const m = new T.InstancedMesh(geo, mat, list.length); m.frustumCulled = false; list.forEach((p, i) => { f(p, i); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.castShadow = true; parent.add(m); };
    inst(palmG[0], mats.trunk, p => { O.position.set(p[0], p[2] / 2, p[1]); O.rotation.set(0, 0, 0); O.scale.set(1, p[2], 1); });
    inst(palmG[1], mats.frond, (p, i) => { O.position.set(p[0], p[2], p[1]); O.rotation.set(0, i * 1.7, 0); O.scale.setScalar(.9 + (i % 5) * .07); });
  }
  function city() {
    const g = new T.Group(), b = batch(g); scene.add(g);
    const ground = new T.Mesh(new T.CircleGeometry(2600, 48), mats.sand); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
    const pale = [0xe9d3b0, 0xd4b48a, 0xf0e2c8, 0xc0996c, 0xa8835a].map(C);
    for (let i = -13; i <= 13; i++) for (let j = -13; j <= 13; j++) { // low-rise blocks on a street grid
      const cx = i * 74, cz = j * 74 - 8; if (Math.hypot(cx, cz) > 960 || (Math.abs(cx) < 110 && cz > -100 && cz < 150) || (cz > 40 && cz < 110)) continue;
      for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (R() < .12) continue; const w = rnd(15, 25), d = rnd(15, 25), h = R() < .12 ? rnd(18, 42) : rnd(6, 14); b.box(mats.town[R() * 3 | 0], cx + u * 15, h / 2, cz + v * 15, w, h, d, 0, 0, pale[R() * 5 | 0]); }
    }
    for (let i = 0; i < 46; i++) { const a = rnd(-2.5, -.55), r = rnd(900, 1500), h = rnd(60, 190) * (i % 9 ? 1 : 1.6); b.box(mats.town[R() * 3 | 0], Math.cos(a) * r, h / 2, Math.sin(a) * r, rnd(26, 46), h, rnd(26, 46), R(), 0, pale[3 + (R() * 2 | 0)]); }
    // the boulevard
    b.box(mats.road, 0, .06, 74, 3000, .1, 30); b.box(mats.pave, 0, .1, 74, 3000, .25, 5); b.box(mats.pave, 0, .1, 55, 3000, .25, 7); b.box(mats.pave, 0, .1, 93, 3000, .25, 7);
    for (let x = -620; x < 620; x += 11) for (const z of [65.3, 82.7]) b.box(mats.line, x, .13, z, 4.5, .02, .22);
    const palms = []; for (let x = -520; x <= 520; x += 13) { palms.push([x, 74, rnd(7.5, 9.5)]); if (Math.abs(x) > 8) palms.push([x + 5, 53.6, rnd(8, 11)]); palms.push([x + 2, 94.6, rnd(8, 11)]); }
    for (let i = 0; i < 70; i++) { const x = rnd(-420, 420), z = rnd(-420, 30); if (Math.abs(x) > 75 || z < -75) palms.push([x, z, rnd(6, 10)]); }
    for (let x = -520; x <= 520; x += 26) for (const z of [58.4, 89.6]) { b.box(mats.dark, x, 4.6, z, .16, 9.2, .16); b.box(mats.lamp, x, 9.2, z + (z < 74 ? 1 : -1), .35, .12, 2.2); }
    b.done();
    palmRow(palms, scene);
    [0xf2ece8, 0x1f1610, 0x5a3a22, 0xb9b0a4, 0xf2ece8, 0x3a2a1c, 0xc19a6b].forEach((c, i) => {
      const g = new T.Group(), m = std(c, { metalness: .5, roughness: .3 }), add = (mat, x, y, w, h, d) => { const o = new T.Mesh(unit, mat); o.position.set(x, y, 0); o.scale.set(w, h, d); g.add(o); };
      add(m, 0, .75, 4.6, .75, 1.9); add(mats.dark, -.2, 1.35, 2.5, .6, 1.65); add(mats.head, 2.3, .75, .1, .18, 1.7); add(mats.tail, -2.3, .8, .1, .16, 1.7);
      const dir = i % 2 ? 1 : -1; g.position.set(rnd(-260, 260), .1, 74 + (dir > 0 ? 6 + (i % 3) * 2.5 : -6 - (i % 3) * 2.5)); if (dir < 0) g.rotation.y = Math.PI; scene.add(g); cars.push({ g, v: dir * rnd(9, 15) });
    });
  }

  function init(node, opts = {}) {
    el = node; onPick = opts.onPick || onPick; onFrame = opts.onFrame; calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    ren = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    ren.setPixelRatio(Math.min(devicePixelRatio, 1.75)); ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping;
    ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
    el.appendChild(ren.domElement); scene = new T.Scene(); scene.fog = new T.Fog(0, 260, 1500); cam = new T.PerspectiveCamera(30, 1, 1, 6000);
    hemi = new T.HemisphereLight(C(0xc9d6ff), C(0x6a5034), 1); sun = new T.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .4; scene.add(hemi, sun, sun.target);
    const u = {}; ['top', 'mid', 'low', 'glow'].forEach(k => u[k] = { value: new T.Color() }); Object.assign(u, { sun: { value: SUN }, star: { value: 0 }, lin: { value: 0 } });
    const dome = () => new T.Mesh(new T.SphereGeometry(4000, 40, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: u,
      vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 p;uniform vec3 top,mid,low,glow,sun;uniform float star,lin;
        float h(vec3 q){return fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);}
        void main(){vec3 d=normalize(p);float y=max(d.y,0.);vec3 c=mix(low,mid,smoothstep(0.,.2,y));c=mix(c,top,smoothstep(.12,.62,y));
        float s=max(dot(d,sun),0.);c+=glow*(pow(s,6.)*.22+pow(s,60.)*.3*(1.-star)+smoothstep(.9995,.9998,s)*(1.-star));
        vec3 g=floor(d*260.);c+=star*step(.9972,h(g))*smoothstep(.08,.4,y)*h(g+3.)*.8;
        gl_FragColor=vec4(c,1.);if(lin>0.)gl_FragColor=linearToOutputTexel(vec4(pow(c,vec3(2.2))*lin,1.));}` }));
    sky = { u, mesh: dome() }; scene.add(sky.mesh);
    const S = surfaces();
    mats = {
      glassO: glass(FH.office), glassA: glass(FH.apts), stone: worldTex(std(0xffffff, { roughness: .78, emissive: C(0xffd2a0) }), S.stone, 2.4), frame: std(0x1b1714, { roughness: .45, metalness: .35 }),
      fabric: std(0xf4e8d0, { roughness: .9, side: T.DoubleSide, emissive: C(0xffd8a0) }), slat: slats(),
      rail: new T.MeshStandardMaterial({ color: C(0xcdc0ae), transparent: true, opacity: .32, metalness: .6, roughness: .1 }), dark: std(0x2a1e14, { roughness: .5 }), door: std(0x5a3418, { roughness: .6 }), leaf: std(0x5f7a3c), car: std(0xffffff, { metalness: .5, roughness: .35 }), grass: worldTex(std(0xffffff), S.grass, 3), arena: worldTex(std(0xffffff), S.sand, 4),
      pool: std(0x3fa2a8, { roughness: .08, metalness: .3 }), sand: worldTex(std(0xf3ebdf), S.sand, 9), road: worldTex(std(0x8a8a8a), S.asphalt, 4), pave: worldTex(std(0xffffff), S.pavers, 2.4), line: std(0xf7edda), trunk: std(0x8a6450), frond: std(0x66733f, { side: T.DoubleSide, roughness: .7 }),
      lobby: glow(0xffb473, .55, 1.5), strip: glow(0xffc48a, .9, 2.4), lamp: glow(0xffd9a8, .25, 3), head: glow(0xfff0d8, 1, 2.6), tail: glow(0xff3a2a, .8, 1.8), win: glow(0xffb26b, .75, 1.7), winOff: std(0x3a2c20, { metalness: .8, roughness: .12 })
    };
    mats.stone.userData.glow = [0, .09]; mats.fabric.userData.glow = [.04, .55]; // at night the stone is floodlit and the shades glow from below
    const wtex = tex(128, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 22) for (let x = 6; x < w; x += 20) if (R() < .4) { g.fillStyle = ['#ffb56e', '#ffd7a4', '#ff9d5c'][R() * 3 | 0]; g.fillRect(x, y, 8, 11); } });
    mats.town = [0, 1, 2].map(i => { const t = wtex.clone(); t.needsUpdate = true; t.offset.x = i * .3; const m = new T.MeshStandardMaterial({ roughness: .9, emissive: 0xffffff, emissiveMap: t }); m.userData.glow = [.12, 1]; return m; });
    city(); plot = new T.Group(); scene.add(plot);
    mark = new T.Group(); mark.add(new T.Mesh(unit, new T.MeshBasicMaterial({ color: 0xe8b878, transparent: true, opacity: .38, depthWrite: false, toneMapped: false })), new T.LineSegments(new T.EdgesGeometry(unit), new T.LineBasicMaterial({ color: 0xfff0d8, toneMapped: false }))); mark.visible = false; scene.add(mark);
    light(false); pointer();
    new ResizeObserver(resize).observe(el); new IntersectionObserver(e => visible = e[0].isIntersecting).observe(el);
    const ck = new T.Clock(); if (!opts.manual) (function loop() { requestAnimationFrame(loop); const dt = Math.min(ck.getDelta(), .05); if (visible && !document.hidden) frame(dt); })();
  }

  function light(n) {
    night = n; const k = SKY[n ? 'night' : 'day'], u = sky.u;
    ['top', 'mid', 'low', 'glow'].forEach(c => u[c].value.setHex(k[c])); u.star.value = k.star;
    if (!envs[n]) { const s = new T.Scene(), g = new T.PMREMGenerator(ren); u.lin.value = k.env; const m = sky.mesh.clone(); m.scale.setScalar(.01); s.add(m); envs[n] = g.fromScene(s, .01, .1, 100).texture; u.lin.value = 0; g.dispose(); }
    scene.environment = envs[n]; scene.fog.color.setHex(k.fog); hemi.intensity = k.hemi; sun.intensity = k.sun; sun.color.copy(C(k.sunC)); ren.toneMappingExposure = k.exp;
    const all = Object.values(mats).flat(); all.forEach(m => { if (m.userData.glow) m.emissiveIntensity = m.userData.glow[n ? 1 : 0]; if (m.userData.lit) m.emissiveIntensity = n ? 1.7 : .5; });
    ren.shadowMap.needsUpdate = true;
  }

  function build({ type, area, coverage, floors }) {
    plot.traverse(o => { if (o.geometry && o.geometry !== unit && !o.geometry.userData.keep) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
    plot.clear(); picks = []; choose(null); seed = 99;
    const side = Math.sqrt(area), s = Math.max(9, Math.sqrt(area * coverage)), b = batch(plot), n = Math.max(1, floors | 0), pal = []; let H, W = side;
    b.box(mats.pave, 0, .15, 0, side + 10, .3, side + 10);
    for (const [x, z, w, d] of [[0, 1, side, .35], [0, -1, side, .35], [1, 0, .35, side], [-1, 0, .35, side]]) b.box(mats.edge || (mats.edge = glowEdge()), x * side / 2, .36, z * side / 2, w, .14, d);
    if (type === 'villas') H = villas(b, side, coverage, n, pal);
    else if (type === 'station') H = station(b, side);
    else if (type === 'parking') H = parking(b, side, s, Math.min(8, n));
    else if (type === 'stables') H = stables(b, side);
    else if (type === 'park') H = park(b, side, pal);
    else if (type === 'mall') H = mall(b, side, s, Math.min(4, n));
    else if (type === 'apts') { const t = Math.min(s, side / 1.22); H = apts(b, t, n, 0, 0, .3); W = t * 1.2; }
    else if (type === 'mixed') {
      const p = Math.min(side * .96, s * 1.12), ph = 11, a = s * .46; // two towers on a shopping podium
      const pod = new T.Mesh(slabGeo(p - 1.6, p - 1.6, .2, ph), mats.glassO[2]); pod.position.y = .3; plot.add(pod); pick(0, .3, 0, p + 1, ph, p + 1, { floor: 0, y: 0, area: p * p, use: 'shops' });
      facade(b, 0, 0, .3, ph, p, p, (c, k) => c % 3 === 1); b.box(mats.stone, 0, .3 + ph * .55, 0, p + .3, .5, p + .3);
      b.box(mats.stone, 0, ph + .6, 0, p + 1.4, .6, p + 1.4); for (const f of faces(p, p)) fbox(b, mats.rail, f, 0, 0, 0, f[3] + .6, ph + 1.45, f[2] + 1.2, 1.1, .06);
      for (let i = 0; i < 12; i++) b.ball(mats.leaf, rnd(-p, p) * .44, ph + 1.3, rnd(-p, p) * .44, 2.4, 1.2, 2.4);
      H = ph + Math.max(office(b, a, n, -p * .23, -p * .18, ph), apts(b, a, Math.max(1, Math.round(n * .68)), p * .22, p * .18, ph)); W = p;
    } else { H = office(b, s, n, 0, 0, .3); W = s; }
    for (let i = 0, r = side / 2 + 3; i < 4; i++) b.ball(mats.leaf, (i % 2 ? 1 : -1) * r, .7, (i < 2 ? 1 : -1) * r, 3, .9, 3);
    for (let t = -side / 2 + 4; t < side / 2; t += 17) for (const [x, z] of [[t, side / 2 + 3.5], [t, -side / 2 - 3.5], [side / 2 + 3.5, t], [-side / 2 - 3.5, t]]) pal.push([x, z, rnd(7, 9.5)]);
    for (const q of [-1, 1]) { b.box(mats.grass, 0, .34, q * (side / 2 + 3.4), side + 9.4, .06, 2.6); b.box(mats.grass, q * (side / 2 + 3.4), .34, 0, 2.6, .06, side + 4.2); } // planted verge round the plot
    for (let t = -side / 2 + 1.5; t < side / 2; t += 5.5) if ((t + side / 2 - 4 + 170) % 17 > 3) for (const [x, z] of [[t, side / 2 + 3.4], [t, -side / 2 - 3.4], [side / 2 + 3.4, t], [-side / 2 - 3.4, t]]) b.ball(mats.leaf, x, .75, z, rnd(1.3, 2), rnd(.9, 1.3), rnd(1.2, 1.8));
    for (let t = -side / 2 + 3; t < side / 2; t += 8) for (const q of [-1, 1]) for (const [x, z] of [[t, q * (side / 2 + 1.6)], [q * (side / 2 + 1.6), t]]) { b.box(mats.frame, x, 1, z, .2, 1.3, .2); b.box(mats.lamp, x, 1.72, z, .26, .14, .26); } // bollards
    b.done(); palmRow(pal, plot); size = { H, W: type === 'villas' ? side * .95 : W };
    const q = Math.max(H, side, 60) * 1.15; Object.assign(sun.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: 1, far: 900 }); sun.shadow.camera.updateProjectionMatrix(); sun.position.copy(LIGHT).multiplyScalar(420); sun.target.position.set(0, H * .3, 0);
    light(night); grow = calm ? 1 : 0; fit();
  }
  const glowEdge = () => { const m = glow(0xffb050, 1.6, 2.6); m.emissiveIntensity = night ? 2.6 : 1.6; return m; };

  function fit() { // keep the whole building inside the free part of the screen
    if (!cam || !el.clientHeight) return; const t = Math.tan(cam.fov * Math.PI / 360);
    dist = Math.max(size.H / (2 * t * view.v), size.W * 1.4 / (2 * t * cam.aspect * view.w), 60);
  }
  function resize() {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; ren.setSize(w, h, false); cam.aspect = w / h;
    cam.setViewOffset(w, h, view.x * w, view.y * h, w, h); cam.updateProjectionMatrix(); fit();
  }
  function frame(dt = 0) {
    if (grow < 1) { grow = Math.min(1, grow + dt / 1.3); plot.scale.y = Math.max(.01, 1 - (1 - grow) ** 3); ren.shadowMap.needsUpdate = true; } else if (plot.scale.y !== 1) { plot.scale.y = 1; ren.shadowMap.needsUpdate = true; }
    if (!calm) { azV += ((drag ? 0 : .035) - azV) * Math.min(1, dt * 2); if (!drag) az += azV * dt; }
    cars.forEach(c => { c.g.position.x += c.v * dt; if (Math.abs(c.g.position.x) > 300) c.g.position.x = -Math.sign(c.v) * 300; });
    const e = .1 + .17 * Math.max(0, 1 - size.H / 34), ty = size.H * .5; cam.position.set(Math.sin(az) * Math.cos(e) * dist, Math.max(3, ty * .62 + Math.sin(e) * dist), Math.cos(az) * Math.cos(e) * dist); cam.lookAt(0, ty, 0);
    scene.fog.near = dist * 1.15; scene.fog.far = dist + 1500;
    ren.render(scene, cam); if (onFrame) onFrame();
  }
  function choose(p) { sel = p; mark.visible = !!p; if (p) { mark.position.copy(p.position); mark.scale.copy(p.scale).multiplyScalar(1.015); } onPick(p && p.userData); }
  let drag = null;
  function pointer() {
    const d = ren.domElement, ray = new T.Raycaster(); d.style.touchAction = 'pan-y'; // the page still scrolls under a finger
    d.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, az, m: 0 }; });
    addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; drag.m = Math.max(drag.m, Math.hypot(dx, e.clientY - drag.y)); az = drag.az - dx * .006; });
    addEventListener('pointercancel', () => drag = null);
    addEventListener('pointerup', e => {
      const g = drag; drag = null; if (!g || g.m > 6) return; const r = d.getBoundingClientRect();
      ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, cam); const h = ray.intersectObjects(picks)[0]; choose(h ? h.object : null);
    });
  }
  function anchor() { // screen point beside the chosen floor
    if (!sel) return null; const p = sel.position.clone().project(cam); return { x: (p.x + 1) / 2 * el.clientWidth, y: (1 - p.y) / 2 * el.clientHeight };
  }
  return { init, build, light, frame, anchor, turn: a => { az += a; }, pickFloor: f => choose(picks.find(p => p.userData.floor === f) || null), layout: v => { view = v; resize(); }, get night() { return night; } };
})();

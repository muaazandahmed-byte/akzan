// 3D preview: a building on its plot, on a Riyadh boulevard in clear daylight or at night.
window.World = (() => {
  const T = THREE, C = h => new T.Color(h).convertSRGBToLinear(), rnd = (a, b) => a + R() * (b - a);
  let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // same city on every visit
  const SKY = {
    day: { top: 0x2563ae, mid: 0x78aedd, low: 0xd8e6ee, glow: 0xfff4dc, star: 0, env: 1.05, sun: 3.7, sunC: 0xffedd2, hemi: .22, exp: .92, fog: 0xc9d8e0 },
    night: { top: 0x02060f, mid: 0x08132b, low: 0x1e2b4f, glow: 0x2a3654, star: 1, env: 1, sun: .42, sunC: 0xc8d6ff, hemi: .3, exp: 1.2, fog: 0x121c33 }
  };
  const CARS = [0xf4f4f2, 0x17181a, 0x3c4046, 0xb4b7ba, 0xe9e9e6, 0x5d2420, 0x8a8f94].map(C);
  const LIGHT = new T.Vector3(-.8, .7, .5).normalize(), SUN = LIGHT; // the sky's sun is the one that casts the shadows
  let fx, zk = 1, zkTo = 1, tgt, tgtTo, cityG, el, ren, scene, cam, sun, hemi, sky, envs = {}, mats, plot, mark, cars = [], picks = [], onPick = () => {}, onFrame;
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
  const NOISE = `float h1(float n){return fract(sin(n*12.9898)*43758.5453);} float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
  // texture by world position, so a stretched box shows stone, paving or asphalt at its true size
  function worldTex(m, map, metres, bump = .02) { m.map = map; m.userData.ws = { value: 1 / metres }; m.userData.wb = { value: bump }; m.onBeforeCompile = worldUV; return m; }
  function worldUV(sh) {
    sh.uniforms.wScale = this.userData.ws; sh.uniforms.wBump = this.userData.wb;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      vec4 wp4 = vec4(transformed, 1.0); vec3 wn = objectNormal;
      #ifdef USE_INSTANCING
        wp4 = instanceMatrix * wp4; wn = mat3(instanceMatrix) * wn;
      #endif
      vWP = (modelMatrix * wp4).xyz; vWN = mat3(modelMatrix) * wn;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform float wScale, wBump; float wH;\n' + NOISE).replace('#include <map_fragment>', `vec3 an = abs(normalize(vWN));
      vec2 wuv = an.y > max(an.x, an.z) ? vWP.xz : an.x > an.z ? vWP.zy : vWP.xy;
      vec4 wt = mapTexelToLinear(texture2D(map, wuv * wScale)); wH = wt.g; diffuseColor *= wt;
      diffuseColor.rgb *= .8 + .16 * vn(wuv * .11) + .1 * vn(wuv * .7) + .06 * vn(wuv * 5.); // patches of wear, so the tile never shows
      if (an.y < .5) diffuseColor.rgb *= (.88 + .12 * vn(vec2(wuv.x * 1.7, wuv.y * .09))) * (.72 + .28 * smoothstep(0., 3.5, vWP.y)); // rain streaks, and dust near the ground
      else diffuseColor.rgb *= vec3(.88, .86, .81); // dust settles on flat tops
      #ifdef GROUND
        vec2 sq = vec2(vWP.x, vWP.z + 8.) / 74., sd = abs(abs(fract(sq) - .5)) * 74.; float s0 = min(sd.x, sd.y), aa = fwidth(s0) + .05, away = length(vWP.xz);
        float city = (abs(vWP.x) < 105. && vWP.z > -113. && vWP.z < 60.) ? 0. : smoothstep(1500., 1000., away), al = sd.x < sd.y ? vWP.z : vWP.x;
        float road = (1. - smoothstep(5. - aa, 5. + aa, s0)) * city, walk = (1. - smoothstep(8.6 - aa, 8.6 + aa, s0)) * city;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .31, .28) * (.8 + .4 * wt.g), walk * .85);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .077, .082) * (.7 + .5 * vn(wuv * .5) + .3 * wt.g), road);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6), road * (1. - smoothstep(.1, .1 + aa, s0)) * step(.55, fract(al / 6.)) * step(max(sd.x, sd.y), 28.) * exp(-aa * 3.));
      #endif`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), ga = cross(py, normal), gb = cross(normal, px); float dt = dot(px, ga); // relief from the texture itself
        normal = normalize(abs(dt) * normal - sign(dt) * wBump * (dFdx(wH) * ga + dFdy(wH) * gb)); }`);
  }
  // city blocks: windows, shop fronts, parapets and roofs drawn by the shader at their true size on every plain box
  function townTex(sh) {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL, vLN, vS; varying float vId;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vL = position * vS; vL.y += vS.y * .5; vLN = normal; vId = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9, 78.2))) * 437.5);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL, vLN, vS; varying float vId; float tWin, tLit;\n' + NOISE).replace('#include <map_fragment>', `float id = floor(vId * 997. + .5); vec2 c = abs(vLN.x) > .5 ? vec2(vL.z, vS.z) : vec2(vL.x, vS.x); tWin = tLit = 0.;
      if (abs(vLN.y) < .5) {
        float tall = step(45., vS.y), st = h1(id), nb = max(2., floor(c.y / mix(2.8, 4.4, h1(id + 1.)))), nf = max(1., floor(vS.y / 3.6));
        vec2 g = vec2((c.x / c.y + .5) * nb, vL.y / vS.y * nf), cell = floor(g), f = abs(fract(g) - .5), fw = fwidth(g) + .001;
        vec2 hs = mix(vec2(mix(.18, .4, st), mix(.24, .33, h1(id + 2.))), vec2(.45, .4), tall); if (st > .72) hs.x = .5; // punched windows, or bands
        float shop = (1. - step(1., cell.y)) * step(.4, h1(id + 4.)); hs = mix(hs, vec2(.44, .4), shop);
        vec2 e = smoothstep(hs + fw, hs - fw, f); float blur = smoothstep(.35, 1.1, max(fw.x, fw.y)), has = step(.1, h2(cell + id));
        vec2 e2 = smoothstep(hs + .07 + fw, hs + .07 - fw, f); float r = h2(cell * 1.7 + id * 3.1);
        tWin = mix(e.x * e.y * has, hs.x * hs.y * 3.6, blur); tLit = mix(step(.62, r), .3, blur) * (.35 + .65 * r);
        diffuseColor.rgb *= (.8 + .3 * vn(c * .25 + id)) * (.87 + .13 * vn(vec2(c.x * 1.3 + id, vL.y * .12))) * (.6 + .4 * smoothstep(0., 7., vL.y)) * (1. - .22 * e2.x * e2.y * has * (1. - blur)) * (1. - .14 * (1. - blur) * smoothstep(.44, .5, abs(fract(g.y) - .5)));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.035, .05, .065), vec3(.16, .17, .17), step(.7, r) * (1. - tall)), tWin);
      } else { vec2 ed = vS.xz * .5 - abs(vL.xz); float d = min(ed.x, ed.y); // roof: a parapet, its shade, then dusty screed
        diffuseColor.rgb = mix(vec3(.4, .385, .36) * (.7 + .5 * vn(vL.xz * .35 + id)), diffuseColor.rgb, .25) * (d < .4 ? 1.15 : .55 + .45 * smoothstep(.4, 2.4, d)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .12, tWin);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, .35, tWin);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= tWin * tLit;');
  }
  function leaflets(sh) { // a palm leaf is a rib with thin blades: cut the gaps out of the plain surface, and let them close with distance
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLf = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLf;').replace('#include <map_fragment>', `float lb = vLf.x * 30. - abs(vLf.y) * 3., lw = fwidth(lb), lf = fract(lb);
      if (abs(vLf.y) > .1 && lf > mix(.5, 1., smoothstep(.15, .8, lw))) discard; diffuseColor.rgb *= mix(.55 + .9 * lf, 1., smoothstep(.15, .8, lw)) * (.75 + .4 * vLf.x);`);
  }
  // no two panes sit perfectly flat, so each one catches a slightly different piece of the sky
  function paneTilt(sh) {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFl = modelMatrix[3].y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFl;\n' + NOISE).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 pc = vec2(floor(vUv.x * 8.), floor(vFl * 2.)); normal = normalize(normal + (vec3(h2(pc), h2(pc + 7.3), h2(pc + 13.1)) - .5) * .05); }`);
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
    const asphalt = tex(N, N, g => noise(g, '#5b5e5f', .35, 9000));
    const sand = tex(N, N, g => noise(g, '#cfc0a4', .22, 7000));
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
        g.fillStyle = '#a3b0b8'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(16,24,32,${.05 + R() * .35})`; g.fillRect(i * 64, 0, 64, h); if (R() < .3) { g.fillStyle = `rgba(214,214,206,${.25 + R() * .3})`; g.fillRect(i * 64, 0, 64, 20 + R() * 60); } } // some blinds half down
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
      const m = new T.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, metalness: .82, roughness: .07 }); m.userData.lit = 1; m.onBeforeCompile = paneTilt; return m;
    });
  }
  function slats() { // vertical wood slats; the same texture glows warm at night as if lit from the base
    const map = tex(256, 64, (g, w, h) => { g.fillStyle = '#2e1a0c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = `hsl(${29 + R() * 6},${28 + R() * 10}%,${23 + R() * 9}%)`; g.fillRect(i * 16 + 2, 0, 12, h); } });
    const m = new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: C(0xffb070), roughness: .6 }); m.userData.glow = [0, .5]; return m;
  }
  const std = (c, o = {}) => new T.MeshStandardMaterial({ color: C(c), roughness: .85, ...o });
  const glow = (c, d, n, o = {}) => { const m = new T.MeshStandardMaterial({ color: 0x120c08, emissive: C(c), ...o }); m.userData.glow = [d, n]; return m; };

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
        if ((c + i) % 3 === 0) { const l = u + a * .33, o = e + bd - .6; b.ball(mats.leaf, f[1] ? x + l : x + f[0] * o, yy + .85, f[1] ? z + f[1] * o : z + l, .95, 1.1, .95); }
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
    const yx = side * .25, yz = side * .24; lay(b, mats.arena, yx, yz, side * .2, side * .17, .41); // play area: swings, slide, climbing balls
    for (const q of [-1, 1]) { b.box(mats.frame, yx - 3 + q * 2.4, 1.8, yz, .16, 3, .16); b.box(mats.door, yx - 3 + q, 1, yz, .7, .1, .4); for (const e of [-.3, .3]) b.box(mats.frame, yx - 3 + q + e, 2.1, yz, .05, 2.2, .05); } b.box(mats.frame, yx - 3, 3.3, yz, 5, .16, .16);
    b.box(mats.slat, yx + 3.4, 1.5, yz - 1, 1.8, 2.4, 1.8); b.box(mats.fabric, yx + 5.9, 1.5, yz - 1, 3.8, .12, 1.1, 0, -.62); b.box(mats.fabric, yx + 3.4, 4, yz - 1, 2.6, .1, 2.6); for (let i = 0; i < 3; i++) b.ball([mats.court, mats.door, mats.pool][i], yx - 4 + i * 2, .9, yz + 3.6, 1.2, 1.2, 1.2);
    for (let t = -g / 2 + 6; t < g / 2 - 3; t += 9) for (const [x, z] of [[t, 2.4], [t, -2.4], [2.4, t], [-2.4, t]]) if (Math.abs(t) > c / 2 + 2) { b.box(mats.frame, x, 2, z, .14, 3.4, .14); b.box(mats.lamp, x, 3.75, z, .35, .14, .35); }
    for (let x = -g / 2 + 5; x < g / 2 - 3; x += 11) for (let z = -g / 2 + 5; z < g / 2 - 3; z += 11) {
      const free = Math.abs(x) > 5 && Math.abs(z) > 5 && Math.abs(Math.abs(x) - Math.abs(z)) > 4 && !(Math.abs(x - px) < pw / 2 + 3 && Math.abs(z - pz) < pd / 2 + 3) && !(Math.abs(x - kx) < 9 && Math.abs(z - kz) < 8) && !(Math.abs(x - yx) < side * .1 + 2 && Math.abs(z - yz) < side * .085 + 2);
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
  /* ---------- the other projects in the list ---------- */
  const at = (use, area, ar, en) => ({ floor: 1, y: 0, area, use, label: [ar, en] });
  const lay = (b, m, x, z, w, d, y = .36) => b.box(m, x, y, z, w, .08, d); // a flat surface: grass, sand, road, paving
  const pool = (b, x, z, w, d) => { lay(b, mats.stone, x, z, w + 1.6, d + 1.6, .4); lay(b, mats.pool, x, z, w, d, .47); };
  const cyl = (m, x, y, z, r, h) => { const c = new T.Mesh(new T.CylinderGeometry(r, r, h, 24), m); c.position.set(x, y + h / 2, z); c.castShadow = c.receiveShadow = true; plot.add(c); };
  const shade = (b, x, z, n) => { for (let i = 0; i < n; i++) { const u = x + (i - (n - 1) / 2) * 3.6; b.box(mats.frame, u, 1.6, z, .1, 2.6, .1); b.box(mats.fabric, u, 2.9, z, 2.6, .08, 2.6); b.box(mats.fabric, u + .8, .7, z, .7, .15, 1.9); } }; // sunbeds under umbrellas
  const truck = (b, x, z, f, len = 11) => { b.box(mats.stone, x, 2.5, z, 2.5, 2.9, len); b.box(mats.car, x, 1.9, z + f * (len / 2 + 1.3), 2.4, 2.5, 2, 0, 0, CARS[R() * 7 | 0]); b.box(mats.winOff, x, 2.5, z + f * (len / 2 + 2.33), 2, .9, .06); b.box(mats.dark, x, .75, z + f, 2.3, .6, len + 2); };
  const wall = (b, side) => { for (const f of faces(side - 1, side - 1)) for (const q of f[1] === 1 ? [-1, 1] : [0]) fbox(b, mats.stone, f, 0, 0, q * side * .32, f[3] - .1, 1.1, q ? side * .34 : f[2], 1.8, .3); }; // open in the middle of the front
  // floors of glass between stone piers, with a plain roof: shops, schools, clinics, podiums
  function block(b, x, z, w, d, n, fh, use, name, y = .3) {
    for (let i = 0; i < n; i++) {
      const yy = y + i * fh, g = new T.Mesh(slabGeo(w - 1.6, d - 1.6, .2, fh), mats.glassO[(i * 5 + 1) % 4]); g.position.set(x, yy, z); g.castShadow = true; plot.add(g);
      if (i) b.box(mats.stone, x, yy, z, w + .3, .6, d + .3);
      pick(x, yy, z, w + 1, fh, d + 1, { floor: i + 1, y: yy - .3, area: w * d, use, ...(name && n === 1 ? { label: name } : {}) });
    }
    facade(b, x, z, y, n * fh, w, d, (c, k) => c === 0 || c === k - 1); b.box(mats.stone, x, y + n * fh + .3, z, w + .7, .6, d + .7); if (use !== 'hospital') b.box(mats.winOff, x + w * .2, y + n * fh + 1.1, z, w * .22, 1, d * .3); // the clinic roof holds the helipad
    return y + n * fh;
  }
  // a hall with roller doors on its front (f = 1 or -1): warehouses, factories, workshops
  function shed(b, x, z, w, d, h, f, doors, info, dw = 4) {
    b.box(mats.stone, x, .3 + h / 2, z, w, h, d); b.box(mats.frame, x, .8, z, w + .12, 1, d + .12); b.box(mats.stone, x, h + .55, z, w + .9, .5, d + .9); b.box(mats.strip, x, h + .2, z + f * (d / 2 + .3), w - .6, .08, .1);
    for (const s of faces(w, d)) for (let c = 0, k = Math.max(2, Math.round(s[2] / 6)); c <= k; c++) fbox(b, mats.stone, s, x, z, -s[2] / 2 + c * s[2] / k, s[3] + .12, .3 + h / 2, .6, h, .4);
    for (let i = 0; i < doors; i++) { const u = x + ((i + .5) / doors - .5) * w * .94, zz = z + f * (d / 2 + .1), dh = Math.min(h - 1.2, 4.6); b.box(mats.frame, u, .3 + dh / 2, zz, dw + .5, dh + .3, .3); b.box(mats.shut, u, .3 + dh / 2, zz + f * .12, dw, dh, .14); for (let r = 1; r < 6; r++) b.box(mats.frame, u, .3 + r * dh / 6, zz + f * .2, dw, .05, .04); b.box(mats.strip, u, dh + .75, zz + f * .2, dw * .6, .1, .1); }
    for (let i = 0, k = Math.max(2, Math.round(w / 11)); i < k; i++) b.box(mats.winOff, x + ((i + .5) / k - .5) * w, h + .9, z, 1.6, .3, d * .7); // skylights
    pick(x, .3, z, w + 1, h + 1, d + 1, info); return h + .8;
  }
  // a small house with a glass front, a slat panel and a shaded porch: chalets and resort rooms
  function cabin(b, x, z, w, d, info) {
    const h = 3.6; b.box(mats.stone, x, .3 + h / 2, z, w, h, d); b.box(mats.stone, x, h + .5, z + .5, w + .9, .35, d + 1.9); b.box(mats.strip, x, h + .28, z + d / 2 + .7, w - .4, .06, .5);
    b.box(mats.frame, x - w * .14, 1.75, z + d / 2 + .05, w * .56, 2.8, .12); b.box(mats.win, x - w * .14, 1.75, z + d / 2 + .12, w * .5, 2.5, .06); b.box(mats.slat, x + w * .34, .3 + h / 2, z + d / 2 + .1, w * .22, h, .2);
    for (const q of [-1, 1]) b.box(mats.frame, x + q * (w / 2 + .2), .3 + h / 2, z + d / 2 + 1.2, .16, h, .16); pick(x, .3, z, w + .4, h, d + .4, info);
  }
  function podium(b, p, ph) { // shops under towers
    const pod = new T.Mesh(slabGeo(p - 1.6, p - 1.6, .2, ph), mats.glassO[2]); pod.position.y = .3; plot.add(pod); pick(0, .3, 0, p + 1, ph, p + 1, { floor: 0, y: 0, area: p * p, use: 'shops' });
    facade(b, 0, 0, .3, ph, p, p, (c, k) => c % 3 === 1); b.box(mats.stone, 0, .3 + ph * .55, 0, p + .3, .5, p + .3);
    b.box(mats.stone, 0, ph + .6, 0, p + 1.4, .6, p + 1.4); for (const f of faces(p, p)) fbox(b, mats.rail, f, 0, 0, 0, f[3] + .6, ph + 1.45, f[2] + 1.2, 1.1, .06);
    for (let i = 0; i < 12; i++) b.ball(mats.leaf, rnd(-p, p) * .44, ph + 1.3, rnd(-p, p) * .44, 2.4, 1.2, 2.4);
  }
  // each draws itself on a square plot and returns [height, width] for the camera
  const MORE = {
    lots(b, side, s, n, pal) { // a subdivision before building: road, kerbs, corner posts, a sign on each plot
      const road = 10, k = Math.max(2, Math.round((side - 4) / 15)), w = (side - 4) / k, d = (side - road) / 2 - 3; lay(b, mats.road, 0, 0, side - 1, road - 2); lay(b, mats.line, 0, 0, side - 8, .16, .41);
      for (const q of [-1, 1]) for (let i = 0; i < k; i++) {
        const x = -side / 2 + 2 + (i + .5) * w, z = q * (road / 2 + 1 + d / 2); lay(b, mats.arena, x, z, w - 1, d);
        for (const e of [-1, 1]) { b.box(mats.stone, x, .5, z + e * d / 2, w - 1, .4, .25); b.box(mats.stone, x + e * (w - 1) / 2, .5, z, .25, .4, d); for (const g of [-1, 1]) { b.box(mats.stone, x + e * (w - 1) / 2, 1, z + g * d / 2, .5, 1.4, .5); b.box(mats.lamp, x + e * (w - 1) / 2, 1.78, z + g * d / 2, .4, .14, .4); } }
        const sz = z - q * (d / 2 - 1.6); b.box(mats.frame, x, 1.3, sz, .14, 2, .14); b.box(mats.stone, x, 2.4, sz, 2.4, 1.3, .16); b.box(mats.slat, x, 2.4, sz - q * .1, 1.7, .7, .06);
        pick(x, .3, z, w - 1, 1.2, d, at('lots', (w - 1) * d, `قطعة ${(q > 0 ? 0 : k) + i + 1}`, `Plot ${(q > 0 ? 0 : k) + i + 1}`)); if (i) pal.push([x - w / 2, q * (road / 2 + .2), rnd(6, 8)]);
      }
      return [7, side * .95];
    },
    blocks(b, side, s, n) { // four apartment buildings round a garden
      const w = side * .37, g = side * .27; lay(b, mats.grass, 0, 0, side * .3, side * .8); lay(b, mats.grass, 0, 0, side * .8, side * .16); pool(b, 0, 0, side * .16, side * .07);
      return [Math.max(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => tower(b, x * g, z * g, .3, w, w * .72, n, FH.apts, 'apts', mats.glassA, true))), side * .92];
    },
    townhouse(b, side, s, n, pal) { // attached homes in two rows, facing a shared street
      const fh = FH.villas, k = Math.max(2, Math.round((side - 6) / 7.5)), w = (side - 6) / k, d = Math.min(14, side / 2 - 12), z0 = 11 + d / 2 - 1; lay(b, mats.road, 0, 0, side - 1, 7); lay(b, mats.line, 0, 0, side - 8, .16, .41);
      for (const q of [-1, 1]) for (let i = 0; i < k; i++) {
        const x = -side / 2 + 3 + (i + .5) * w, out = i % 2 ? .9 : 0, z = q * (z0 - out / 2), dd = d + out, fz = q * (z0 - d / 2 - out), h = n * fh, no = (q > 0 ? 0 : k) + i + 1;
        b.box(mats.stone, x, .3 + h / 2, z, w - .1, h, dd); b.box(mats.stone, x - w / 2, .6 + h / 2, z, .35, h + .8, dd + .7); b.box(mats.stone, x, h + .4, z, w, .3, dd + .3); b.box(mats.rail, x, h + 1.1, fz - q * .1, w - .4, 1, .05);
        for (let l = 0; l < n; l++) { const y = .3 + l * fh; for (const [zz, o] of [[fz, -q], [q * (z0 + d / 2), q]]) { b.box(mats.frame, x + w * .16, y + 1.75, zz + o * .05, w * .5, 2.7, .12); b.box((i + l) % 3 ? mats.win : mats.winOff, x + w * .16, y + 1.75, zz + o * .12, w * .44, 2.4, .06); } if (l) { b.box(mats.stone, x + w * .16, y + .1, fz - q * .8, w * .56, .25, 1.5); b.box(mats.rail, x + w * .16, y + .75, fz - q * 1.5, w * .56, 1, .05); } pick(x, y, z, w, fh, dd + .4, { floor: l + 1, y: l * fh, area: w * dd, use: 'townhouse', label: [`تاون هاوس ${no}، الدور ${l + 1}`, `Townhouse ${no}, floor ${l + 1}`] }); }
        b.box(mats.slat, x - w * .3, .3 + h / 2, fz - q * .12, w * .2, h, .2); b.box(mats.strip, x - w * .19, .3 + h / 2, fz - q * .16, .07, h, .07); b.box(mats.door, x - w * .3, 1.6, fz - q * .26, 1.3, 2.5, .1); b.box(mats.stone, x - w * .3, 3.1, fz - q * .9, 2.2, .2, 1.7);
        if (R() < .8) car(b, x + w * .16, fz - q * 3.2, .3, Math.PI / 2, i + no); b.ball(mats.leaf, x - w * .42, .8, fz - q * 1.4, 1.1, 1.1, 1.1); b.box(mats.stone, x - w / 2, .8, q * (z0 + d / 2 + 2.5), .2, 1.2, 5); if (i % 2) pal.push([x + w / 2, q * 4.6, rnd(6, 8)]);
        pergola(b, x + w * .1, q * (z0 + d * .18), h + .5, w * .6, d * .4, 2.6);
      }
      return [n * fh + 3.6, side * .95];
    },
    retail(b, side, s, n) { // shops with offices above, behind its own parking
      const d = Math.min(side * .4, 24), z = -side / 2 + d / 2 + 3, w = side * .9, h = block(b, 0, z, w, d, n, 4.6, 'retail'), fz = z + d / 2, k = Math.round(w / 8);
      for (let i = 0; i < k; i++) { const x = -w / 2 + (i + .5) * w / k; b.box(mats.fabric, x, 3.9, fz + 1.5, w / k - 1.4, .1, 2.6); b.box(mats.frame, x, 4.6, fz + .85, w / k - 1.6, .8, .2); b.box(mats.strip, x, 4.6, fz + .98, w / k * .45, .3, .06); }
      const zz = fz + 6, zd = side / 2 - 2 - zz; if (zd > 8) lot(b, 0, zz + zd / 2, side - 6, zd, .3, false); return [h + 3, side * .92];
    },
    shops(b, side) { // one storey of shops, each with its sign and awning
      const d = Math.min(side * .28, 14), z = -side / 2 + d / 2 + 3, w = side * .92, k = Math.max(3, Math.round(w / 7)), cw = w / k, fz = z + d / 2; b.box(mats.stone, 0, 2.9, z, w, 5.2, d); b.box(mats.stone, 0, 5.8, z, w + .8, .7, d + .8);
      for (let i = 0; i < k; i++) { const x = -w / 2 + (i + .5) * cw; b.box(mats.frame, x, 2, fz + .06, cw - 1, 3.4, .14); b.box(mats.win, x, 2, fz + .14, cw - 1.5, 3, .06); b.box(mats.frame, x, 2, fz + .2, .1, 3, .06); b.box([mats.slat, mats.frame, mats.door][i % 3], x, 4.5, fz + .2, cw - 1.2, 1, .3); b.box(mats.strip, x, 4.5, fz + .38, cw * .42, .35, .06); b.box(mats.fabric, x, 3.8, fz + 1.4, cw - 1, .1, 2.4); b.box(mats.stone, x - cw / 2, 2.9, fz + .4, .7, 5.2, 1); pick(x, .3, z, cw, 5.4, d + 1, at('shops', cw * d, `محل ${i + 1}`, `Shop ${i + 1}`)); }
      const zz = fz + 6, zd = side / 2 - 2 - zz; if (zd > 8) lot(b, 0, zz + zd / 2, side - 6, zd, .3, true); return [7, side * .92];
    },
    showroom(b, side) { // two tall glass halls with cars on show inside and out
      const w = side * .43, d = side * .4, z = -side / 2 + d / 2 + 3; for (const q of [-1, 1]) { lowBlock(b, q * side * .235, z, w, d, 9, at('showroom', w * d, q > 0 ? 'صالة العرض 1' : 'صالة العرض 2', q > 0 ? 'Showroom 1' : 'Showroom 2')); b.box(mats.frame, q * side * .235, 8, z + d / 2 + .8, w * .6, 1.5, .3); b.box(mats.strip, q * side * .235, 8, z + d / 2 + 1, w * .4, .6, .08); }
      for (let i = 0, k = Math.max(3, Math.round(side / 11)); i < k; i++) { const x = (i - (k - 1) / 2) * side * .9 / k, zz = z + d / 2 + 7; b.box(mats.stone, x, .5, zz, 5.6, .4, 4.4); b.box(mats.strip, x, .4, zz, 5.9, .1, 4.7); car(b, x, zz, .7, .5, i); }
      for (const q of [-1, 0, 1]) { b.box(mats.frame, q * side * .3, 5.3, side / 2 - 2.5, .16, 10, .16); b.box(mats.fabric, q * side * .3 + .8, 7.6, side / 2 - 2.5, 1.5, 4.6, .06); }
      const zz = z + d / 2 + 12, zd = side / 2 - 5 - zz; if (zd > 8) lot(b, 0, zz + zd / 2, side - 6, zd, .3, false); return [11.5, side * .94];
    },
    hq(b, side, s, n, pal) { // two office towers, a glass bridge and a plaza
      const a = side * .36, m = Math.max(2, Math.round(n * .62)), H = office(b, a, n, -side * .25, -side * .12, .3); office(b, a * .92, m, side * .26, -side * .12, .3);
      const by = 7.3 + Math.max(1, m - 3) * FH.office; b.box(mats.stone, 0, by, -side * .12, side * .2, .5, 5); b.box(mats.lobby, 0, by + 2, -side * .12, side * .2, 3.4, 4.4); b.box(mats.stone, 0, by + 4, -side * .12, side * .2, .5, 5); for (let i = 0; i < 6; i++) b.box(mats.frame, (i / 5 - .5) * side * .16, by + 2, -side * .12, .14, 3.4, 4.6);
      pool(b, 0, side * .28, side * .34, side * .08); for (const q of [-1, 1]) { lay(b, mats.grass, q * side * .33, side * .28, side * .2, side * .22); for (const e of [-1, 1]) pal.push([q * side * .33 + e * 4, side * .28 + e * 3, rnd(8, 10)]); }
      return [H, side * .9];
    },
    hotel(b, side, s, n, pal) { // rooms with balconies over a lobby floor, pool deck in front
      const w = side * .86, d = side * .34, z = -side / 2 + d / 2 + 4, ph = block(b, 0, z, w, d, 2, 5, 'hotel'), H = tower(b, 0, z - d * .08, ph + .6, w * .8, d * .6, n, FH.apts, 'hotel', mats.glassA, true), fz = z + d / 2;
      b.box(mats.stone, 0, 5.6, fz + 5, 16, .7, 9); b.box(mats.strip, 0, 5.2, fz + 5, 15, .06, 8.2); for (const [x, q] of [[-7, 8.6], [7, 8.6]]) b.box(mats.slat, x, 2.8, fz + q, .9, 5, .9); car(b, -2, fz + 5, .3, 0, 1); car(b, 4, fz + 5, .3, 0, 3);
      b.box(mats.frame, 0, ph + H - 5.6, z + d * .24, w * .3, 1.8, .3); b.box(mats.strip, 0, ph + H - 5.6, z + d * .24 + .2, w * .22, .8, .1); // lit sign
      const pz = side / 2 - side * .14 - 3; for (const q of [-1, 1]) { pool(b, q * side * .29, pz, side * .24, side * .13); shade(b, q * side * .29, pz - side * .11, Math.floor(side * .07)); pal.push([q * side * .13, pz, 9], [q * side * .45, pz, 8]); }
      return [ph + H, side * .9];
    },
    aparthotel(b, side, s, n, pal) { // serviced flats with a lounge and a pool
      const t = side * .58; const H = apts(b, t, n, side * .1, -side * .2, .3), z = side * .3; lowBlock(b, -side * .3, z, side * .28, side * .24, 4.6, at('aparthotel', side * side * .067, 'الاستقبال والصالة', 'Reception and lounge'));
      pool(b, side * .2, z, side * .34, side * .12); shade(b, side * .2, z + side * .11, Math.floor(side * .08)); for (const x of [-.06, .43]) pal.push([side * x, z, rnd(8, 10)]); return [H, side * .9];
    },
    resort(b, side, s, n, pal) { // a lodge, a big pool and rooms in the garden
      lay(b, mats.grass, 0, 0, side - 1, side - 1, .34); const d = Math.min(14, side * .16), h = block(b, 0, -side / 2 + d / 2 + 4, side * .52, d, 2, 4.4, 'resort'); lay(b, mats.pave, 0, side * .04, side * .56, side * .44, .39);
      pool(b, 0, -side * .02, side * .36, side * .14); pool(b, -side * .08, side * .12, side * .2, side * .16); pool(b, side * .13, side * .1, side * .12, side * .1); shade(b, 0, -side * .14, Math.floor(side * .08)); shade(b, side * .12, side * .2, Math.floor(side * .04)); pergola(b, -side * .08, side * .12, .5, 5, 5, 3);
      const k = Math.max(3, Math.floor(side / 15)); let no = 0; for (const q of [-1, 1]) for (let i = 0; i < k; i++) { const x = q * side * .39, z = -side / 2 + (i + .5) * side / k; cabin(b, x, z - 1, 9, 7, at('resort', 63, `جناح ${++no}`, `Suite ${no}`)); pool(b, x, z + 5, 4, 2); pal.push([x - q * 7, z + 4, rnd(7, 10)]); }
      for (let i = 0; i < 4; i++) cabin(b, (i - 1.5) * 12, side / 2 - 6, 9, 7, at('resort', 63, `جناح ${++no}`, `Suite ${no}`)); for (let i = 0; i < 10; i++) pal.push([(i % 2 ? 1 : -1) * side * rnd(.2, .28), rnd(-.3, .3) * side, rnd(8, 11)]);
      return [h + 3, side * .95];
    },
    chalets(b, side, s, n, pal) { // small houses, each with a walled garden and a pool
      const k = Math.max(2, Math.round(side / 17)), c = side / k; lay(b, mats.grass, 0, 0, side - 1, side - 1, .34);
      for (let i = 0; i < k * k; i++) { const x = -side / 2 + (i % k + .5) * c, z = -side / 2 + ((i / k | 0) + .5) * c; cabin(b, x, z - c * .22, c * .62, c * .36, at('chalets', c * c * .22, `شاليه ${i + 1}`, `Chalet ${i + 1}`)); lay(b, mats.pave, x, z + c * .2, c * .74, c * .38, .37); pool(b, x - c * .1, z + c * .24, c * .34, c * .15); shade(b, x + c * .22, z + c * .22, 1);
        for (const q of [-1, 1]) { b.box(mats.stone, x + q * (c / 2 - .3), .95, z, .25, 1.5, c - .6); b.box(mats.stone, x, .95, z + q * (c / 2 - .3), c - .6, 1.5, .25); } pal.push([x - c * .38, z + c * .36, rnd(6, 8)]); }
      return [6, side * .95];
    },
    warehouse(b, side) { // two big halls round a truck yard
      const w = side * .44, d = side * .52, z = -side / 2 + d / 2 + 3; lay(b, mats.road, 0, 0, side - 1, side - 1, .33); wall(b, side); let H = 0;
      for (const q of [-1, 1]) { const x = q * side * .24; H = shed(b, x, z, w, d, 9, 1, Math.max(2, Math.round(w / 9)), at('warehouse', w * d, q > 0 ? 'مستودع 1' : 'مستودع 2', q > 0 ? 'Warehouse 1' : 'Warehouse 2'), 4.6); truck(b, x - w * .16, z + d / 2 + 7.5, 1); }
      truck(b, side * .3, side / 2 - 11, -1); truck(b, side * .2, side / 2 - 11, -1); return [H + 1, side * .92];
    },
    factory(b, side) { // sawtooth-roofed hall, silos, chimneys and an office
      const w = side * .62, d = side * .5, x = side * .14, z = -side / 2 + d / 2 + 3, h = 8, k = 6, tw = w / k; lay(b, mats.road, 0, 0, side - 1, side - 1, .33); wall(b, side); shed(b, x, z, w, d, h, 1, 4, at('factory', w * d, 'صالة الإنتاج', 'Production hall'));
      for (let i = 0; i < k; i++) { const u = x - w / 2 + (i + .5) * tw; b.box(mats.stone, u, h + 2.2, z, tw * 1.1, .3, d, 0, .42); b.box(mats.win, u + tw * .46, h + 2.1, z, .2, tw * .4, d - 1); }
      for (let i = 0; i < 3; i++) { cyl(mats.shut, -side * .35, .3, z - d * .3 + i * 9, 3.4, 13); b.ball(mats.shut, -side * .35, 13.3, z - d * .3 + i * 9, 6.8, 3, 6.8); b.box(mats.frame, -side * .27, 11, z - d * .3 + i * 9, side * .1, .5, .5); } for (const q of [0, 1]) { cyl(mats.stone, x + w * .3 + q * 6, h, z - d * .3, 1.3, 15); cyl(mats.frame, x + w * .3 + q * 6, h + 12.6, z - d * .3, 1.4, 1); }
      block(b, -side * .3, side * .3, side * .26, side * .16, 2, 4, 'office'); truck(b, x, z + d / 2 + 8, 1); truck(b, side * .33, side / 2 - 11, -1); return [h + 16, side * .92];
    },
    workshop(b, side) { // rows of small units facing a service lane
      const d = Math.min(12, side * .2), w = side * .92, k = Math.max(3, Math.round(w / 7)); lay(b, mats.road, 0, 0, side - 1, side - 1, .33); let H = 0;
      for (const [z, f] of [[-side / 2 + d / 2 + 3, 1], [side / 2 - d / 2 - 3, -1]]) { H = shed(b, 0, z, w, d, 5.6, f, k, at('workshop', w * d, f > 0 ? 'صف الورش 1' : 'صف الورش 2', f > 0 ? 'Workshop row 1' : 'Workshop row 2'), 4); for (let i = 0; i < k; i++) { const x = ((i + .5) / k - .5) * w * .94; b.box(mats.slat, x, 5.1, z + f * (d / 2 + .35), 3.4, .6, .1); if (R() < .6) car(b, x, z + f * (d / 2 + 4), .3, Math.PI / 2, i); } }
      return [H + 1, side * .94];
    },
    logistics(b, side) { // one long hall, a dock every few metres, trailers backed in
      const w = side * .92, d = side * .4, z = -side / 2 + d / 2 + 3, k = Math.max(5, Math.round(w / 6.5)), h = 11; lay(b, mats.road, 0, 0, side - 1, side - 1, .33); wall(b, side); shed(b, 0, z, w, d, h, 1, k, at('logistics', w * d, 'صالة التوزيع', 'Distribution hall'), 3.4);
      for (let i = 0; i < k; i++) if (i % 3 !== 1) truck(b, ((i + .5) / k - .5) * w * .94, z + d / 2 + 6.6, 1); block(b, -w * .36, side * .36, side * .2, side * .13, 2, 4, 'office'); for (let i = 0; i < 4; i++) truck(b, side * .08 + i * 5, side / 2 - 11, -1); return [h + 2, side * .94];
    },
    resmix(b, side, s, n) { const p = side * .86; podium(b, p, 6.5); return [6.5 + apts(b, p * .62, n, 0, -p * .06, 6.5), p]; },
    offmix(b, side, s, n) { const p = side * .88; podium(b, p, 11); return [11 + office(b, p * .56, n, 0, -p * .1, 11), p]; },
    school(b, side, s, n, pal) { // classrooms round a yard, with a pitch and buses
      const d = Math.min(12, side * .15), w = side * .62, x = -side * .16, z = -side / 2 + d / 2 + 4, l = side * .34; wall(b, side); const h = block(b, x, z, w, d, n, 4, 'school'); for (const q of [-1, 1]) block(b, x + q * (w / 2 - d / 2), z + d / 2 + l / 2 - .5, d, l, n, 4, 'school');
      lay(b, mats.grass, x, z + d / 2 + l * .5, w - 2 * d - 4, l * .8); b.box(mats.frame, x, 5.3, z + d + l * .4, .16, 10, .16); b.box(mats.leaf, x + 1.5, 9.3, z + d + l * .4, 2.8, 1.7, .06); pitch(b, side * .335, -side * .17, side * .24, side * .5); for (let i = 0; i < 3; i++) { const u = -side * .3 + i * 13; b.box(mats.lamp, u, 2, side / 2 - 5, 10, 2.5, 2.5); b.box(mats.winOff, u, 2.4, side / 2 - 5, 9.4, .9, 2.56); }
      for (const q of [-.3, -.1, .1]) pal.push([side * q - 4, side * .3, rnd(6, 8)]); return [h + 3, side * .94];
    },
    hospital(b, side, s, n, pal) { // a ward tower on a clinic floor, an ambulance bay and a helipad
      const w = side * .84, d = side * .44, z = -side / 2 + d / 2 + 4, ph = block(b, 0, z, w, d, 2, 4.6, 'hospital'), H = tower(b, -w * .16, z - d * .12, ph + .6, w * .56, d * .56, n, FH.apts + .4, 'hospital', mats.glassO, false), hx = w * .32, fz = z + d / 2;
      cyl(mats.stone, hx, ph + .6, z, 8, .5); for (const q of [-1, 1]) b.box(mats.strip, hx + q * 2, ph + 1.16, z, .8, .06, 6); b.box(mats.strip, hx, ph + 1.16, z, 3.4, .06, .8); // helipad H
      const sy = ph + H - 6.5, sz = z - d * .12 + d * .28 + .95; b.box(mats.frame, -w * .16, sy, sz, 5.4, 5.4, .2); for (const q of [-1, 1]) b.box(mats.strip, -w * .16 + q * 1.3, sy, sz + .14, .9, 4, .08); b.box(mats.strip, -w * .16, sy, sz + .14, 1.8, .9, .08);
      b.box(mats.stone, w * .2, 5.2, fz + 4.5, 18, .7, 8); b.box(mats.strip, w * .2, 4.8, fz + 4.5, 17, .06, 7.2); for (const q of [-1, 1]) { b.box(mats.stone, w * .2 + q * 8, 2.6, fz + 7.6, .8, 4.6, .8); const u = w * .2 + q * 3.6; b.box(mats.lamp, u, 1.8, fz + 4.4, 2.3, 2.2, 5.4); b.box(mats.tail, u, 3, fz + 4.4, 1.6, .25, .4); }
      const zz = fz + 12, zd = side / 2 - 3 - zz; if (zd > 8) lot(b, 0, zz + zd / 2, side - 8, zd, .3, true); pal.push([-w * .1, fz + 4, 8], [-w * .3, fz + 4, 9]); return [ph + H, side * .9];
    },
    sport(b, side, s, n, pal) { // sports hall, football pitch, padel courts and a pool
      const w = side * .42, d = side * .36, x = -side * .25, z = -side / 2 + d / 2 + 4, h = 11; lowBlock(b, x, z, w, d, h, at('sport', w * d, 'الصالة الرياضية', 'Sports hall')); for (const f of faces(w, d)) for (let c = 0, k = Math.round(f[2] / 5); c < k; c++) fbox(b, mats.slat, f, x, z, -f[2] / 2 + (c + .5) * f[2] / k, f[3] - .1, h * .72, f[2] / k * .55, h * .42, .4);
      pitch(b, side * .24, -side * .02, side * .44, side * .84); for (const [q, e] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const u = side * .24 + q * side * .215, v = -side * .02 + e * side * .36; b.box(mats.frame, u, 7, v, .3, 14, .3); b.box(mats.lamp, u, 14.2, v, 2.6, 1, .3); }
      for (let i = 0; i < 2; i++) { const u = x - side * .1 + i * side * .2, v = side * .06, pw = 10, pd = side * .22; lay(b, mats.court, u, v, pw, pd, .38); lay(b, mats.line, u, v, pw, .12, .44); lay(b, mats.line, u, v, .12, pd * .7, .44); b.box(mats.frame, u, .9, v, pw, .9, .05); for (const f of faces(pw, pd)) fbox(b, mats.rail, f, u, v, 0, f[3], 1.9, f[2], 3, .08); pick(u, .3, v, pw, 3, pd, at('sport', pw * pd, `ملعب بادل ${i + 1}`, `Padel court ${i + 1}`)); }
      pool(b, x, side * .34, side * .32, side * .13); for (let i = 1; i < 5; i++) lay(b, mats.line, x, side * .34 + (i / 5 - .5) * side * .13, side * .31, .12, .51); shade(b, x, side * .45, Math.floor(side * .07)); pal.push([-side * .46, side * .24, 8], [-side * .03, side * .26, 8]); return [h + 4, side * .94];
    }
  };
  function pitch(b, x, z, w, d) { // grass with white lines and two goals
    lay(b, mats.grass, x, z, w, d, .38); const g = (u, v, a, c) => lay(b, mats.line, x + u, z + v, a, c, .43); for (const q of [-1, 1]) { g(q * (w / 2 - 1), 0, .18, d - 2); g(0, q * (d / 2 - 1), w - 2, .18); g(0, q * (d / 2 - 6), w * .45, .18); for (const e of [-1, 1]) { g(e * w * .225, q * (d / 2 - 3.5), .18, 5); b.box(mats.stone, x + e * 2.6, 1.5, z + q * (d / 2 - 1), .16, 2.4, .16); } b.box(mats.stone, x, 2.7, z + q * (d / 2 - 1), 5.3, .16, .16); } g(0, 0, w - 2, .18);
    pick(x, .3, z, w, 1, d, at('sport', w * d, 'الملعب', 'Pitch'));
  }

  /* ---------- setting ---------- */
  function palmGeo() {
    const p = [], uv = [], N = 8;
    for (let f = 0; f < 18; f++) {
      const a = f * 2.4, up = f < 7 ? 1.9 : f < 13 ? 1.1 : .3, L = 3.5 + (f % 3) * .3, ca = Math.cos(a), sa = Math.sin(a);
      const at = (t, s) => { const r = t * L * (1 - .12 * t), w = .42 * Math.sin(Math.PI * Math.min(1, t * .88 + .1)) * s, y = up * t - (1.1 + up * 1.05) * t * t - Math.abs(s) * .16; return [ca * r - sa * w, y, sa * r + ca * w]; };
      for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const t0 = i / N, t1 = (i + 1) / N, q = [at(t0, 0), at(t1, 0), at(t0, s), at(t1, 0), at(t1, s), at(t0, s)]; const w = [[t0, 0], [t1, 0], [t0, s], [t1, 0], [t1, s], [t0, s]]; if (s < 0) { q.reverse(); w.reverse(); } q.forEach((v, k) => { p.push(...v); uv.push(...w[k]); }); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  }
  let palmG; // [trunk, fronds], shared by the city and the plot
  function palmRow(list, parent) { // list of [x, z, height]
    if (!palmG) { palmG = [new T.CylinderGeometry(.2, .36, 1, 7), palmGeo()]; palmG.forEach(g => g.userData.keep = 1); }
    const inst = (geo, mat, f) => { const m = new T.InstancedMesh(geo, mat, list.length); m.frustumCulled = false; list.forEach((p, i) => { f(p, i); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.castShadow = true; parent.add(m); };
    inst(palmG[0], mats.trunk, p => { O.position.set(p[0], p[2] / 2, p[1]); O.rotation.set(0, 0, 0); O.scale.set(1, p[2], 1); });
    inst(palmG[1], mats.frond, (p, i) => { O.position.set(p[0], p[2], p[1]); O.rotation.set(0, i * 1.7, 0); O.scale.setScalar(.9 + (i % 5) * .07); });
  }
  function city() {
    const g = new T.Group(), b = batch(g); scene.add(g); cityG = g;
    const ground = new T.Mesh(new T.CircleGeometry(2600, 48), mats.ground); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const pale = [0xe0d6c2, 0xcdbfa4, 0xeeeae0, 0xbdae92, 0xa59d8f].map(C), roofs = [0xd8d8d4, 0xa9abac, 0x8d9092].map(C), palms = [];
    for (let i = -13; i <= 13; i++) for (let j = -13; j <= 13; j++) { // low-rise blocks on a street grid
      const cx = i * 74, cz = j * 74 - 8; if (Math.hypot(cx, cz) > 960 || (Math.abs(cx) < 110 && cz > -100 && cz < 150) || (cz > 40 && cz < 110) || (cz > 110 && Math.abs(cx * .81 - cz * .58) < 72)) continue; // the last one keeps the first view of the building clear
      for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (R() < .12) continue; const w = rnd(17, 26), d = rnd(17, 26), h = R() < .12 ? rnd(18, 42) : rnd(7, 15), x = cx + u * 14.5, z = cz + v * 14.5; b.box(mats.town, x, h / 2, z, w, h, d, 0, 0, pale[R() * 5 | 0]);
        if (Math.hypot(cx, cz) < 520) { // stair room, air conditioners and a water tank on the roofs you can make out
          b.box(mats.plain, x + rnd(-.25, .25) * w, h + 1.4, z + rnd(-.25, .25) * d, rnd(3, 5), 2.8, rnd(3, 6), 0, 0, pale[R() * 5 | 0]);
          for (let k = 0; k < 3; k++) b.box(mats.plain, x + rnd(-.4, .4) * w, h + .6, z + rnd(-.4, .4) * d, rnd(1, 2.2), rnd(.9, 1.5), rnd(.9, 1.6), 0, 0, roofs[R() * 3 | 0]);
          if (R() < .5) b.box(mats.plain, x + rnd(-.35, .35) * w, h + 1, z + rnd(-.35, .35) * d, 2.2, 2, 2.2, 0, 0, roofs[0]);
        }
      }
      if (Math.hypot(cx, cz) < 430) for (let k = -26; k < 27; k += 6.2) for (const q of [-1, 1]) { if (R() < .34) car(b, cx + k, cz + q * 32.9, 0, 0, R() * 7 | 0); if (R() < .34) car(b, cx + q * 32.9, cz + k, 0, Math.PI / 2, R() * 7 | 0); if (R() < .1) palms.push([cx + k, cz + q * 29.6, rnd(6, 9)]); }
    }
    for (let i = 0; i < 46; i++) { const a = rnd(-2.5, -.55), r = rnd(900, 1500), h = rnd(60, 190) * (i % 9 ? 1 : 1.6); b.box(mats.town, Math.cos(a) * r, h / 2, Math.sin(a) * r, rnd(26, 46), h, rnd(26, 46), R(), 0, pale[R() * 5 | 0]); }
    // the boulevard
    b.box(mats.road, 0, .06, 74, 3000, .1, 30); b.box(mats.pave, 0, .1, 74, 3000, .25, 5); b.box(mats.pave, 0, .1, 55, 3000, .25, 7); b.box(mats.pave, 0, .1, 93, 3000, .25, 7);
    for (let x = -620; x < 620; x += 11) for (const z of [65.3, 82.7]) b.box(mats.line, x, .13, z, 4.5, .02, .22);
    for (let x = -520; x <= 520; x += 13) { palms.push([x, 74, rnd(7.5, 9.5)]); if (Math.abs(x) > 8) palms.push([x + 5, 53.6, rnd(8, 11)]); palms.push([x + 2, 94.6, rnd(8, 11)]); }
    for (let i = 0; i < 70; i++) { const x = rnd(-420, 420), z = rnd(-420, 30); if (Math.abs(x) > 75 || z < -75) palms.push([x, z, rnd(6, 10)]); }
    for (let x = -520; x <= 520; x += 26) for (const z of [58.4, 89.6]) { b.box(mats.dark, x, 4.6, z, .16, 9.2, .16); b.box(mats.lamp, x, 9.2, z + (z < 74 ? 1 : -1), .35, .12, 2.2); }
    b.done();
    palmRow(palms, g);
    [0xf4f4f2, 0x17181a, 0x3c4046, 0xb4b7ba, 0xf4f4f2, 0x5d2420, 0x8a8f94].forEach((c, i) => {
      const g = new T.Group(), m = std(c, { metalness: .5, roughness: .3 }), add = (mat, x, y, w, h, d) => { const o = new T.Mesh(unit, mat); o.position.set(x, y, 0); o.scale.set(w, h, d); g.add(o); };
      add(m, 0, .75, 4.6, .75, 1.9); add(mats.dark, -.2, 1.35, 2.5, .6, 1.65); add(mats.head, 2.3, .75, .1, .18, 1.7); add(mats.tail, -2.3, .8, .1, .16, 1.7);
      const dir = i % 2 ? 1 : -1; g.position.set(rnd(-260, 260), .1, 74 + (dir > 0 ? 6 + (i % 3) * 2.5 : -6 - (i % 3) * 2.5)); if (dir < 0) g.rotation.y = Math.PI; cityG.add(g); cars.push({ g, v: dir * rnd(9, 15) });
    });
  }

  function init(node, opts = {}) {
    el = node; onPick = opts.onPick || onPick; onFrame = opts.onFrame; calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    ren = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    ren.setPixelRatio(Math.min(devicePixelRatio, 1.75)); ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping;
    ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
    el.appendChild(ren.domElement); tgt = new T.Vector3(); tgtTo = new T.Vector3(); scene = new T.Scene(); scene.fog = new T.Fog(0, 260, 1500); cam = new T.PerspectiveCamera(30, 1, 1, 6000);
    hemi = new T.HemisphereLight(C(0xf0f0ee), C(0x8a7c66), 1); sun = new T.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(innerWidth > 900 && ren.capabilities.maxTextureSize >= 4096 ? 4096 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .4; scene.add(hemi, sun, sun.target);
    const u = {}; ['top', 'mid', 'low', 'glow'].forEach(k => u[k] = { value: new T.Color() }); Object.assign(u, { sun: { value: SUN }, star: { value: 0 }, lin: { value: 0 } });
    const dome = () => new T.Mesh(new T.SphereGeometry(4000, 40, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: u,
      vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 p;uniform vec3 top,mid,low,glow,sun;uniform float star,lin;
        float h(vec3 q){return fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);}
        ${NOISE}
        void main(){vec3 d=normalize(p);float y=max(d.y,0.);vec3 c=mix(low,mid,smoothstep(0.,.2,y));c=mix(c,top,smoothstep(.12,.62,y));
        vec2 q=d.xz/(y+.16)*2.1;q+=.9*vec2(vn(q*.8+7.),vn(q*.8+19.));float f=0.,a=.5;for(int i=0;i<5;i++){f+=a*vn(q);q=mat2(1.6,1.2,-1.2,1.6)*q;a*=.5;}
        c=mix(c,vec3(.95,.965,.975),smoothstep(.46,.86,f)*smoothstep(.03,.2,y)*.75*(1.-star));float s=max(dot(d,sun),0.);c+=glow*(pow(s,6.)*.22+pow(s,60.)*.3*(1.-star)+smoothstep(.9995,.9998,s)*(1.-star));
        vec3 g=floor(d*260.);c+=star*step(.9972,h(g))*smoothstep(.08,.4,y)*h(g+3.)*.8;
        gl_FragColor=vec4(c,1.);if(lin>0.)gl_FragColor=linearToOutputTexel(vec4(pow(c,vec3(2.2))*lin,1.));}` }));
    sky = { u, mesh: dome() }; scene.add(sky.mesh);
    const S = surfaces(), pane = { color: C(0x8c9aa3), metalness: .82, roughness: .08 };
    mats = {
      glassO: glass(FH.office), glassA: glass(FH.apts), stone: worldTex(std(0xf6f3ec, { roughness: .78, emissive: C(0xffd2a0) }), S.stone, 2.4, .012), frame: std(0x1b1714, { roughness: .45, metalness: .35 }),
      fabric: std(0xf4e8d0, { roughness: .9, side: T.DoubleSide, emissive: C(0xffd8a0) }), slat: slats(),
      rail: new T.MeshStandardMaterial({ color: C(0xcdc0ae), transparent: true, opacity: .32, metalness: .6, roughness: .1 }), dark: std(0x2a1e14, { roughness: .5 }), door: std(0x5a3418, { roughness: .6 }), leaf: worldTex(std(0x9fac86), S.grass, 1.1, .12), car: std(0xffffff, { metalness: .5, roughness: .35 }), grass: worldTex(std(0xd9dcc8), S.grass, 3, .05), arena: worldTex(std(0xffffff), S.sand, 4),
      pool: std(0x3fa2a8, { roughness: .08, metalness: .3 }), sand: worldTex(std(0xf3ebdf), S.sand, 9), road: worldTex(std(0x8a8a8a), S.asphalt, 4), pave: worldTex(std(0xd6d2c6), S.pavers, 2.4), line: std(0xf7edda), trunk: std(0x75644d), frond: std(0x6d7a45, { side: T.DoubleSide, roughness: .6 }),
      lobby: glow(0xffb473, .03, 1.5, pane), strip: glow(0xffc48a, .1, 2.4, { color: C(0xb9b2a4) }), lamp: glow(0xffd9a8, .1, 3, { color: C(0xd8d6d0) }), head: glow(0xfff0d8, .3, 2.6), tail: glow(0xff3a2a, .15, 1.8), win: glow(0xffb26b, .02, 1.7, pane), winOff: std(0x3a2c20, { metalness: .8, roughness: .12 }), shut: std(0xb9bcbf, { metalness: .35, roughness: .5 }), court: std(0x2d6f94, { roughness: .8 })
    };
    mats.stone.userData.glow = [0, .09]; mats.fabric.userData.glow = [.04, .55]; // at night the stone is floodlit and the shades glow from below
    mats.frond.onBeforeCompile = leaflets;
    mats.town = new T.MeshStandardMaterial({ roughness: .92, emissive: C(0xffb468) }); mats.town.onBeforeCompile = townTex; mats.town.userData.glow = [0, .95]; mats.plain = std(0xffffff);
    mats.ground = worldTex(std(0xf3efe6), S.sand, 9, .06); mats.ground.defines.GROUND = 1;
    city(); plot = new T.Group(); scene.add(plot);
    mark = new T.Group(); mark.add(new T.Mesh(unit, new T.MeshBasicMaterial({ color: 0xe8b878, transparent: true, opacity: .38, depthWrite: false, toneMapped: false })), new T.LineSegments(new T.EdgesGeometry(unit), new T.LineBasicMaterial({ color: 0xfff0d8, toneMapped: false }))); mark.visible = false; scene.add(mark);
    if (ren.capabilities.isWebGL2) fx = depthShade();
    light(false); pointer();
    new ResizeObserver(resize).observe(el); new IntersectionObserver(e => visible = e[0].isIntersecting).observe(el);
    const ck = new T.Clock(); let slow = 0, seen = 0; if (!opts.manual) (function loop() {
      requestAnimationFrame(loop); const raw = ck.getDelta(), dt = Math.min(raw, .05); if (!visible || document.hidden || document.querySelector('#d3[open]')) { seen = slow = 0; return; } frame(dt);
      if (++seen > 20) slow += Math.min(raw, .5); if (seen === 60) { if (slow / 40 > .036) { if (fx) { fx.off(); fx = null; } else if (ren.getPixelRatio() > 1) { ren.setPixelRatio(1); resize(); } } seen = slow = 0; } // a slow phone drops the shade first, then the sharpness
    })();
  }

  function reflected(n) { // ground and city blocks as plain shapes, seen from 25 m up, for the glass to reflect
    const v = n ? .02 : .42, g = new T.Mesh(new T.CircleGeometry(38, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(v * .8, v * .76, v * .68) })); g.position.y = -.25; const out = [g];
    cityG.traverse(o => { if (o.material === mats.town) { const m = o.clone(); m.material = new T.MeshBasicMaterial({ color: new T.Color(v, v, v) }); m.scale.setScalar(.01); m.position.y = -.25; out.push(m); } }); return out;
  }
  function light(n) {
    night = n; const k = SKY[n ? 'night' : 'day'], u = sky.u;
    ['top', 'mid', 'low', 'glow'].forEach(c => u[c].value.setHex(k[c])); u.star.value = k.star;
    if (!envs[n]) { const s = new T.Scene(), g = new T.PMREMGenerator(ren); u.lin.value = k.env; const m = sky.mesh.clone(); m.scale.setScalar(.01); s.add(m, ...reflected(n)); envs[n] = g.fromScene(s, .01, .1, 100).texture; u.lin.value = 0; g.dispose(); }
    scene.environment = envs[n]; scene.fog.color.setHex(k.fog); hemi.intensity = k.hemi; sun.intensity = k.sun; sun.color.copy(C(k.sunC)); ren.toneMappingExposure = k.exp;
    const all = Object.values(mats).flat(); all.forEach(m => { if (m.userData.glow) m.emissiveIntensity = m.userData.glow[n ? 1 : 0]; if (m.userData.lit) m.emissiveIntensity = n ? 1.7 : .025; });
    ren.shadowMap.needsUpdate = true;
  }

  let shown;
  function build({ type, area, coverage, floors }) {
    if (type !== shown) { shown = type; az = .62; azV = 0; } // a new type is first seen from its front
    plot.traverse(o => { if (o.geometry && o.geometry !== unit && !o.geometry.userData.keep) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
    plot.clear(); picks = []; choose(null); seed = 99; zk = zkTo = 1; tgt?.set(0, 0, 0); tgtTo?.set(0, 0, 0);
    const side = Math.sqrt(area), s = Math.max(9, Math.sqrt(area * coverage)), b = batch(plot), n = Math.max(1, floors | 0), pal = []; let H, W = side;
    b.box(mats.pave, 0, .15, 0, side + 10, .3, side + 10);
    for (const [x, z, w, d] of [[0, 1, side, .35], [0, -1, side, .35], [1, 0, .35, side], [-1, 0, .35, side]]) b.box(mats.edge || (mats.edge = glowEdge()), x * side / 2, .36, z * side / 2, w, .14, d);
    if (MORE[type]) [H, W] = MORE[type](b, side, s, n, pal);
    else if (type === 'villas') H = villas(b, side, coverage, n, pal);
    else if (type === 'station') H = station(b, side);
    else if (type === 'parking') H = parking(b, side, s, Math.min(8, n));
    else if (type === 'stables') H = stables(b, side);
    else if (type === 'park') H = park(b, side, pal);
    else if (type === 'mall') H = mall(b, side, s, Math.min(4, n));
    else if (type === 'apts') { const t = Math.min(s, side / 1.22); H = apts(b, t, n, 0, 0, .3); W = t * 1.2; }
    else if (type === 'mixed') {
      const p = Math.min(side * .96, s * 1.12), ph = 11, a = s * .46; // two towers on a shopping podium
      podium(b, p, ph);
      H = ph + Math.max(office(b, a, n, -p * .23, -p * .18, ph), apts(b, a, Math.max(1, Math.round(n * .68)), p * .22, p * .18, ph)); W = p;
    } else { H = office(b, s, n, 0, 0, .3); W = s; }
    for (let i = 0, r = side / 2 + 3; i < 4; i++) b.ball(mats.leaf, (i % 2 ? 1 : -1) * r, .7, (i < 2 ? 1 : -1) * r, 3, .9, 3);
    for (let t = -side / 2 + 4; t < side / 2; t += 17) for (const [x, z] of [[t, side / 2 + 3.5], [t, -side / 2 - 3.5], [side / 2 + 3.5, t], [-side / 2 - 3.5, t]]) pal.push([x, z, rnd(7, 9.5)]);
    for (const q of [-1, 1]) { b.box(mats.grass, 0, .34, q * (side / 2 + 3.4), side + 9.4, .06, 2.6); b.box(mats.grass, q * (side / 2 + 3.4), .34, 0, 2.6, .06, side + 4.2); } // planted verge round the plot
    for (let t = -side / 2 + 1.5; t < side / 2; t += 5.5) if ((t + side / 2 - 4 + 170) % 17 > 3) for (const [x, z] of [[t, side / 2 + 3.4], [t, -side / 2 - 3.4], [side / 2 + 3.4, t], [-side / 2 - 3.4, t]]) b.ball(mats.leaf, x, .75, z, rnd(1.3, 2), rnd(.9, 1.3), rnd(1.2, 1.8));
    for (let t = -side / 2 + 3; t < side / 2; t += 8) for (const q of [-1, 1]) for (const [x, z] of [[t, q * (side / 2 + 1.6)], [q * (side / 2 + 1.6), t]]) { b.box(mats.frame, x, 1, z, .2, 1.3, .2); b.box(mats.lamp, x, 1.72, z, .26, .14, .26); } // bollards
    b.done(); palmRow(pal, plot); size = { H, W: type === 'villas' ? side * .95 : W };
    const q = Math.max(H, side, 60) * 1.15 + (innerWidth > 900 ? 60 : 0); Object.assign(sun.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: 1, far: 900 }); sun.shadow.camera.updateProjectionMatrix(); sun.position.copy(LIGHT).multiplyScalar(420); sun.target.position.set(0, H * .3, 0);
    light(night); grow = calm ? 1 : 0; fit();
  }
  const glowEdge = () => { const m = glow(0xffb050, 1.6, 2.6); m.emissiveIntensity = night ? 2.6 : 1.6; return m; };

  function fit() { // keep the whole building inside the free part of the screen
    if (!cam || !el.clientHeight) return; const t = Math.tan(cam.fov * Math.PI / 360);
    dist = Math.max(size.H / (2 * t * view.v), size.W * 1.4 / (2 * t * cam.aspect * view.w), 60);
  }
  function resize() {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; ren.setSize(w, h, false); fx?.size(ren.domElement.width, ren.domElement.height); cam.aspect = w / h;
    cam.setViewOffset(w, h, view.x * w, view.y * h, w, h); cam.updateProjectionMatrix(); fit();
  }
  function frame(dt = 0) {
    if (grow < 1) { grow = Math.min(1, grow + dt / 1.3); plot.scale.y = Math.max(.01, 1 - (1 - grow) ** 3); ren.shadowMap.needsUpdate = true; } else if (plot.scale.y !== 1) { plot.scale.y = 1; ren.shadowMap.needsUpdate = true; }
    const k = Math.min(1, dt * 6); zk += (zkTo - zk) * k; tgt.lerp(tgtTo, k); // ease into the zoom and the new centre
    if (!calm) { azV += ((drag || zkTo < .9 ? 0 : .035) - azV) * Math.min(1, dt * 2); if (!drag) az += azV * dt; } // stop turning once zoomed in
    cars.forEach(c => { c.g.position.x += c.v * dt; if (Math.abs(c.g.position.x) > 300) c.g.position.x = -Math.sign(c.v) * 300; });
    const e = .1 + .17 * Math.max(0, 1 - size.H / 34), ty = size.H * .5 * Math.min(1, zk), D = dist * zk; cam.position.set(tgt.x + Math.sin(az) * Math.cos(e) * D, Math.max(3, ty * .62 + Math.sin(e) * D), tgt.z + Math.cos(az) * Math.cos(e) * D); cam.lookAt(tgt.x, ty, tgt.z);
    scene.fog.near = D * 1.15; scene.fog.far = D + 1500;
    ren.setRenderTarget(null); ren.render(scene, cam); fx?.draw(); if (onFrame) onFrame();
  }
  // Soft shade where surfaces meet, from a half-size depth picture laid over the frame, with a little film grain and darker corners.
  function depthShade() {
    const V = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', q = new T.Mesh(new T.PlaneGeometry(2, 2)), sc = new T.Scene(), c = new T.Camera(), o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter };
    q.frustumCulled = false; sc.add(q); const d = new T.WebGLRenderTarget(4, 4, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }), a = new T.WebGLRenderTarget(4, 4, o); d.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    const flat = new T.ShaderMaterial({ colorWrite: false, side: T.DoubleSide, vertexShader: 'void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' }), px = { value: new T.Vector2() }, D = { value: d.depthTexture };
    const ao = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { D, px, P: { value: new T.Matrix4() }, I: { value: new T.Matrix4() } }, vertexShader: V, fragmentShader: `varying vec2 v;uniform sampler2D D;uniform vec2 px;uniform mat4 P,I;
      vec3 at(vec2 u){vec4 p=I*vec4(vec3(u,texture2D(D,u).x)*2.-1.,1.);return p.xyz/p.w;}
      void main(){if(texture2D(D,v).x>.99999){gl_FragColor=vec4(1.);return;}vec3 p=at(v),l=at(v-vec2(px.x,0)),r=at(v+vec2(px.x,0)),b=at(v-vec2(0,px.y)),t=at(v+vec2(0,px.y));
        vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p,n=normalize(cross(dx,dy));float R=-p.z*.022,k=0.,w=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))*6.283;
        for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,an=w+float(i)*2.4;vec2 u=v+vec2(cos(an)*P[0][0],sin(an)*P[1][1])*.5*f*.022;vec3 e=at(u)-p;float m=length(e)+1e-4;k+=max(0.,dot(n,e/m)-.12)*smoothstep(R*2.2,R*.4,m);}
        gl_FragColor=vec4(vec3(1.-min(1.,k/14.*2.6)),1.);}` });
    const lay = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: T.MultiplyBlending, toneMapped: false, uniforms: { A: { value: a.texture }, px, T: { value: 0 }, on: { value: 1 } }, vertexShader: V, fragmentShader: `varying vec2 v;uniform sampler2D A;uniform vec2 px;uniform float T,on;
      void main(){float k=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++)k+=texture2D(A,v+(vec2(i,j)-1.5)*px).x;k=mix(1.,k/16.,on);vec2 c=v-.5;float g=fract(sin(dot(floor(gl_FragCoord.xy/1.5)+T,vec2(12.9898,78.233)))*43758.5453);
        gl_FragColor=vec4(mix(vec3(.12,.13,.17),vec3(1.),k)*(1.-dot(c,c)*.28)*(1.-g*.04),1.);}` });
    const pass = (m, t) => { q.material = m; ren.setRenderTarget(t); ren.render(sc, c); };
    return {
      size(w, h) { w = Math.max(4, w >> 1); h = Math.max(4, h >> 1); d.setSize(w, h); a.setSize(w, h); px.value.set(1 / w, 1 / h); },
      draw() {
        const m = mark.visible, su = ren.shadowMap.needsUpdate;
        if (lay.uniforms.on.value) {
          mark.visible = sky.mesh.visible = false; scene.overrideMaterial = flat; ren.setRenderTarget(d); ren.render(scene, cam); scene.overrideMaterial = null; sky.mesh.visible = true; mark.visible = m; ren.shadowMap.needsUpdate = ren.shadowMap.needsUpdate && su;
          ao.uniforms.P.value.copy(cam.projectionMatrix); ao.uniforms.I.value.copy(cam.projectionMatrixInverse); pass(ao, a);
        }
        lay.uniforms.T.value = calm ? 0 : (lay.uniforms.T.value + 7.3) % 91; ren.autoClear = false; pass(lay, null); ren.autoClear = true;
      },
      off() { lay.uniforms.on.value = 0; }
    };
  }
  function choose(p) { sel = p; mark.visible = !!p; if (p) { mark.position.copy(p.position); mark.scale.copy(p.scale).multiplyScalar(1.015); } onPick(p && p.userData); }
  let drag = null;
  function pointer() {
    const d = ren.domElement, ray = new T.Raycaster(); d.style.touchAction = 'pan-y'; // the page still scrolls under a finger
    const ptr = new Map(); let pinch = 0;
    d.addEventListener('pointerdown', e => { ptr.set(e.pointerId, e); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); drag = null; return; } drag = { x: e.clientX, y: e.clientY, az, m: 0 }; });
    d.addEventListener('pointermove', e => { if (!ptr.has(e.pointerId)) return; ptr.set(e.pointerId, e); if (ptr.size !== 2 || !pinch) return; const [a, b] = [...ptr.values()], m = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); zoom(pinch / m); pinch = m; });
    const lift = e => { ptr.delete(e.pointerId); if (ptr.size < 2) pinch = 0; }; d.addEventListener('pointerup', lift); d.addEventListener('pointercancel', lift);
    d.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); zoom(Math.exp(e.deltaY * .01)); }, { passive: false });
    addEventListener('pointermove', e => { if (!drag || ptr.size > 1) return; const dx = e.clientX - drag.x; drag.m = Math.max(drag.m, Math.hypot(dx, e.clientY - drag.y)); az = drag.az - dx * .006; });
    addEventListener('pointercancel', () => drag = null);
    addEventListener('pointerup', e => {
      const g = drag; drag = null; if (!g || g.m > 6) return; const r = d.getBoundingClientRect();
      ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, cam); const h = ray.intersectObjects(picks)[0]; choose(h ? h.object : null);
      if (zkTo < .9) { const p = h ? h.object.position : ray.ray.intersectPlane(ground0, new T.Vector3()); if (p) tgtTo.set(p.x, 0, p.z); }
    });
  }
  const ground0 = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function zoom(f) { zkTo = Math.max(.12, Math.min(1.6, zkTo * f)); if (zkTo > .95) tgtTo.set(0, 0, 0); } // back out past the start and it recentres
  function anchor() { // screen point beside the chosen floor
    if (!sel) return null; const p = sel.position.clone().project(cam); return { x: (p.x + 1) / 2 * el.clientWidth, y: (1 - p.y) / 2 * el.clientHeight };
  }
  return { init, build, light, frame, anchor, zoom, turn: a => { az += a; }, pickFloor: f => choose(picks.find(p => p.userData.floor === f) || null), layout: v => { view = v; resize(); }, get night() { return night; } };
})();

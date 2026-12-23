// 달까지 항아리: 장독에 들어가 떡메로 짚고 걸고 밀어 올라가는 물리 게임이에요. (맵·그림·글 모두 새로 만들었어요)
// 차례: 물리 → 맵 → 자막 → 소리 → 그림 → 본체 → 방 화면·규칙. 규칙은 화면을 모르는 순수 함수예요.
const R = {};
// 물리: 항아리(원) + 떡메 머리(원)를 힘 제한이 있는 모터로 잇고, 접촉은 순차 충격량으로 푼다.
(function (G) {
  const P = { g: 14, R: 2.15, rmin: 0.25, rb: 0.5, rh: 0.15, mb: 1, mh: 0.12, F: 36, K: 20, VM: 13,
    dt: 1 / 240, iters: 8, muB: 0.55, muH: 1.5, py: 0.45, vmax: 30, margin: 0.12 };
  const MAT = {
    stone: { f: 1, e: 0 }, wood: { f: 1, e: 0 }, tile: { f: 0.85, e: 0 }, metal: { f: 0.8, e: 0 },
    ice: { f: 0.42, e: 0 }, mochi: { f: 1.2, e: 0.75 }, cloud: { f: 1.05, e: 0 }, moon: { f: 1.05, e: 0 },
  };
  const CELL = 2, KX = 4096;
  class World {
    constructor(level) {
      this.level = level; this.edges = []; this.grid = new Map(); this.pgrid = new Map(); this.c = []; this.nc = 0;
      for (let i = 0; i < 160; i++) this.c.push({});
      level.shapes.forEach((s, i) => this.add(s, i));
      this.hitB = 0; this.hitH = 0; this.matB = null; this.matH = null; this.touchB = false; this.touchH = false;
    }
    add(s, idx) {
      const p = s.pts, n = p.length; let A = 0;
      for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; }
      if (A < 0) p.reverse();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
      s.bb = [x0, y0, x1, y1];
      const M = MAT[s.mat] || MAT.stone;
      for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
        if (L < 1e-6) continue;
        const e = { ax: a[0], ay: a[1], dx, dy, L2: L * L, nx: dy / L, ny: -dx / L, f: M.f, e: M.e, m: s.mat };
        this.put(this.grid, e, Math.min(a[0], b[0]) - 0.7, Math.min(a[1], b[1]) - 0.7, Math.max(a[0], b[0]) + 0.7, Math.max(a[1], b[1]) + 0.7);
        (s.E = s.E || []).push(e);
      }
      this.put(this.pgrid, s, x0, y0, x1, y1);
    }
    put(g, o, x0, y0, x1, y1) {
      for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
        for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) {
          const k = j * KX + i; let a = g.get(k); if (!a) g.set(k, a = []); a.push(o);
        }
    }
    inside(s, x, y) {
      const p = s.pts; let r = false;
      if (x < s.bb[0] || x > s.bb[2] || y < s.bb[1] || y > s.bb[3]) return false;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const a = p[i], b = p[j];
        if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r;
      }
      return r;
    }
    solidAt(x, y) {
      const l = this.pgrid.get(Math.floor(y / CELL) * KX + Math.floor(x / CELL));
      if (l) for (const s of l) if (this.inside(s, x, y)) return true;
      return false;
    }
    collect(x, y, r, who) {
      const k = Math.floor(y / CELL) * KX + Math.floor(x / CELL);
      const pl = this.pgrid.get(k);
      if (pl) for (const s of pl) if (this.inside(s, x, y)) {
        let bd = 1e9, be = null;
        for (const e of s.E) {
          let t = ((x - e.ax) * e.dx + (y - e.ay) * e.dy) / e.L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const d = Math.hypot(x - e.ax - e.dx * t, y - e.ay - e.dy * t); if (d < bd) { bd = d; be = e; }
        }
        this.push(who, be.nx, be.ny, -(bd + r), be); return;
      }
      const l = this.grid.get(k); if (!l) return;
      const lim = r + P.margin;
      for (const e of l) {
        const px = x - e.ax, py = y - e.ay;
        if (px * e.nx + py * e.ny <= 0) continue;
        let t = (px * e.dx + py * e.dy) / e.L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const qx = px - e.dx * t, qy = py - e.dy * t, d2 = qx * qx + qy * qy;
        if (d2 > lim * lim || d2 < 1e-12) continue;
        const d = Math.sqrt(d2); this.push(who, qx / d, qy / d, d - r, e);
      }
    }
    push(who, nx, ny, gap, e) {
      if (this.nc >= 160) return;
      const c = this.c[this.nc++]; c.w = who; c.nx = nx; c.ny = ny; c.gap = gap; c.jn = 0; c.jt = 0; c.m = e.m;
      c.mu = e.f * (who ? P.muH : P.muB); c.e = e.e;
    }
    // s: {x,y,vx,vy,hx,hy,hvx,hvy,t}, (tx,ty): 어깨 기준 떡메 목표
    step(s, tx, ty) {
      const dt = P.dt, mb = P.mb, mh = P.mh, mu = mb * mh / (mb + mh), env = this.level.env(s.y);
      s.t += dt;
      s.vy -= P.g * env.g * dt;
      if (env.wind) s.vx += this.level.wind(s.t) * env.wind * dt;
      const sp = Math.hypot(s.vx, s.vy); if (sp > P.vmax) { s.vx *= P.vmax / sp; s.vy *= P.vmax / sp; }
      this.nc = 0; this.collect(s.x, s.y, P.rb, 0); const nb = this.nc; this.collect(s.hx, s.hy, P.rh, 1);
      for (let i = 0; i < this.nc; i++) {
        const c = this.c[i], vx = c.w ? s.hvx : s.vx, vy = c.w ? s.hvy : s.vy, vn = vx * c.nx + vy * c.ny;
        c.tgt = c.gap > 0 ? -c.gap / dt : Math.min(6, -0.15 * (c.gap + 0.005) / dt > 0 ? -0.15 * (c.gap + 0.005) / dt : 0);
        if (c.e && c.gap < 0.06 && vn < -2 && !c.w) c.tgt = Math.max(c.tgt, -c.e * vn);
      }
      let dx = s.hx - s.x, dy = s.hy - s.y - P.py, L = Math.hypot(dx, dy) || 1e-6;
      let ex = (tx - dx) * P.K, ey = (ty - dy) * P.K; const el = Math.hypot(ex, ey);
      if (el > P.VM) { ex *= P.VM / el; ey *= P.VM / el; }
      const Jm = P.F * dt, ux = dx / L, uy = dy / L, lim = (P.R * 1.03 - L) / dt;
      let mx = 0, my = 0, jr = 0;
      for (let it = 0; it < P.iters; it++) {
        let nx = mx + (ex - (s.hvx - s.vx)) * mu, ny = my + (ey - (s.hvy - s.vy)) * mu; const l = Math.hypot(nx, ny);
        if (l > Jm) { nx *= Jm / l; ny *= Jm / l; }
        let ax = nx - mx, ay = ny - my; mx = nx; my = ny;
        s.hvx += ax / mh; s.hvy += ay / mh; s.vx -= ax / mb; s.vy -= ay / mb;
        const vr = (s.hvx - s.vx) * ux + (s.hvy - s.vy) * uy;
        const o = jr; jr = Math.min(0, jr + (Math.max(lim, -4) - vr) * mu); const j = jr - o;
        if (j) { s.hvx += ux * j / mh; s.hvy += uy * j / mh; s.vx -= ux * j / mb; s.vy -= uy * j / mb; }
        for (let i = 0; i < this.nc; i++) {
          const c = this.c[i], m = c.w ? mh : mb; let vx = c.w ? s.hvx : s.vx, vy = c.w ? s.hvy : s.vy;
          const on = c.jn; c.jn = Math.max(0, on + (c.tgt - (vx * c.nx + vy * c.ny)) * m); const dn = (c.jn - on) / m;
          vx += c.nx * dn; vy += c.ny * dn;
          const wx = -c.ny, wy = c.nx, ot = c.jt, mm = c.mu * c.jn;
          let jt = ot - (vx * wx + vy * wy) * m; jt = jt > mm ? mm : jt < -mm ? -mm : jt; c.jt = jt; const d = (jt - ot) / m;
          vx += wx * d; vy += wy * d;
          if (c.w) { s.hvx = vx; s.hvy = vy; } else { s.vx = vx; s.vy = vy; }
        }
      }
      this.touchB = false; this.touchH = false; this.bnx = 0;
      for (let i = 0; i < this.nc; i++) {
        const c = this.c[i]; if (c.jn <= 0) continue;
        if (c.w) { this.touchH = true; if (c.jn > this.hitH) { this.hitH = c.jn; this.matH = c.m; } }
        else { this.touchB = true; this.bnx += c.nx; if (c.jn > this.hitB) { this.hitB = c.jn; this.matB = c.m; } }
      }
      s.x += s.vx * dt; s.y += s.vy * dt; s.hx += s.hvx * dt; s.hy += s.hvy * dt;
    }
  }
  const spawn = (x, y) => ({ x, y, vx: 0, vy: 0, hx: x + 1, hy: y + 0.6, hvx: 0, hvy: 0, t: 0 });
  G.Phys = { P, MAT, World, spawn };
})(R);
// 맵: "종류 틈 높이차 너비 두께" 를 이어 붙인다. 틈·높이차는 직전 발판 끝에서 잰다. t=방향 반대로.
// 특수: pegs n dy(말뚝 벽)  chim n dy(두 벽 사이)  @종류 dx dy w h(길이 아닌 장식 지형, 직전 발판 가운데 기준)
(function (G) {
  const BOUND = 13.5;
  const ZONES = [
    { id: 'yard', name: '장독대 마당', sub: '누구나 여기서 시작한다', path: `
      rock 2.5 .6 2.4 .6; jar .5 .7 1.4 1.3; jar .4 .6 1.6 1.9; dam .9 1.1 1.1 3; roof 1 1.3 7.5 1.2; brick -1.3 1.6 1.2 2;
      t; branch .8 1.6 2.2 .3; branch .8 1.5 2 .3; nest .7 1.2 1.2 .5; branch .6 1.6 2.4 .3; branch 1.1 1.4 1.6 .3;
      t; branch -.4 2 1.8 .3; branch 1 1.6 1.4 .3; jar .9 .9 1.3 1.3; branch 1 1.5 2 .3; dam .9 1.7 2.2 1.1;
      rock .9 1.8 1.6 1.2; t; rock -.3 2 2.2 1.1; rock 1 1.8 1.5 .9; rock .8 1.5 2.4 1.2; rock 1.1 1.7 1.3 .8` },
    { id: 'rock', name: '바위산', sub: '돌은 거짓말을 안 한다. 미끄러지는 건 늘 나다', path: `
      rock -4 1.6 2.4 1.7; rock .9 1.9 1.6 1; rock 1.1 1.5 1.2 .9; pegs 4 1.9; rock 1 .9 2.4 1; rock 1.3 1.2 1.2 .8;
      rock 1.2 1.6 .9 .8; t; rock 0 2 1.6 1; rock 1.4 -.8 1.4 .9; rock 1.3 1.6 1.2 .9; rock .8 2.1 2.2 1.3; pine 1 1.5 2.4 .3;
      pine .9 1.7 1.6 .3; rock 1 1.7 3.6 1.1; chim 5 1.7; rock .9 .8 1.8 1; rock 1.5 1.1 1 .8; rock 1.1 2 1.2 1;
      t; rock -.2 2.1 1.8 1; rock 1.2 1.9 1 .8; rock 1.2 1.9 1.6 1` },
    { id: 'bamboo', name: '대나무숲', sub: '바람이 불면 다들 흔들린다', path: `
      bamboo -3 1.8 2.4 .28; bamboo 1 1.8 1.8 .28; bamboo 1.2 1.5 1.4 .28; bamboo 1.1 1.8 1.2 .28; stump 1.1 .9 1 1.4;
      bamboo 1 1.9 2 .28; bamboo .9 2 1.2 .28; t; bamboo -.2 2.1 1.4 .28; bamboo 1.3 1.4 1.1 .28; bamboo 1.3 1.6 1.1 .28;
      stump 1.2 .7 .9 1.2; bamboo 1.2 1.9 1 .28; bamboo 1.2 1.9 1 .28; lantern 1.1 1.5 1 1.1; bamboo 1 1.9 2.6 .28;
      pegs 5 1.8; bamboo 1.2 1.2 1.8 .28; bamboo 1.4 1.4 .9 .28; bamboo 1.3 1.6 .9 .28; stump 1.2 1.4 1.1 1.2;
      t; bamboo -.2 2.2 1.4 .28; bamboo 1.2 1.9 1.2 .28; bamboo 1.2 1.9 1 .28` },
    { id: 'temple', name: '산사 처마', sub: '조용히. 다들 수행 중이다. 당신도', path: `
      stair -4 1 1.8 1; stair 0 .8 1.8 1.8; lantern .9 1.3 1 1.3; roof 1.2 1.6 5 1.1; roof -1.6 2.5 3.4 1; lantern .8 1.2 .9 1.2;
      t; roof .6 1.8 4 1; bell .9 1.4 1.3 1.6; roof .9 1.7 3 .9; roof -.8 2.4 2.2 .9; log 1.2 1.2 1.6 .4; log 1.2 1.7 1.3 .4;
      log 1.1 1.8 1.3 .4; t; roof -.4 2.2 3.4 1; bell 1 1.6 1.3 1.6; lantern 1.2 1.2 .9 1.1; roof .9 1.8 4.4 1; chim 4 1.8;
      log 1.1 1.2 1.4 .4; roof 1.1 1.7 2.6 .9; roof -.6 2.4 1.8 .8; bell .9 1.6 1.2 1.5` },
    { id: 'junk', name: '이삿짐 산', sub: '언젠가 쓰겠지, 하고 쌓아 둔 것들', path: `
      crate -6.5 1.3 1.5 1.3; crate .1 1.2 1.5 2.5; fridge .5 1.6 1.2 2.4; t; sofa 1.6 1.4 3.2 1.3; washer .8 1.6 1.4 1.5; books .7 1.3 1.2 1.6;
      piano 1 1.2 2.6 1.7; t; crate -.3 2 1.4 1.4; tv .9 1.5 1.5 1.2; wok 1.1 1.3 1.8 .6; washer 1 1.6 1.4 1.5; crate .7 1.7 1.2 1.2;
      t; sofa 1.6 1.3 3 1.3; books -.7 1.9 1 1.5; fridge 1.1 1.6 1.2 2.3; tv 1.2 1.4 1.3 1.1; crate -.2 2 1.4 1.4; wok 1.2 1.6 1.6 .6;
      mochi 1.1 .6 2.4 .9; crate 1.2 2.1 1.4 1.4; piano 1 1.5 2.4 1.7; books -.6 2 .9 1.5; washer 1.2 1.5 1.4 1.5; crate .9 1.8 1.1 1.1` },
    { id: 'build', name: '공사장', sub: '안전제일. 항아리는 해당 없음', path: `
      pipe -3 1.7 2 .6; beam 1 1.7 3 .4; beam 1.3 1.6 1.4 .4; pipe 1.2 1.3 1 .7; beam 1.1 1.9 1.4 .4; pegs 5 1.9;
      beam 1.4 1 2.4 .4; beam 1.5 1.2 1 .4; t; beam -.2 2.2 1.4 .4; hook 1.3 1.3 .9 .9; hook 1.5 1.1 .9 .9; hook 1.5 1.4 .9 .9;
      beam 1.3 1.6 2.8 .4; pipe .9 1.7 1.2 .7; beam 1.2 1.9 1.2 .4; beam 1.4 1.6 3.4 .4; chim 6 1.8; beam 1.4 .9 1.3 .4;
      hook 1.4 1.4 .9 .9; beam 1.3 1.8 1.4 .4; t; beam -.1 2.3 1.2 .4; beam 1.4 1.8 1 .4` },
    { id: 'apt', name: '아파트 외벽', sub: '1804호 할머니가 커튼을 닫았다', path: `
      ac -3 1.6 1.4 1; balcony .8 1.9 3 .9; ac .9 1.7 1.2 .9; sign 1.1 1.5 1.8 .7; ac 1 1.8 1.1 .9; ac 1.2 1.8 1 .9;
      balcony 1 1.8 2.6 .9; t; ac -.1 2.2 1.1 .9; sign 1.2 1.7 1.5 .6; ac 1.3 1.6 1 .9; ac 1.4 1.5 1 .9; balcony 1.1 1.9 2.8 .9;
      pegs 6 1.8; sign 1.3 1.1 1.6 .6; ac 1.4 1.5 1 .9; balcony 1.2 1.9 2.4 .9; t; sign -.2 2.2 1.5 .6; ac 1.4 1.7 1 .9;
      sign 1.4 1.5 1.2 .6; ac 1.3 1.9 1 .9; dish 1.3 1.5 1.2 .6; ac 1.2 1.9 1 .9` },
    { id: 'ice', name: '얼어붙은 하늘', sub: '여기까지 와서 미끄러지면 웃기겠지', path: `
      ice -4 1.4 2.4 1.4; ice .8 1.6 1.8 1; ice 1 1.5 1.6 .9; ice 1 1.6 1.6 .9; iciclebar 1.1 1.5 1.8 .4; ice .9 1.6 1.5 .9;
      t; ice -.3 1.9 2 1; ice 1 1.5 1.5 .9; ice 1.1 1.5 1.4 .9; iciclebar 1 1.6 1.6 .4; ice 1 1.5 3.4 1; chim 4 1.6; ice 1 .9 2 1;
      ice 1.1 1.5 1.4 .9; t; ice -.3 1.9 1.8 .9; iciclebar 1.1 1.5 1.4 .4; ice 1.1 1.5 1.4 .9; ice 1.1 1.5 1.3 .9; mochi 1 .8 2 .8;
      ice 1.1 1.9 1.6 1; ice 1 1.7 1.5 .9; iciclebar 1 1.7 1.4 .4` },
    { id: 'cloud', name: '구름 위', sub: '바람이 분다. 이번엔 진짜로', wind: 1, path: `
      cloud -3 1.6 2.6 .8; cloud 1 1.6 2 .8; kite 1.2 1.6 1.4 .5; cloud 1.2 1.5 1.8 .8; crane 1.2 1.6 1.6 .5; cloud 1.3 1.4 1.4 .7;
      t; cloud -.2 2 1.8 .7; crane 1.4 1.4 1.4 .5; crane 1.6 .9 1.4 .5; cloud 1.4 1.5 1.5 .7; kite 1.2 1.8 1.2 .5; cloud 1.3 1.6 2.6 .8;
      drum 1 1.4 1.3 1.2; cloud 1.1 1.7 1.4 .7; t; kite -.1 2.1 1.4 .5; cloud 1.5 1.3 1.3 .7; crane 1.5 1.5 1.3 .5; cloud 1.4 1.7 1.3 .7;
      drum 1.2 1.6 1.1 1.1; kite 1.3 1.7 1.2 .5; cloud 1.2 1.9 1.4 .7` },
    { id: 'stars', name: '별자리', sub: '북두칠성은 일곱 개다. 세면서 올라가라', path: `
      star -3 1.8 1.5 1.4; star 1.1 1.7 1.3 1.2; star 1.4 1.4 1.2 1.1; star 1.4 1.6 1.2 1.1; star 1.4 1.7 1.1 1; star 1.4 1.8 1.1 1; star 1.3 1.8 1.1 1;
      t; meteor -.2 2 1.8 .8; star 1.5 1.3 1.1 1; meteor 1.4 1.6 1.4 .8; star 1.5 1.5 1 1; star 1.4 1.8 1 1; meteor 1.4 1.6 3.4 .9; chim 6 1.8;
      star 1.4 1.1 1.1 1; star 1.5 1.5 1 1; meteor 1.4 1.7 1.4 .8; t; star -.1 2.2 1 1; star 1.5 1.6 1 1; star 1.5 1.7 1 1; meteor 1.4 1.8 1.5 .8` },
    { id: 'moon', name: '달', sub: '몸이 가볍다. 마음은 아직 아니다', g: 0.45, path: `
      moon -3 2 2.4 1.2; moon 1.8 2 1.6 1; moon 2.2 2.2 1.4 1; mochi 1.8 1 2.2 .9; moon 1.6 3 1.6 1; moon 2.2 2 1.2 .9; t; moon .2 2.8 1.6 1;
      jar 2 1.8 1.4 1.4; moon 1.8 2.4 1.4 1; mochi 2 .8 2 .9; moon 1.8 3 1.4 1; pegs 5 2.4; moon 2 1.6 1.4 1; moon 2.4 1.8 1.2 .9; t;
      moon .2 2.9 1.4 1; moon 2.4 2.2 1.2 .9; mortar 2 1.8 1.6 1.4; moon 1.8 2.6 1.6 1` },
  ];
  const DEF = { jar: 'stone', roof: 'tile', brick: 'stone', dam: 'stone', rock: 'stone', branch: 'wood', nest: 'wood', pine: 'wood', bamboo: 'wood',
    stump: 'wood', lantern: 'stone', stair: 'stone', bell: 'metal', log: 'wood', crate: 'wood', fridge: 'metal', sofa: 'wood', washer: 'metal', books: 'wood',
    piano: 'wood', tv: 'wood', wok: 'metal', mochi: 'mochi', pipe: 'stone', beam: 'metal', hook: 'metal', ac: 'metal', balcony: 'stone', sign: 'metal',
    dish: 'metal', ice: 'ice', iciclebar: 'ice', cloud: 'cloud', kite: 'wood', crane: 'wood', drum: 'wood', star: 'moon', meteor: 'stone', moon: 'moon', mortar: 'stone' };
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const rr = (a, b) => a + rnd() * (b - a);
  const box = (x, y, w, h) => [[x, y - h], [x + w, y - h], [x + w, y], [x, y]];
  const lerpPts = (x, y, w, h, u) => u.map(([a, b]) => [x + a * w, y - h + b * h]);

  function outline(kind, x, y, w, h) {
    switch (kind) {
      case 'rock': case 'meteor': case 'moon': {
        const p = [], n = Math.max(3, Math.round(w / 0.7));
        for (let i = 0; i <= n; i++) p.push([x + w * i / n, y - (i === 0 || i === n ? rr(.02, .12) : rr(0, .07))]);
        p.push([x + w - rr(0, .1), y - h * .45]); p.push([x + w * rr(.72, .85), y - h * rr(.85, 1)]);
        p.push([x + w * rr(.4, .6), y - h]); p.push([x + w * rr(.15, .28), y - h * rr(.8, .95)]); p.push([x + rr(0, .1), y - h * .45]);
        return p;
      }
      case 'ice': { // 양 끝에 턱이 있어 걸 수 있다
        const l = .13; return [[x, y], [x + .14, y], [x + .3, y - l], [x + w - .3, y - l], [x + w - .14, y], [x + w, y],
          [x + w - .06, y - h * .5], [x + w * .75, y - h * .8], [x + w * .55, y - h], [x + w * .3, y - h * .75], [x + .06, y - h * .5]];
      }
      case 'jar': case 'mortar': return lerpPts(x, y, w, h, [[.22, 0], [.78, 0], [.95, .35], [1, .6], [.9, .84], [.8, .9], [.86, 1], [.14, 1], [.2, .9], [.1, .84], [0, .6], [.05, .35]]);
      case 'roof': return lerpPts(x, y, w, h, [[.1, 0], [.9, 0], [.93, .3], [1, .62], [.985, .78], [.9, .62], [.8, .68], [.72, 1], [.28, 1], [.2, .68], [.1, .62], [.015, .78], [0, .62], [.07, .3]]);
      case 'nest': case 'wok': return lerpPts(x, y, w, h, [[.25, 0], [.75, 0], [.95, .5], [1, 1], [.9, 1], [.78, .66], [.22, .66], [.1, 1], [0, 1], [.05, .5]]);
      case 'dish': return lerpPts(x, y, w, h, [[.4, 0], [.6, 0], [.9, .5], [1, 1], [.9, 1], [.7, .7], [.3, .7], [.1, 1], [0, 1], [.1, .5]]);
      case 'sofa': return lerpPts(x, y, w, h, [[0, 0], [1, 0], [1, 1], [.87, 1], [.85, .55], [.15, .55], [.13, 1], [0, 1]]);
      case 'bell': return lerpPts(x, y, w, h, [[0, 0], [1, 0], [.93, .3], [.88, .75], [.7, .93], [.6, 1], [.4, 1], [.3, .93], [.12, .75], [.07, .3]]);
      case 'lantern': return lerpPts(x, y, w, h, [[.2, 0], [.8, 0], [.8, .62], [1, .7], [.92, .84], [.7, 1], [.3, 1], [.08, .84], [0, .7], [.2, .62]]);
      case 'mochi': { const p = []; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        p.push([x + w / 2 + Math.sign(c) * Math.pow(Math.abs(c), .7) * w / 2, y - h / 2 + Math.sign(s) * Math.pow(Math.abs(s), .8) * h / 2]); } return p; }
      case 'cloud': { const p = [], n = Math.max(3, Math.round(w / .55));
        for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const u = (i + k / 4) / n; p.push([x + w * u, y - .12 + Math.sin(k / 4 * Math.PI) * .12]); }
        p.push([x + w, y - .12], [x + w + .12, y - h * .5], [x + w * .85, y - h * .9], [x + w * .5, y - h], [x + w * .15, y - h * .9], [x - .12, y - h * .5]); return p; }
      case 'star': { const p = [], cx = x + w / 2, r = w / 2 / .951, cy = y - r; // 위 꼭짓점 하나 대신 두 팔이 위로
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .52 : r; p.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
        const m = Math.max(...p.map(q => q[1])); return p.map(q => [q[0], q[1] + y - m]); }
      case 'kite': return lerpPts(x, y, w, h, [[.5, 0], [.8, .25], [1, 1], [0, 1], [.2, .25]]);
      case 'crane': return lerpPts(x, y, w, h, [[.35, 0], [.65, 0], [.8, .4], [1, .85], [.97, 1], [.6, .8], [.4, .8], [.03, 1], [0, .85], [.2, .4]]);
      case 'hook': return lerpPts(x, y, w, h, [[.3, 0], [.7, 0], [1, .5], [1, 1], [0, 1], [0, .5]]);
      default: return box(x, y, w, h);
    }
  }

  function build() {
    seed = 7;
    const shapes = [], way = [], zones = [];
    const add = (kind, x, y, w, h, z, extra) => { const s = Object.assign({ kind, z, x, y, w, h, mat: DEF[kind] || 'stone', pts: outline(kind, x, y, w, h), sd: rnd() }, extra); shapes.push(s); return s; };
    shapes.push({ kind: 'ground', z: 0, mat: 'stone', x: -46, y: 0, w: 92, h: 8, sd: .3, pts: [[-46, -8], [46, -8], [46, 0], [-46, 0]] });
    shapes.push({ kind: 'cliff', z: 0, mat: 'stone', x: -54, y: 16, w: 8, h: 24, sd: .6, pts: box(-54, 16, 8, 24) });
    shapes.push({ kind: 'cliff', z: 0, mat: 'stone', x: 46, y: 16, w: 8, h: 24, sd: .1, pts: box(46, 16, 8, 24) });
    let cur = { l: -12.5, r: -11.5, y: 0 }, dir = 1;
    const wp = (x, y, z) => way.push({ x, y: y + .5, z });
    wp(-12, 0, 0);
    ZONES.forEach((Z, zi) => {
      if (zi) { // 구역 첫 바닥: 넓어서 추락을 가끔 받아 준다
        const lim = BOUND + 1, roomR = lim - cur.r - 1, roomL = cur.l - 1 + lim;
        if ((dir > 0 ? roomR : roomL) < 9) dir = roomR > roomL ? 1 : -1;
        const w = Math.min(11, dir > 0 ? roomR : roomL), x = dir > 0 ? cur.r + 1 : cur.l - 1 - w;
        const y = cur.y + (Z.g ? 1.6 : 1.8);
        shapes.push({ kind: 'floor', z: zi, floor: Z.id, mat: Z.id === 'ice' ? 'ice' : Z.id === 'cloud' ? 'cloud' : 'stone', x, y, w, h: 1.5, sd: rnd(),
          pts: [[x + .8, y - 1.3], [x + w * .5, y - 1.5], [x + w - .8, y - 1.3], [x + w, y - .5], [x + w - .1, y], [x + .1, y], [x, y - .5]] });
        cur = { l: x, r: x + w, y }; wp(dir > 0 ? x + 1 : x + w - 1, y, zi);
      }
      const y0 = cur.y, sx = zi ? way[way.length - 1].x : -12;
      zones.push({ id: Z.id, name: Z.name, sub: Z.sub, y0, sx, sy: y0 + .55, mid: zi ? (cur.l + cur.r) / 2 : 0, g: Z.g || 1, wind: Z.wind || 0, wp: way.length - 1 });
      const fit = (gap, w) => {
        let x = dir > 0 ? cur.r + gap : cur.l - gap - w;
        if (x + w > BOUND || x < -BOUND) { dir = -dir; gap = Math.min(gap, -.1); x = dir > 0 ? cur.r + gap : cur.l - gap - w; }
        return x;
      };
      for (const raw of Z.path.split(';')) {
        const a = raw.trim().split(/\s+/), k = a[0], n = a.slice(1).map(Number);
        if (k === 't') { dir = -dir; continue; }
        if (k === 'pegs') { // 한쪽 벽에 박힌 말뚝을 타고 오른다
          const [cnt, dy] = n, W = 1.3; let x = dir > 0 ? cur.r + 1.2 : cur.l - 1.2 - W;
          if (x + W > BOUND + 1 || x < -BOUND - 1) { dir = -dir; x = dir > 0 ? cur.r + 1.2 : cur.l - 1.2 - W; }
          const top = cur.y + (cnt + .9) * dy;
          add('wall', x, top, W, top - cur.y + 1, zi);
          for (let i = 1; i <= cnt; i++) { const pw = i % 2 ? .95 : .75, px = dir > 0 ? x - pw : x + W; add('peg', px, cur.y + i * dy, pw, .3, zi, { mat: 'wood', side: dir }); wp(px + pw / 2, cur.y + i * dy, zi); }
          cur = { l: x, r: x + W, y: top }; wp(x + W / 2, top, zi); continue;
        }
        if (k === 'chim') { // 마주 선 두 벽. 말뚝이 번갈아 나온다
          const [cnt, dy] = n, W = 1, gapW = 3.1, far = dir > 0 ? cur.r : cur.l - W, near = dir > 0 ? far - gapW - W : far + W + gapW;
          const top = cur.y + (cnt + .9) * dy;
          add('wall', far, top, W, top - cur.y + .8, zi);
          add('wall', near, top + 1.2, W, top + 1.2 - cur.y - 2.7, zi);
          for (let i = 1; i <= cnt; i++) {
            const onFar = i % 2 === (cnt % 2), rightWall = onFar === (dir > 0), wx = onFar ? far : near, pw = .85, px = rightWall ? wx - pw : wx + W, py = cur.y + i * dy;
            if (!onFar && py < cur.y + 2.9) { add('peg', far + (dir > 0 ? -pw : W), py, pw, .3, zi, { mat: 'wood', side: dir }); wp(far + (dir > 0 ? -pw / 2 : W + pw / 2), py, zi); continue; }
            add('peg', px, py, pw, .3, zi, { mat: 'wood', side: rightWall ? 1 : -1 }); wp(px + pw / 2, py, zi);
          }
          cur = { l: far, r: far + W, y: top }; wp(far + W / 2, top, zi); continue;
        }
        const [gap, dy, w, h] = n, x = fit(gap, w), y = cur.y + dy;
        const s = add(k, x, y, w, zi === 0 && y < 3.2 ? y : h, zi);
        cur = { l: x, r: x + w, y }; wp(x + w / 2, k === 'sofa' ? y - h * .45 : s.kind === 'star' ? y - .2 : y, zi);
      }
    });
    // 마지막: 달토끼의 절구터
    const w = 16, x = Math.max(-14, Math.min(14 - w, dir > 0 ? cur.r + 1.5 : cur.l - 1.5 - w)), over = x < cur.r && x + w > cur.l;
    const gx = over ? (cur.l + cur.r > 0 ? cur.l - 1 - w : cur.r + 1) : x, y = cur.y + 2;
    shapes.push({ kind: 'floor', floor: 'goal', z: 10, mat: 'moon', x: gx, y, w, h: 2, sd: .5, pts: [[gx + 1, y - 1.7], [gx + w / 2, y - 2], [gx + w - 1, y - 1.7], [gx + w, y - .6], [gx + w - .1, y], [gx + .1, y], [gx, y - .6]] });
    const side = gx > cur.l ? 1 : -1;
    wp(side > 0 ? gx + 1 : gx + w - 1, y, 10);
    const goal = { x: gx, y, w, side }; way.push({ x: gx + w / 2, y: y + .5, z: 10 });
    const top = y;
    const env = yy => { let z = 0; for (let i = 0; i < zones.length; i++) if (yy >= zones[i].y0 - 1) z = i; return zones[z]; };
    const zoneAt = yy => { let z = 0; for (let i = 0; i < zones.length; i++) if (yy >= zones[i].y0 - .2) z = i; return z; };
    // 7초 주기: 5초는 잔잔, 2초쯤 돌풍. 방향은 번갈아
    const wind = t => { const c = Math.floor(t / 7), u = t / 7 - c; return u > .62 ? Math.sin((u - .62) / .38 * Math.PI) * 4.2 * (c % 2 ? -1 : 1) : 0; };
    return { shapes, way, zones, goal, top, env, zoneAt, wind };
  }
  G.Level = { build };
})(R);
R.LINES = {
  zone: {
    yard: ['마우스를 천천히 돌려 보세요. 떡메가 따라옵니다.', '땅을 아래로 밀면 뜨고, 턱에 걸고 당기면 올라갑니다. 그게 전부입니다.'],
    rock: ['마당을 벗어났군요. 이제부터는 떨어지면 집이 보입니다.'], bamboo: ['대나무는 하루에 1미터도 자란답니다. 당신보다 빠르네요.'],
    temple: ['절에서는 뛰지 마세요. 항아리에 관한 규정은 없습니다.'], junk: ['누군가 이사를 가다 포기한 모양입니다. 그 마음, 이해하시죠?'],
    build: ['절반이 다 되어 갑니다. 아래는 보지 않는 편이 좋습니다.'], apt: ['엘리베이터는 주민 전용입니다.'],
    ice: ['얼음은 가운데가 미끄럽습니다. 양 끝의 턱을 믿으세요.'], cloud: ['돌풍은 잠깐입니다. 불 때는 걸고 버티고, 잦아들면 움직이세요.'],
    stars: ['소원을 빌 거라면 지금입니다. 손은 떡메에 두고요.'], moon: ['여기서는 몸이 절반도 안 나갑니다. 세게 밀면 멀리 갑니다. 너무 멀리도 갑니다.'],
  },
  small: ['괜찮습니다. 아는 길이잖아요.', '방금 그건 연습이었던 걸로 합시다.', '조금 내려왔을 뿐입니다. 조금요.', '장독은 멀쩡합니다. 다행이죠.', '손목에 힘을 빼 보세요. 마음에도요.', '서두르면 떡이 설익습니다.', '두 번째는 처음보다 빠릅니다. 대체로요.', '떡메는 잘못이 없습니다.'],
  mid: ['아까 지나온 풍경이네요. 다시 보니 어떤가요?', '올라온 시간은 사라지지 않습니다. 높이만 사라졌죠.', '중력은 늘 성실합니다.', '잠깐 물 한 잔 마셔도 됩니다. 항아리는 어디 안 갑니다.', '길을 외우게 되는 건, 여러 번 걸은 사람뿐입니다.', '한숨은 쉬어도 좋습니다. 마우스는 던지지 마세요.', '이번에도 처음 걸렸던 그 자리는 쉽게 지나갈 겁니다.'],
  big: ['……', '아무 말도 하지 않겠습니다.', '달은 아직 저기 있습니다. 원래 멀었어요.', '이 정도면 떨어진 게 아니라 여행입니다.', '항아리는 비어 있어야 담을 수 있다고들 합니다. 지금이 딱 비었네요.', '그만둬도 아무도 모릅니다. 계속해도 아무도 모르고요. 그러니 마음대로 하세요.'],
  yard: ['어서 오세요, 우리 집 마당입니다.', '장독대는 그대로네요. 김치도 잘 익고 있습니다.', '처음 자리입니다. 하지만 처음의 당신은 아니죠.'],
  idle: ['천천히 하세요. 달은 매일 뜹니다.', '생각할 시간은 공짜입니다.', '거기 앉아 있으니 경치가 좋지요?'],
  best: ['여기는 처음 와 보는 높이입니다.', '조금 전의 당신이 부러워할 자리예요.'],
};
(function () {
  let ac, out, windG, windF, noise, vol = .7, nextPluck = 0, last = 0;
  const SCALE = [0, 2, 5, 7, 9]; // 평조 다섯 음
  function start() {
    if (ac) { ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); out = ac.createGain(); out.gain.value = vol; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ac.createBufferSource(); n.buffer = noise; n.loop = true; windF = ac.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 400; windF.Q.value = .6;
    windG = ac.createGain(); windG.gain.value = 0; n.connect(windF).connect(windG).connect(out); n.start(); nextPluck = ac.currentTime + 2;
  }
  const TONE = { stone: [150, 900], wood: [210, 600], tile: [420, 2200], metal: [330, 3000], ice: [900, 4200], mochi: [90, 260], cloud: [110, 350], moon: [130, 700] };
  function hit(mat, pow, body) {
    if (!ac || ac.currentTime - last < .045) return; last = ac.currentTime;
    const [f, nf] = TONE[mat] || TONE.stone, t = ac.currentTime, v = Math.min(1, pow), o = ac.createOscillator(), g = ac.createGain();
    o.type = mat === 'metal' || mat === 'ice' ? 'triangle' : 'sine'; const b = body ? .62 : 1; o.frequency.setValueAtTime(f * b * 1.5, t); o.frequency.exponentialRampToValueAtTime(f * b, t + .05);
    const len = mat === 'metal' ? .3 : .13; g.gain.setValueAtTime(v * .4, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len);
    const n = ac.createBufferSource(), q = ac.createBiquadFilter(), h = ac.createGain(); n.buffer = noise; q.type = 'lowpass'; q.frequency.value = nf; h.gain.setValueAtTime(v * .35, t); h.gain.exponentialRampToValueAtTime(.001, t + .07);
    n.connect(q).connect(h).connect(out); n.start(t, Math.random()); n.stop(t + .08);
  }
  function pluck(f, t, v) { // 가야금 비슷한 뜯는 소리
    for (const [k, a, l] of [[1, 1, 1.8], [2, .4, .9], [3, .2, .5]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * k * 1.015, t); o.frequency.exponentialRampToValueAtTime(f * k, t + .08);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + l); o.connect(g).connect(out); o.start(t); o.stop(t + l); }
  }
  function tick(speed, wind, alt) {
    if (!ac) return; const t = ac.currentTime;
    windG.gain.setTargetAtTime(Math.min(.5, Math.max(0, speed - 7) * .025 + Math.abs(wind) * .07 + alt * .025), t, .12); windF.frequency.setTargetAtTime(300 + speed * 35 + Math.abs(wind) * 120, t, .15);
    if (t > nextPluck) { const n = 1 + Math.floor(Math.random() * 4); let q = t + .05, i = Math.floor(Math.random() * 8); const base = 146.8 * Math.pow(2, Math.floor(alt * 3) / 12 * 2);
      for (let k = 0; k < n; k++) { pluck(base * Math.pow(2, (SCALE[i % 5] + 12 * Math.floor(i / 5)) / 12), q, .07); q += [.35, .5, .7][Math.floor(Math.random() * 3)]; i = Math.max(0, Math.min(9, i + Math.floor(Math.random() * 5) - 2)); }
      nextPluck = q + 2 + Math.random() * 6; }
  }
  R.Snd = { start, hit, tick, quiet() { if (ac) ac.suspend(); }, vol(v) { vol = v; if (out) out.gain.value = v; },
    fanfare() { if (ac) [0, 1, 2, 3, 4, 5, 7].forEach((i, k) => pluck(220 * Math.pow(2, (SCALE[i % 5] + 12 * Math.floor(i / 5)) / 12), ac.currentTime + .3 + k * .22, .14)); } };
})();
// 그림: 한지·먹선·단청 색. 모든 지형은 충돌 모양과 똑같은 윤곽으로 그린다.
(function () {
  const INK = '#2b2622', H = (i, j = 0) => { let n = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, t) => { a = hex(a); b = hex(b); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const SKY = [[0, '#f3dcae', '#a9c4bd'], [70, '#ecd9b4', '#8fb4bb'], [150, '#f0c69a', '#7d9fb0'], [220, '#e89c74', '#6a7c9c'], [290, '#b8667a', '#3e4a78'], [350, '#5a5c94', '#232a56'], [400, '#2c3466', '#10142f'], [600, '#141735', '#05060f']];
  const sky = y => { let i = 0; while (i < SKY.length - 2 && y > SKY[i + 1][0]) i++; const a = SKY[i], b = SKY[i + 1], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
  let g, font = '"Nanum Myeongjo","Batang",serif';
  const path = p => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
  const line = (...a) => { g.beginPath(); g.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]); g.stroke(); };
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const circ = (x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); if (c) { g.fillStyle = c; g.fill(); } else g.stroke(); };
  const text = (t, x, y, size, c, al = 'center') => { g.save(); g.translate(x, y); g.scale(.01, -.01); g.font = `bold ${size * 100}px ${font}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, 0, 0); g.restore(); };
  const COL = { ground: '#8a6f4d', cliff: '#7d7566', rock: '#8c877b', wall: '#76716a', peg: '#8a5a34', jar: '#6e3f28', dam: '#a49a86', roof: '#46525c', brick: '#a5553b', branch: '#6b4a33', pine: '#6b4a33', nest: '#a3834f', bamboo: '#7f9a4e', stump: '#6f8a48',
    lantern: '#a8a295', stair: '#a8a295', bell: '#5f7a68', log: '#95653d', crate: '#b98a50', fridge: '#dfe6e2', sofa: '#a63a22', washer: '#e9e6dc', books: '#b8a27a', piano: '#26211f', tv: '#6b4a33', wok: '#3d3b3a', mochi: '#fbf3e6', pipe: '#a7a49b', beam: '#c4532d', hook: '#d8a02c',
    ac: '#ddd9cc', balcony: '#cbb996', sign: '#2f5d7c', dish: '#d8d8d2', ice: '#bfe0ea', iciclebar: '#a6d2e2', cloud: '#fbf6ea', kite: '#f4ead2', crane: '#fbf8f0', drum: '#a63a22', star: '#f0c650', meteor: '#6a5a68', moon: '#e2d8b8', mortar: '#a8a295' };
  const FLOOR = ['#8a6f4d', '#8c877b', '#6d7a4a', '#9b9484', '#8a7558', '#98948a', '#b4a68c', '#bfe0ea', '#fbf6ea', '#6a5a68', '#e2d8b8'];
  const SIGNS = ['치킨', '노래방', '세탁소', '미용실', '당구장', '분식', '피아노', '태권도'];

  function shape(s) {
    const { x, y, w, h, kind: k } = s, b = y - h, r = i => H(Math.floor(s.sd * 1e6), i), base = k === 'floor' ? FLOOR[s.z] : COL[k] || '#888';
    // 매달린 물건이 허공에 뜨지 않게 뒤쪽 받침부터
    g.strokeStyle = INK; g.lineCap = 'round'; g.lineJoin = 'round';
    if (k === 'hook' || k === 'kite' || k === 'lantern' && s.z === 2) { g.lineWidth = .04; line(x + w / 2, y, x + w / 2 + (k === 'kite' ? 1.5 : 0), y + (k === 'kite' ? -7 : 9)); }
    if (k === 'bell') { g.lineWidth = .16; g.strokeStyle = '#7b3322'; line(x - .2, b - .1, x - .2, y + .6); line(x + w + .2, b - .1, x + w + .2, y + .6); g.strokeStyle = INK; }
    path(s.pts); g.fillStyle = base; g.fill();
    g.save(); g.clip();
    g.fillStyle = 'rgba(30,20,15,.17)'; g.fillRect(x - .2, b - .2, w + .4, h * .38 + .2); // 아래 그늘
    g.fillStyle = 'rgba(255,250,230,.2)'; g.fillRect(x - .2, y - Math.min(.16, h * .2), w + .4, .3);
    g.lineWidth = .035; g.strokeStyle = 'rgba(43,38,34,.55)';
    if (k === 'rock' || k === 'meteor' || k === 'cliff' || k === 'floor' && [1, 9].includes(s.z)) { const n = Math.min(40, Math.ceil(w * h * 1.1)); for (let i = 0; i < n; i++) { const a = x + r(i) * w, c = b + r(i + 50) * h, l = .25 + r(i + 90) * .5; line(a, c, a + l * .5, c - l * .35, a + l * .35, c - l); } if (k === 'meteor') for (let i = 0; i < 3; i++) circ(x + r(i + 9) * w, b + (.3 + r(i + 4) * .5) * h, .1 + r(i) * .08, 'rgba(20,10,20,.35)'); if (k === 'rock' && s.z < 2) { g.fillStyle = '#5f7a4a'; for (let i = 0; i < w * 3; i++) { g.beginPath(); g.arc(x + r(i + 20) * w, y - .02, .1 + r(i) * .08, 0, 7); g.fill(); } } }
    else if (k === 'ground' || k === 'floor' && [0, 2, 4].includes(s.z)) { rect(x, y - .22, w, .4, k === 'ground' || s.z === 2 ? '#6d8a4c' : '#a08a66'); const n = w * 1.5; for (let i = 0; i < n; i++) circ(x + r(i) * w, y - .5 - r(i + 99) * Math.min(h, 5), .05 + r(i + 7) * .08, 'rgba(43,38,34,.25)'); }
    else if (k === 'wall') { if (s.z === 6 || s.z === 5) { for (let i = 0; i < h / .5; i++) { line(x, b + i * .5, x + w, b + i * .5); const o = i % 2 * .35; line(x + .3 + o, b + i * .5, x + .3 + o, b + i * .5 + .5); } } else if (s.z === 7) { g.fillStyle = '#a6d2e2'; g.fillRect(x, b, w, h); for (let i = 0; i < h; i++) line(x + r(i) * w, b + i, x + r(i + 5) * w, b + i + .8); } else if (s.z === 2) { g.fillStyle = '#6f8a48'; g.fillRect(x, b, w, h); for (let i = 0; i < 4; i++) line(x + i * w / 3, b, x + i * w / 3, y); for (let i = 0; i < h; i++) line(x, b + i + .4, x + w, b + i + .4); } else for (let i = 0; i < h * 1.8; i++) { const a = x + r(i) * w, c = b + i * .55; line(a, c, a + .3, c - .2, a + .2, c - .6); } }
    else if (k === 'jar') { g.strokeStyle = 'rgba(20,8,4,.5)'; line(x, b + h * .62, x + w, b + h * .62); line(x, b + h * .56, x + w, b + h * .56); g.fillStyle = 'rgba(255,230,190,.35)'; g.beginPath(); g.ellipse(x + w * .27, b + h * .6, w * .05, h * .17, .1, 0, 7); g.fill(); rect(x, b + h * .9, w, h * .1, '#54301f'); }
    else if (k === 'dam' || k === 'stair') { for (let i = 0; i * .45 < h; i++) for (let j = 0; j * .6 < w + .6; j++) { g.beginPath(); g.ellipse(x + j * .6 + (i % 2) * .3, b + i * .45 + .22, .27, .19, 0, 0, 7); g.stroke(); } }
    else if (k === 'roof') { for (let i = 0; i * .32 < w; i++) line(x + i * .32, b, x + i * .32 + (i * .32 < w / 2 ? .12 : -.12), y); rect(x, b, w, h * .16, '#a63a22'); for (let i = 0; i * .5 < w; i++) circ(x + i * .5 + .2, b + h * .16, .12, i % 2 ? '#2f7d6a' : '#e0b04a'); rect(x + w * .26, y - .14, w * .48, .2, '#2f3a43'); }
    else if (k === 'brick') { for (let i = 0; i * .25 < h; i++) { line(x, b + i * .25, x + w, b + i * .25); for (let j = 0; j < 3; j++) line(x + j * .5 + (i % 2) * .25, b + i * .25, x + j * .5 + (i % 2) * .25, b + i * .25 + .25); } }
    else if (['branch', 'pine', 'log', 'peg'].includes(k)) { line(x, y - h * .35, x + w * .7, y - h * .4); line(x + w * .2, y - h * .7, x + w, y - h * .65); }
    else if (k === 'bamboo') { for (let i = 0; i * .55 < w; i++) { g.lineWidth = .06; line(x + i * .55 + .3, b, x + i * .55 + .3, y); } }
    else if (k === 'stump') { for (let i = 0; i < 4; i++) line(x + i * w / 3.3, b, x + i * w / 3.3, y); line(x, b + h * .5, x + w, b + h * .5); }
    else if (k === 'nest' || k === 'books') { const n = Math.floor(h / .24); if (k === 'books') for (let i = 0; i < n; i++) { rect(x, b + i * h / n, w, h / n, ['#a63a22', '#2f5d7c', '#d9bb7a', '#4d7a5e', '#6e3f28'][Math.floor(r(i) * 5)]); line(x, b + i * h / n, x + w, b + i * h / n); rect(x + w * .15, b + i * h / n + .07, w * .25, .07, '#f4ead2'); } else for (let i = 0; i < 16; i++) line(x + r(i) * w, b + r(i + 3) * h, x + r(i + 8) * w, b + r(i + 5) * h); }
    else if (k === 'lantern') { rect(x + w * .3, b + h * .18, w * .4, h * .36, s.z === 2 ? '#e8954a' : '#4a433c'); circ(x + w / 2, b + h * .34, w * .13, '#ffe2a0'); line(x, b + h * .64, x + w, b + h * .64); }
    else if (k === 'bell') { line(x, b + h * .2, x + w, b + h * .2); line(x, b + h * .7, x + w, b + h * .7); circ(x + w / 2, b + h * .44, w * .14); for (let i = 0; i < 3; i++) circ(x + w * (.25 + i * .25), b + h * .8, .04, '#d9bb7a'); }
    else if (k === 'crate') { for (let i = 1; i < h / .35; i++) line(x, b + i * .35, x + w, b + i * .35); g.lineWidth = .12; g.strokeStyle = '#7c5529'; g.strokeRect(x + .06, b + .06, w - .12, h - .12); line(x, b, x + w, y); }
    else if (k === 'fridge') { line(x, b + h * .62, x + w, b + h * .62); rect(x + w * .8, b + h * .3, .08, .5, '#6b6b6b'); rect(x + w * .8, b + h * .7, .08, .35, '#6b6b6b'); rect(x + w * .2, b + h * .8, .22, .16, '#c4532d'); }
    else if (k === 'sofa') { rect(x, b, w, .15, '#54301f'); line(x + w * .5, b, x + w * .5, b + h * .55); line(x, b + h * .3, x + w, b + h * .3); for (let i = 1; i < 6; i++) circ(x + w * i / 6, b + h * .42, .04, '#5e1c10'); }
    else if (k === 'washer') { rect(x, y - .32, w, .32, '#c9c4b6'); g.lineWidth = .08; circ(x + w / 2, b + h * .4, w * .3, '#5f7f8c'); circ(x + w / 2, b + h * .4, w * .3); circ(x + w * .8, y - .16, .07, '#a63a22'); }
    else if (k === 'piano') { rect(x + .15, b + h * .45, w - .3, .24, '#f6f0e0'); g.strokeStyle = INK; for (let i = 0; i < w * 6; i++) line(x + .15 + i * .165, b + h * .45, x + .15 + i * .165, b + h * .45 + .24); rect(x + w * .3, y - .55, w * .4, .3, '#f4ead2'); }
    else if (k === 'tv') { rect(x + w * .1, b + h * .18, w * .62, h * .62, '#4b5d58'); circ(x + w * .86, b + h * .65, .08, '#d9bb7a'); circ(x + w * .86, b + h * .4, .08, '#d9bb7a'); }
    else if (k === 'pipe') { circ(x + w * .5, b + h / 2, h * .3, '#5a574f'); line(x + .15, b, x + .15, y); line(x + w - .15, b, x + w - .15, y); }
    else if (k === 'beam') { rect(x, b + h * .3, w, h * .4, '#8f3a1e'); for (let i = 0; i < w / .5; i++) circ(x + .25 + i * .5, b + h / 2, .04, '#f0b07a'); }
    else if (k === 'hook') { for (let i = -2; i < 6; i++) { g.lineWidth = .14; g.strokeStyle = INK; line(x + i * .35, b, x + i * .35 + .5, b + .5); } }
    else if (k === 'ac') { g.lineWidth = .05; circ(x + w * .4, b + h * .5, h * .34); circ(x + w * .4, b + h * .5, h * .18); line(x + w * .4 - h * .34, b + h * .5, x + w * .4 + h * .34, b + h * .5); for (let i = 0; i < 5; i++) line(x + w * .78, b + h * (.2 + i * .14), x + w * .95, b + h * (.2 + i * .14)); }
    else if (k === 'balcony') { rect(x, b, w, .22, '#9b8a6c'); g.lineWidth = .06; for (let i = 0; i * .3 < w; i++) line(x + i * .3 + .1, b + .2, x + i * .3 + .1, y - .1); }
    else if (k === 'sign') { g.fillStyle = ['#2f5d7c', '#a63a22', '#4d7a5e'][Math.floor(r(3) * 3)]; g.fillRect(x, b, w, h); text(SIGNS[Math.floor(r(1) * 8)], x + w / 2, b + h / 2, h * .62, '#fff6dc'); }
    else if (k === 'ice' || k === 'iciclebar' || k === 'floor' && s.z === 7) { g.strokeStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < w * 3; i++) { const a = x + r(i) * w, c = b + r(i + 9) * h; line(a, c, a + .3, c + .4); } }
    else if (k === 'cloud' || k === 'floor' && s.z === 8) { g.strokeStyle = 'rgba(80,110,140,.5)'; g.lineWidth = .05; for (let i = 0; i < w; i++) { const a = x + .4 + i, c = b + h * (.35 + r(i) * .3); g.beginPath(); g.arc(a, c, .2, 0, 4.6); g.arc(a + .02, c, .1, 4.6, 1, true); g.stroke(); } }
    else if (k === 'kite') { circ(x + w / 2, b + h * .5, h * .27, '#a63a22'); rect(x, y - .1, w, .1, '#2f5d7c'); }
    else if (k === 'crane') { rect(x, y - .15, .3, .2, INK); rect(x + w - .3, y - .15, .3, .2, INK); }
    else if (k === 'drum') { rect(x, y - .2, w, .2, '#f4ead2'); rect(x, b, w, .2, '#f4ead2'); for (let i = 0; i < 4; i++) line(x + i * w / 4, b + .2, x + (i + .5) * w / 4, y - .2, x + (i + 1) * w / 4, b + .2); }
    else if (k === 'moon' || k === 'floor' && s.z === 10) for (let i = 0; i < w * 1.6; i++) { g.beginPath(); g.ellipse(x + r(i) * w, b + (.2 + r(i + 5) * .6) * h, .12 + r(i + 2) * .12, .08, 0, 0, 7); g.fillStyle = 'rgba(90,80,60,.3)'; g.fill(); }
    g.restore();
    path(s.pts); g.lineWidth = k === 'mochi' || k === 'cloud' || k === 'star' ? .055 : .07; g.strokeStyle = k === 'star' ? '#fff3c0' : INK; g.stroke();
    // 윤곽 밖으로 나오는 장식(부딪히지 않음)
    if (k === 'branch' && s.sd > .2) for (let i = 0; i < 2; i++) { const a = x + w * (.25 + i * .5), c = b - .22; circ(a, c, .17, '#d9702c'); g.lineWidth = .04; g.strokeStyle = INK; circ(a, c, .17); }
    if (k === 'pine') { g.strokeStyle = '#3f5f45'; g.lineWidth = .05; for (let i = 0; i < 22; i++) { const a = x + r(i) * w; line(a, b, a + (r(i + 4) - .5) * .5, b - .35); } }
    if (k === 'bamboo') { g.fillStyle = '#5f7a3e'; for (let i = 0; i < 4; i++) { const a = x + r(i) * w; g.beginPath(); g.ellipse(a, b - .15, .07, .28, (r(i + 3) - .5) * 1.8, 0, 7); g.fill(); } }
    if (k === 'iciclebar' || k === 'ice') { g.fillStyle = 'rgba(200,232,240,.85)'; for (let i = 0; i < w * 2.2; i++) { const a = x + .3 + r(i) * (w - .6), t = b + (k === 'ice' ? h * .22 : .05); g.beginPath(); g.moveTo(a - .07, t); g.lineTo(a + .07, t); g.lineTo(a, t - .3 - r(i + 3) * .35); g.fill(); } }
    if (k === 'ac' || k === 'sign' || k === 'dish') { g.strokeStyle = INK; g.lineWidth = .06; line(x + w * .2, b, x + w * .35, b - .3); line(x + w * .8, b, x + w * .65, b - .3); }
  }

  // 구역 뒤에 깔리는 풍경. 부딪히는 지형보다 흐리게.
  function backdrop(L, v, t) {
    const Z = L.zones;
    for (let i = Z.length - 1; i >= 0; i--) {
      const y0 = Z[i].y0 - (i ? 1 : 0), y1 = i < 10 ? Z[i + 1].y0 - 1 : L.top + 30; if (y1 < v.y0 - 2 || y0 > v.y1 + 2) continue;
      const a = Math.max(y0, v.y0 - 1), b = Math.min(y1, v.y1 + 1), W = 16.5, id = Z[i].id, r0 = Math.floor(a), r1 = Math.ceil(b);
      const edge = (c, amp) => { g.fillStyle = c; g.beginPath(); g.moveTo(-W, a); for (let y = r0; y <= r1; y++) g.lineTo(-W + (H(y, i) - .5) * amp, Math.max(a, Math.min(b, y))); for (let y = r1; y >= r0; y--) g.lineTo(W + (H(y, i + 50) - .5) * amp, Math.max(a, Math.min(b, y))); g.closePath(); g.fill(); };
      g.save(); g.lineCap = 'round';
      if (id === 'yard') { // 감나무와 돌담
        g.fillStyle = '#c9b48a'; g.fillRect(-26, 0, 20, 2.2); g.fillStyle = '#5a6870'; g.beginPath(); g.moveTo(-26.5, 2.1); g.lineTo(-5.5, 2.1); g.lineTo(-6, 2.8); g.lineTo(-26, 2.8); g.fill();
        g.strokeStyle = '#a58a68'; for (const [x, w] of [[11, 1.5], [2, .8]]) { g.lineWidth = w; line(x, 0, x - .8, 9, x + .3, 18, x - .5, 27); g.lineWidth = w * .4; for (let k = 0; k < 9; k++) line(x - .3, 5 + k * 2.5, x + (k % 2 ? 5 : -6), 7.5 + k * 2.5); }
        for (let k = 0; k < 110; k++) { const y = 7 + H(k, 1) * 22; if (y > v.y0 - 1 && y < v.y1 + 1) { g.globalAlpha = .45; circ(-7 + H(k, 2) * 24, y, .35 + H(k, 3) * .5, H(k, 4) > .5 ? '#a9a55c' : '#c58a48'); } }
      } else if (id === 'rock') { edge('#b5ab95', 3); g.strokeStyle = 'rgba(80,70,58,.4)'; g.lineWidth = .06; for (let y = r0; y < r1; y++) for (let k = 0; k < 6; k++) { const x = -15 + H(y, k) * 29, l = .5 + H(y, k + 9) * 1.4; line(x, y, x + l * .4, y - l * .4, x + l * .25, y - l); } }
      else if (id === 'bamboo') { for (let k = 0; k < 34; k++) { const x = -16 + k * .97 + H(k, 7) * .6, w = .14 + H(k, 3) * .2; g.fillStyle = ['#a9b87f', '#94a869', '#b8c493'][k % 3]; g.fillRect(x, a, w, b - a); g.fillStyle = '#75894f'; for (let y = r0; y < r1; y++) if (H(y, k) > .45) g.fillRect(x - .03, y + H(k, 1), w + .06, .07); } g.fillStyle = 'rgba(85,115,65,.55)'; for (let y = r0; y < r1; y++) for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(-16 + H(y, k + 60) * 32, y + H(y, k), .09, .4, (H(y, k + 30) - .5) * 2.4 + Math.sin(t + k) * .06, 0, 7); g.fill(); } }
      else if (id === 'temple') { edge('#cdbf9f', 1); for (let k = -3; k <= 3; k++) { rect(k * 4.6 - .3, a, .6, b - a, '#a86a58'); } for (let y = Math.floor(a / 7); y * 7 < b; y++) { const Y = y * 7; if (Y < a) continue; rect(-W, Y, 33, .5, '#5e8f80'); for (let k = 0; k < 33; k++) circ(-W + k + .5, Y + .25, .16, k % 2 ? '#d9a44a' : '#b85a44'); g.fillStyle = '#e6dcc0'; for (let k = -3; k < 3; k++) { g.fillRect(k * 4.6 + 1, Y + 1.5, 2.6, 3.6); g.strokeStyle = '#a99874'; g.lineWidth = .05; for (let m = 1; m < 5; m++) { line(k * 4.6 + 1 + m * .52, Y + 1.5, k * 4.6 + 1 + m * .52, Y + 5.1); line(k * 4.6 + 1, Y + 1.5 + m * .72, k * 4.6 + 3.6, Y + 1.5 + m * .72); } } } }
      else if (id === 'junk') { edge('#b39a78', 2.5); for (let y = Math.floor(a / 1.6) - 1; y * 1.6 < b; y++) for (let k = 0; k < 13; k++) { const w = 1.4 + H(y, k) * 1.3, Y = Math.max(a, y * 1.6), hh = Math.min(b, y * 1.6 + 1.1 + H(y, k + 9) * .5) - Y; if (hh <= 0) continue; const x = -15.8 + k * 2.4 + H(y, k + 5) * .5; rect(x, Y, w, hh, ['#a88d6a', '#9c8a76', '#b08a70', '#94907c'][Math.floor(H(y, k + 2) * 4)]); g.strokeStyle = 'rgba(70,50,35,.35)'; g.lineWidth = .05; g.strokeRect(x, Y, w, hh); } }
      else if (id === 'build') { edge('#8f8a92', 0); g.strokeStyle = '#6b6470'; g.lineWidth = .16; for (let k = -4; k <= 4; k++) line(k * 4, a, k * 4, b); for (let y = Math.floor(a / 4) + 1; y * 4 < b; y++) { g.lineWidth = .3; line(-W, y * 4, W, y * 4); g.lineWidth = .07; for (let k = -4; k < 4; k++) if ((k + y) % 2) line(k * 4, y * 4, k * 4 + 4, Math.min(b, y * 4 + 4)); } }
      else if (id === 'apt') { edge('#8f7f86', 0); for (let y = Math.floor(a / 3); y * 3 < b; y++) for (let k = 0; k < 9; k++) { const Y = y * 3 + .6; if (Y < a || Y + 1.7 > b) continue; const x = -15.4 + k * 3.5, on = H(y, k) > .55; rect(x, Y, 2.3, 1.7, on ? '#e6bd74' : '#55526a'); g.strokeStyle = '#4a4552'; g.lineWidth = .08; g.strokeRect(x, Y, 2.3, 1.7); line(x + 1.15, Y, x + 1.15, Y + 1.7); if (on && H(y, k + 20) > .6) { circ(x + .55, Y + .75, .2, '#5a4038'); rect(x + .3, Y, .5, .56, '#5a4038'); } } }
      else if (id === 'ice') { edge('#5f82a6', 3); for (let y = r0 - 2; y < r1; y += 2) for (let k = 0; k < 6; k++) { const x = -15 + k * 5 + H(y, k) * 3; g.fillStyle = `rgba(190,225,240,${.1 + H(y, k + 4) * .16})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2.4, y + 1); g.lineTo(x + 1.5, y + 3); g.lineTo(x - .6, y + 2.1); g.fill(); } }
      else if (id === 'cloud') { for (let k = 0; k < 40; k++) { const Y = y0 + H(k, 5) * (y1 - y0), x = -26 + ((H(k, 6) * 52 + t * (.2 + H(k, 8) * .3)) % 52); if (Y < v.y0 - 2 || Y > v.y1 + 2) continue; g.fillStyle = 'rgba(235,225,235,.2)'; g.beginPath(); g.ellipse(x, Y, 2.5 + H(k, 1) * 3, .5 + H(k, 2) * .5, 0, 0, 7); g.fill(); } }
      else if (id === 'stars') { g.strokeStyle = 'rgba(240,215,140,.4)'; g.lineWidth = .05; g.setLineDash([.25, .25]); g.beginPath(); L.way.filter(q => q.z === 9).forEach((q, n) => n ? g.lineTo(q.x, q.y - .7) : g.moveTo(q.x, q.y - .7)); g.stroke(); g.setLineDash([]); }
      else if (id === 'moon') { g.beginPath(); g.arc(0, y0 + 75, 76, 0, 7); g.fillStyle = '#b9ae8e'; g.fill(); g.clip(); for (let k = 0; k < 70; k++) { const Y = y0 + H(k, 11) * 85; if (Y < v.y0 - 5 || Y > v.y1 + 5) continue; const R = .6 + H(k, 12) * 2.6; g.beginPath(); g.ellipse(-28 + H(k, 13) * 56, Y, R, R * .8, 0, 0, 7); g.fillStyle = 'rgba(120,108,84,.35)'; g.fill(); } }
      if (i && y0 > v.y0 - 3 && y0 < v.y1 + 3) { const m = g.createLinearGradient(0, y0 - 2, 0, y0 + 2), c = i < 7 ? '243,234,214' : '150,165,205'; m.addColorStop(0, `rgba(${c},0)`); m.addColorStop(.5, `rgba(${c},.75)`); m.addColorStop(1, `rgba(${c},0)`); g.fillStyle = m; g.fillRect(v.x0 - 1, y0 - 2, v.x1 - v.x0 + 2, 4); }
      g.restore();
    }
  }

  function far(ctx, W, HH, cam, S, top, t) { // 화면 좌표: 하늘, 해와 달, 일월오봉 능선
    const [lo, hi] = sky(cam.y), gr = ctx.createLinearGradient(0, 0, 0, HH); gr.addColorStop(0, hi); gr.addColorStop(1, lo); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, HH);
    const night = Math.max(0, Math.min(1, (cam.y - 270) / 90)); if (night) for (let i = 0; i < 170; i++) { ctx.globalAlpha = night * (.4 + .6 * Math.abs(Math.sin(t * .6 + i))); ctx.fillStyle = '#fff6da'; const r = 1 + H(i, 3) * 1.6; ctx.fillRect(H(i, 1) * W, ((H(i, 2) * HH * 1.2 + cam.y * 3) % (HH * 1.2)), r, r); } ctx.globalAlpha = 1;
    const u = Math.max(0, Math.min(1, cam.y / top)), day = 1 - night;
    if (day > 0) { ctx.globalAlpha = day; ctx.fillStyle = '#c8402a'; ctx.beginPath(); ctx.arc(W * .2 - cam.x * 2, HH * (.24 + u * 1.3), HH * .06, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    if (cam.y < 452) { const R = HH * (.035 + u * u * .2); ctx.fillStyle = '#fbf0cc'; ctx.beginPath(); ctx.arc(W * .8 - cam.x * 2, HH * .24, R, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(190,170,120,.5)'; for (const [a, b, c] of [[-.3, .2, .22], [.25, -.3, .16], [.35, .3, .2]]) { ctx.beginPath(); ctx.arc(W * .8 - cam.x * 2 + a * R, HH * .24 + b * R, c * R, 0, 7); ctx.fill(); } }
    const PK = [[.5, .62], [.27, .47], [.73, .47], [.06, .36], [.94, .36]];
    for (let l = 0; l < 3; l++) { const off = cam.y * (.9 + l * 1.6) * HH / 800, base = HH * (.86 + l * .1) + off; if (base - HH * .7 > HH) continue; ctx.fillStyle = mix(['#7fa0a0', '#5f8a7c', '#4d7560'][l], lo, .5 - l * .12);
      ctx.beginPath(); ctx.moveTo(-50, HH + 5); for (let x = -50; x <= W + 50; x += 14) { const q = (x + cam.x * (3 + l * 5) + l * W * .13) / W; let m = 0; for (const [c, a] of PK) m = Math.max(m, a * (1 - l * .3) * Math.exp(-Math.pow(Math.abs(((q - c + 10.5) % 1) - .5) / .085, 1.6))); ctx.lineTo(x, base - HH * m * .8 - Math.sin(x * .02 + l) * 6); } ctx.lineTo(W + 50, HH + 5); ctx.fill(); }
  }

  // 보드게임 방에서는 데구리가 항아리에 들어가요 (방의 데구리와 같은 픽셀 얼굴)
  const FACE = ['.kkkkkkkkkk.', 'kwwwwwwwwwwk', 'kwkkwwwwkkwk', 'kwkkwwwwkkwk', 'kwwwwwwwwwwk', 'kccwkwwkwcck', 'kwwwwkkwwwwk', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk'], WOW = ['kccwwkkwwcck', 'kwwwwkkwwwwk'];
  function deguri(oy, f, wow) { const q = .076; for (let r = 0; r < 10; r++) { const row = wow && (r === 5 || r === 6) ? WOW[r - 5] : FACE[r]; for (let c = 0; c < 12; c++) { if (row[c] === '.') continue; const face = r > 1 && r < 7 && c > 0 && c < 11, sh = face ? f * .03 : 0; if (face) rect((c - 6) * q, 1.16 + oy - (r + 1) * q, q + .004, q + .004, '#fff'); if (row[c] !== 'w') rect((c - 6) * q + sh, 1.16 + oy - (r + 1) * q, q + .004, q + .004, row[c] === 'k' ? '#2f3e66' : '#ffb3c7'); else if (!face) rect((c - 6) * q, 1.16 + oy - (r + 1) * q, q + .004, q + .004, '#fff'); } } }
  function hero(s, o) { // o: duck 0~1, tilt, gold, face
    const { x, y } = s, px = x, py = y + .45, dx = s.hx - px, dy = s.hy - py, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, dk = o.duck, f = o.face;
    const handle = () => { g.strokeStyle = INK; g.lineWidth = .15; const e = Math.max(L - 2.5, -.75); const ax = s.hx - ux * (L - e), ay = s.hy - uy * (L - e); line(ax, ay, s.hx, s.hy); g.strokeStyle = '#c08a4e'; g.lineWidth = .09; line(ax, ay, s.hx, s.hy); };
    g.save(); g.translate(x, y); g.rotate(o.tilt); g.lineCap = 'round'; g.lineJoin = 'round'; const oy = -dk * .75;
    if (o.tint) deguri(oy, f, o.fall); else {
    g.beginPath(); g.moveTo(-.3, .4); g.lineTo(-.27, .92 + oy); g.quadraticCurveTo(0, 1.08 + oy, .27, .92 + oy); g.lineTo(.3, .4); g.closePath(); g.fillStyle = '#f7f1e2'; g.fill(); g.strokeStyle = INK; g.lineWidth = .05; g.stroke();
    g.strokeStyle = '#2f5d7c'; g.lineWidth = .08; line(-.12, .98 + oy, .08, .6 + oy, .02, .42);
    circ(0, 1.2 + oy, .25, '#e8b98e'); g.strokeStyle = INK; g.lineWidth = .05; circ(0, 1.2 + oy, .25);
    g.fillStyle = INK; g.beginPath(); g.arc(0, 1.24 + oy, .26, .15, Math.PI - .15); g.fill(); circ(-.02 * f, 1.55 + oy, .09, INK); rect(-.27, 1.25 + oy, .54, .1, '#a63a22');
    circ(.09 * f, 1.17 + oy, .03, INK); circ(.19 * f, 1.17 + oy, .025, INK); g.lineWidth = .035; if (o.fall) circ(.13 * f, 1.05 + oy, .045, '#6e2a1c'); else line(.08 * f, 1.05 + oy, .18 * f, 1.06 + oy);
    }
    g.restore(); handle();
    const arm = (sx, d) => { const c = Math.cos(o.tilt), q = Math.sin(o.tilt), Y = (o.tint ? .6 : .82) + oy, ax = x + sx * c - Y * q, ay = y + sx * q + Y * c, k = Math.min(d, L - .2), hx = px + ux * k, hy = py + uy * k; g.strokeStyle = INK; g.lineWidth = .2; const mx = (ax + hx) / 2 + (sx > 0 ? .1 : -.1), my = (ay + hy) / 2 - .1; line(ax, ay, mx, my, hx, hy); g.strokeStyle = '#f7f1e2'; g.lineWidth = .13; line(ax, ay, mx, my, hx, hy); circ(hx, hy, .085, '#e8b98e'); g.strokeStyle = INK; g.lineWidth = .035; circ(hx, hy, .085); };
    arm(-.2 * f, .3); arm(.2 * f, .72);
    // 떡메 머리
    g.save(); g.translate(s.hx, s.hy); g.rotate(Math.atan2(uy, ux)); g.beginPath(); g.roundRect(-.15, -.27, .3, .54, .05); g.fillStyle = '#9a6536'; g.fill(); g.strokeStyle = INK; g.lineWidth = .055; g.stroke(); g.lineWidth = .03; line(-.13, .16, .13, .16); line(-.13, -.16, .13, -.16); g.restore();
    // 항아리
    g.save(); g.translate(x, y); g.rotate(o.tilt); const p = [[-.3, -.5], [.3, -.5], [.47, -.2], [.52, .06], [.44, .32], [.38, .38], [.42, .48], [-.42, .48], [-.38, .38], [-.44, .32], [-.52, .06], [-.47, -.2]];
    path(p); g.fillStyle = o.tint || (o.gold ? '#d9a530' : '#7a4329'); g.fill(); g.save(); g.clip(); rect(-.6, -.6, 1.2, .35, 'rgba(20,8,4,.25)'); g.strokeStyle = 'rgba(20,8,4,.55)'; g.lineWidth = .035; line(-.6, .12, .6, .12); line(-.6, .06, .6, .06); g.beginPath(); for (let i = 0; i <= 12; i++) { const a = -.6 + i * .1; g.lineTo(a, -.1 + (i % 2 ? .06 : 0)); } g.stroke(); g.fillStyle = 'rgba(255,235,200,.45)'; g.beginPath(); g.ellipse(-.27, .1, .045, .15, .15, 0, 7); g.fill(); g.restore(); path(p); g.strokeStyle = INK; g.lineWidth = .06; g.stroke(); g.restore();
  }
  function flag(x, y, name, on, t) { g.strokeStyle = INK; g.lineWidth = .08; line(x, y, x, y + 2.3); const w = Math.sin(t * 2 + x) * .08; g.beginPath(); g.moveTo(x, y + 2.25); g.quadraticCurveTo(x + .8, y + 2.25 + w, x + 1.9, y + 2.15); g.lineTo(x + 1.9, y + 1.5); g.quadraticCurveTo(x + .8, y + 1.6 + w, x, y + 1.6); g.closePath(); g.fillStyle = on ? '#a63a22' : '#f4ead2'; g.fill(); g.lineWidth = .05; g.stroke(); text(name, x + .95, y + 1.88, .27, on ? '#fff' : INK); }
  function rabbits(G, t) { const cx = G.x + G.w * (G.side > 0 ? .68 : .32), y = G.y;
    path([[cx - .5, y], [cx + .5, y], [cx + .3, y + .35], [cx + .65, y + 1], [cx - .65, y + 1], [cx - .3, y + .35]]); g.fillStyle = '#a8a295'; g.fill(); g.strokeStyle = INK; g.lineWidth = .06; g.stroke(); circ(cx, y + 1.05, .3, '#fbf3e6');
    for (const d of [-1, 1]) { const x = cx + d * 1.4, u = Math.max(0, Math.sin(t * 3 + (d > 0 ? Math.PI : 0))); g.fillStyle = '#fffaf0'; g.lineWidth = .05; for (const e of [-.12, .1]) { g.beginPath(); g.ellipse(x + e, y + 1.75, .08, .34, e, 0, 7); g.fill(); g.stroke(); } g.beginPath(); g.ellipse(x, y + .5, .42, .52, 0, 0, 7); g.fill(); g.stroke(); circ(x, y + 1.2, .3, '#fffaf0'); circ(x, y + 1.2, .3); circ(x - d * .14, y + 1.25, .04, '#a63a22'); if (d > 0) { g.strokeStyle = '#8a5a34'; g.lineWidth = .1; line(x - .2, y + .7, cx + .1, y + 1.3 + u * .8); g.strokeStyle = INK; } else { g.lineWidth = .1; g.strokeStyle = '#fffaf0'; line(x + .3, y + .7, x + .7, y + .9 + u * .15); g.strokeStyle = INK; } } }
  R.Draw = { set: c => g = c, font: f => font = f, far, backdrop, shape, hero, flag, rabbits, text, H };
})();
const { Phys, Level, LINES, Snd, Draw } = R;
// 게임 본체: 입력·물리 진행·자막·그리기. 단독판(game.js)과 보드게임 방(room-view.js)이 같이 써요.
const JarCore = function (root, o) {
  const { P, World, spawn } = Phys, L = o.level, W = new World(L), goal = o.goal ?? L.zones.length, topY = goal < L.zones.length ? L.zones[goal].y0 : L.top;
  const box = document.createElement('div'); box.className = 'jp-stage';
  box.innerHTML = '<canvas></canvas><div class="jp-hud"><b></b><div></div></div><div class="jp-clock"></div><div class="jp-zone"><b></b><span></span></div><div class="jp-cap"></div><div class="jp-side"></div>'; root.prepend(box);
  const [cv, hud, clock, zoneEl, cap, side] = box.children, ctx = cv.getContext('2d'), opt = o.opt;
  let S = 60, S0 = 60, VW = 100, VH = 100, dpr = 1, state = 'title', run = fresh(false), cam = { x: -6, y: 4 }, tg = { x: 1, y: .15 }, acc = 0, last = 0, T = 0, tilt = 0, duck = 0, face = 1, dust = [], idle = 0, air = 0, dead = false, raf = 0;
  function fresh(soft) { const z = L.zones[0]; return { s: spawn(z.sx, z.sy), time: 0, falls: 0, fallM: 0, best: 0, peak: 0, zone: 0, seen: [], soft, said: {} }; }
  const resize = () => { dpr = Math.min(2, devicePixelRatio || 1); VW = box.clientWidth || 100; VH = box.clientHeight || 100; cv.width = VW * dpr; cv.height = VH * dpr; S0 = VW < VH ? VW / 11 : Math.max(VH / 13.5, Math.min(VH / 9, VW / 22)); S = Math.min(S, S0); };
  const ro = new ResizeObserver(resize); ro.observe(box); resize();
  // 자막
  let capT = 0, queue = []; const say = (t, now) => { if (now) { queue = []; capT = 0; } queue.push(t); }, pick = k => { const a = LINES[k], n = run.said[k] || 0; run.said[k] = n + 1; return a[n % a.length]; };
  function caps(dt) { capT -= dt; if (capT < .5) cap.style.opacity = 0; if (capT <= 0 && queue.length) { const t = queue.shift(); cap.textContent = t; cap.style.opacity = 1; capT = 2.8 + t.length * .09; } }
  let zoneTm; function banner(z) { zoneEl.children[0].textContent = z.name; zoneEl.children[1].textContent = z.sub; zoneEl.style.opacity = 1; clearTimeout(zoneTm); zoneTm = setTimeout(() => zoneEl.style.opacity = 0, 3200); }
  let locked = false, lastTouch = null;
  const clampT = () => { const l = Math.hypot(tg.x, tg.y); if (l > P.R) { tg.x *= P.R / l; tg.y *= P.R / l; } else if (l < P.rmin) { if (l < 1e-6) tg.y = P.rmin; else { tg.x *= P.rmin / l; tg.y *= P.rmin / l; } } };
  const move = (dx, dy) => { tg.x += dx / S0 * opt.sens; tg.y -= dy / S0 * opt.sens; clampT(); idle = 0; };
  const lock = () => { try { const p = cv.requestPointerLock && cv.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch { } };
  const offs = [], on = (t, k, f, op) => { t.addEventListener(k, f, op); offs.push(() => t.removeEventListener(k, f, op)); };
  const rest = () => { if (state === 'play') { state = 'pause'; Snd.quiet(); o.onPause && o.onPause(); } };
  on(document, 'pointerlockchange', () => { const l = document.pointerLockElement === cv; if (locked && !l) rest(); locked = l; });
  on(document, 'mousemove', e => { if (state !== 'play') return; if (locked) move(Math.max(-250, Math.min(250, e.movementX)), Math.max(-250, Math.min(250, e.movementY))); else { const b = box.getBoundingClientRect(); tg.x = (e.clientX - b.left - VW / 2) / S + cam.x - run.s.x; tg.y = (VH / 2 - e.clientY + b.top) / S + cam.y - run.s.y - P.py; clampT(); idle = 0; } });
  on(cv, 'mousedown', () => { if (state === 'play' && !locked) lock(); });
  on(cv, 'touchstart', e => { lastTouch = e.touches[0]; }, { passive: true });
  on(cv, 'touchmove', e => { const t = e.touches[0]; if (state === 'play' && lastTouch) move((t.clientX - lastTouch.clientX) * 1.4, (t.clientY - lastTouch.clientY) * 1.4); lastTouch = t; e.preventDefault(); }, { passive: false });
  on(window, 'keydown', e => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'play') { unlock(); rest(); } } else if (e.code === 'KeyR' && state === 'play') toFlag(); });
  on(window, 'blur', rest);
  const unlock = () => { if (document.pointerLockElement === cv) document.exitPointerLock(); };
  function toFlag() { if (!run.soft) return; const z = L.zones[run.zone]; run.s = spawn(z.sx, z.sy); run.peak = z.y0; tg = { x: 1, y: .15 }; }

  function puff(x, y, n, c) { for (let i = 0; i < n; i++) dust.push({ x, y, vx: (Math.random() - .5) * 3, vy: Math.random() * 2, l: .5, c }); }
  const DUST = { ice: '#e8f8ff', mochi: '#fff', cloud: '#fff', moon: '#efe6c8', metal: '#ffd98a' };
  function sim(dt) {
    const s = run.s; acc = Math.min(acc + dt, .1); W.hitB = W.hitH = 0; const v0 = Math.hypot(s.vx, s.vy);
    let on = false; while (acc >= P.dt) { W.step(s, tg.x, tg.y); acc -= P.dt; on = on || W.touchB || W.touchH; }
    run.time += dt; idle += dt; air = on ? 0 : air + dt;
    if (W.hitH > .28) { Snd.hit(W.matH, W.hitH * .7, false); if (W.hitH > .5) puff(s.hx, s.hy, 4, DUST[W.matH] || '#cdb890'); }
    if (W.hitB > 1.2) { Snd.hit(W.matB, W.hitB * .11, true); if (W.hitB > 3) puff(s.x, s.y - .4, Math.min(18, W.hitB * 1.5), DUST[W.matB] || '#cdb890'); }
    const y = s.y - .5, z = L.zoneAt(y);
    if (W.touchB && v0 < 3) {
      const d = run.peak - y;
      if (d > 7) { run.falls++; run.fallM += d; say(y < 1.5 && d > 25 ? pick('yard') : d > 60 ? pick('big') : d > 22 ? pick('mid') : pick('small'), true); run.peak = y;  }
      else run.peak = Math.max(y, run.peak - dt * .5);
      if (y > run.best + 40 && run.seen.length > 1) { say(pick('best')); } if (y > run.best) run.best = y;
      if (!run.seen.includes(z)) { run.seen.push(z); run.zone = Math.max(run.zone, z); banner(L.zones[z]); o.onZone && o.onZone(z); LINES.zone[L.zones[z].id].forEach((t, i) => say(t, !i));  }
    }
    const G = L.goal; if (goal < L.zones.length ? W.touchB && y > L.zones[goal].y0 - .3 && y < L.zones[goal].y0 + 2 && z === goal : (W.touchB || W.touchH) && v0 < 4 && y > G.y - .3 && (G.side > 0 ? s.x > G.x + G.w * .5 : s.x < G.x + G.w * .5)) return finish();
    if (idle > 45) { idle = 0; say(pick('idle')); }
    let c = 0; for (const h of [1.45, 1.15, .9]) if (W.solidAt(s.x, s.y + h) || W.solidAt(s.x - .2, s.y + h) || W.solidAt(s.x + .2, s.y + h)) c = Math.max(c, (1.75 - h)); duck += (Math.min(1, c * 1.25) - duck) * Math.min(1, dt * 14);
    const want = W.touchB ? Math.max(-.35, Math.min(.35, -W.bnx * .35)) : Math.max(-.3, Math.min(.3, -s.vx * .03)); tilt += (want - tilt) * Math.min(1, dt * 9); if (Math.abs(tg.x) > .3) face = Math.sign(tg.x);
  }
  function finish() { state = 'end'; unlock(); Snd.fanfare(); cap.style.opacity = 0; queue = []; o.onFinish && o.onFinish(run); }
  let saveT = 0;
  function frame(now) {
    if (dead) return; raf = requestAnimationFrame(frame); Draw.set(ctx); const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; T += dt; const s = run.s;
    if (state === 'play') { sim(dt); if ((saveT += dt) > 2) { saveT = 0; o.onSave && o.onSave(); } caps(dt); }
    const fr = o.others ? o.others(dt) : [], gr = state === 'title' ? { s: S0 } : gather(fr); S += (gr.s - S) * (1 - Math.exp(-dt * 3));
    const tx = state === 'title' ? s.x - (VW > 800 ? 4 : 0) : gr.x ?? s.x, ty = Math.max(gr.y ?? s.y + .9, VH / S / 2 - 2.2), k = 1 - Math.exp(-dt * (5 + Math.min(14, Math.abs(s.vy) * .6)));
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; scene(ctx, VW, VH, dpr, cam, S, fr); if (state !== 'title') insets(fr);
    const env = L.env(s.y); if (state === 'play') Snd.tick(Math.hypot(s.vx, s.vy), env.wind ? L.wind(s.t) : 0, Math.max(0, s.y / L.top));
    hud.hidden = clock.hidden = state === 'title' || state === 'end';
    if (state === 'play') { hud.children[0].textContent = Math.max(0, s.y - .5).toFixed(0) + 'm'; hud.children[1].textContent = L.zones[L.zoneAt(s.y - .5)].name; clock.textContent = JarCore.fmt(run.time) + (run.soft ? '  ·  R 깃발로' : ''); }
  }
  function tag(ctx, name, x, y, S) { ctx.save(); ctx.translate(x, y); ctx.scale(1 / S, -1 / S); ctx.font = 'bold 14px "Malgun Gothic",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,16,14,.8)'; ctx.strokeText(name, 0, 0); ctx.fillStyle = '#fff'; ctx.fillText(name, 0, 0); ctx.restore(); }
  // 참여자를 한 화면에: 모일 수 있는 만큼은 카메라가 물러나 함께 담고, 너무 먼 사람은 오른쪽 작은 창으로
  const pips = new Map(); let together = new Set(), turn = 0;
  function gather(fr) {
    const s = run.s, b = [s.x, s.y, s.x, s.y], now = new Set(), MIN = .5;
    for (const f of [...fr].sort((p, q) => Math.abs(p.y - s.y) - Math.abs(q.y - s.y))) {
      const n = [Math.min(b[0], f.x), Math.min(b[1], f.y), Math.max(b[2], f.x), Math.max(b[3], f.y)], k = together.has(f.id) ? 1.12 : 1;
      if (n[3] - n[1] + 6 > VH / (S0 * MIN) * k || n[2] - n[0] + 5 > (VW - 200) / (S0 * MIN) * k) continue;
      n.forEach((v, i) => { b[i] = v; }); now.add(f.id);
    }
    together = now; if (!now.size) return { s: S0 };
    return { s: Math.max(S0 * MIN * .88, Math.min(S0, VH / (b[3] - b[1] + 6), (VW - 200) / (b[2] - b[0] + 5))), x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 + .6 };
  }
  function insets(fr) {
    const far = fr.filter(f => !together.has(f.id)), h = Math.min(132, Math.floor((VH - 80) / 5) - 8);
    for (const [n, p] of pips) if (!far.some(f => f.id === n)) { p.remove(); pips.delete(n); }
    far.forEach(f => { if (pips.has(f.id)) return; const d = document.createElement('div'); d.className = 'jp-pip'; d.innerHTML = '<canvas></canvas><span></span><b></b>'; d.children[1].textContent = f.name; side.append(d); pips.set(f.id, d); });
    if (!far.length) return; const f = far[turn++ % far.length], d = pips.get(f.id), c = d.firstChild, w = Math.round(h * 1.45);
    if (c.height !== h * dpr) { c.width = w * dpr; c.height = h * dpr; c.style.width = w + 'px'; c.style.height = h + 'px'; }
    d.children[2].textContent = (f.y > run.s.y ? '▲ ' : '▼ ') + Math.max(0, f.y - .5).toFixed(0) + 'm';
    scene(c.getContext('2d'), w, h, dpr, { x: f.x, y: Math.max(f.y + .6, 2) }, h / 6.5, fr, f);
  }
  // me: 이 화면의 주인공이 나인지. 작은 창은 친구가 주인공
  function scene(ctx, VW, VH, dpr, cam, S, fr, star) {
    const s = run.s; Draw.set(ctx); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); Draw.far(ctx, VW, VH, cam, S, L.top, T);
    ctx.setTransform(S * dpr, 0, 0, -S * dpr, (VW / 2 - cam.x * S) * dpr, (VH / 2 + cam.y * S) * dpr);
    const v = { x0: cam.x - VW / 2 / S, x1: cam.x + VW / 2 / S, y0: cam.y - VH / 2 / S, y1: cam.y + VH / 2 / S };
    Draw.backdrop(L, v, T);
    for (const q of L.shapes) if (q.bb[0] < v.x1 + 1 && q.bb[2] > v.x0 - 1 && q.bb[1] < v.y1 + 9 && q.bb[3] > v.y0 - 1) Draw.shape(q);
    L.zones.forEach((z, i) => { if (z.y0 > v.y0 - 3 && z.y0 < v.y1) Draw.flag(z.sx + (z.sx > z.mid ? -3.6 : i ? 1.6 : -3.2), z.y0, z.name, run.seen.includes(i), T); });
    if (L.goal.y < v.y1 + 1) Draw.rabbits(L.goal, T);
    const e = L.env(s.y), wd = e.wind ? L.wind(s.t) : 0; if (Math.abs(wd) > .3) { ctx.strokeStyle = `rgba(255,255,255,${Math.abs(wd) * .13})`; ctx.lineWidth = .05; for (let i = 0; i < 26; i++) { const w = v.x1 - v.x0 + 6, x = v.x0 - 3 + (((Draw.H(i, 1) * w + T * wd * 5) % w) + w) % w, y = v.y0 + Draw.H(i, 2) * (v.y1 - v.y0); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 1.2, y + .15, x - 2.4, y); ctx.stroke(); } }
    for (const f of fr) if (f.x > v.x0 - 3 && f.x < v.x1 + 3 && f.y > v.y0 - 3 && f.y < v.y1 + 3) { ctx.globalAlpha = f === star ? 1 : .6; Draw.hero(f, { duck: 0, tilt: 0, face: f.hx < f.x ? -1 : 1, gold: false, fall: false, tint: f.tint }); ctx.globalAlpha = 1; if (!star) tag(ctx, f.name, f.x, f.y + 2.05, S); }
    Draw.hero(s, { duck, tilt, face, gold: o.gold, tint: o.tint, fall: air > .5 && s.vy < -7 });
    if (!star) dust = dust.filter(d => { d.x += d.vx * .016; d.y += d.vy * .016; return (d.l -= .016) > 0; }); for (const d of dust) { ctx.globalAlpha = d.l * 1.6; ctx.fillStyle = d.c; ctx.beginPath(); ctx.arc(d.x, d.y, .06 + (.5 - d.l) * .16, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
    if (!star && (state === 'play' || state === 'pause')) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const h = VH * .5, x = 34, y = VH * .72, Y = m => y - h * Math.max(0, Math.min(1, m / topY)); ctx.fillStyle = 'rgba(20,16,14,.55)'; ctx.fillRect(x - 3, y - h, 6, h); ctx.fillStyle = '#fff'; for (const z of L.zones) if (z.y0 <= topY) ctx.fillRect(x - 6, Y(z.y0) - 1, 12, 2); ctx.fillStyle = '#e8b04a'; ctx.fillRect(x - 9, Y(run.best) - 1.5, 18, 3); for (const f of fr) { ctx.fillStyle = '#7fc4d8'; ctx.beginPath(); ctx.arc(x + 12, Y(f.y - .5), 4, 0, 7); ctx.fill(); } ctx.fillStyle = '#c8402a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, Y(s.y - .5), 6, 0, 7); ctx.fill(); ctx.stroke(); }
  }
  raf = requestAnimationFrame(frame);
  return {
    L, W, box, get run() { return run; }, get tg() { return tg; }, get state() { return state; }, get cam() { return cam; },
    load(r, soft) { run = Object.assign(fresh(soft), r || {}); tg = (r && r.tg) || { x: 1, y: .15 }; queue = []; capT = 0; cam.x = run.s.x; cam.y = run.s.y + .9; tilt = duck = 0; if (r) { zoneEl.style.opacity = 0; } },
    data: () => ({ ...run, tg }), play() { Snd.start(); state = 'play'; lock(); acc = 0; if (document.activeElement) document.activeElement.blur(); }, pause() { unlock(); rest(); }, title() { state = 'title'; unlock(); Snd.quiet(); }, end() { state = 'end'; unlock(); }, toFlag,
    put(x, y) { run.s = spawn(x, y); run.peak = y; cam.x = x; cam.y = y + .9; },
    dispose() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); offs.forEach(f => f()); clearTimeout(zoneTm); unlock(); Snd.quiet(); box.remove(); },
  };
};
JarCore.fmt = t => { t = Math.floor(t); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
const CSS = `.jp-stage{position:absolute;inset:0;overflow:hidden;font-family:"Nanum Myeongjo","Batang",serif;word-break:keep-all}
.jp-stage [hidden]{display:none!important}
.jp-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.jp-hud{position:absolute;left:28px;top:22px;pointer-events:none;color:#fff;text-shadow:0 1px 4px #000a}
.jp-hud b{font-size:30px;font-variant-numeric:tabular-nums}.jp-hud div{font-size:15px}
.jp-clock{position:absolute;right:28px;top:26px;pointer-events:none;color:#fff;text-shadow:0 1px 4px #000a;font-size:17px;font-variant-numeric:tabular-nums}
.jp-cap{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);width:max-content;max-width:min(760px,88%);text-align:center;font-size:21px;line-height:1.55;color:#fff;background:#1d1916cc;padding:10px 22px;border-radius:4px;opacity:0;transition:opacity .5s;pointer-events:none}
.jp-zone{position:absolute;left:5%;top:17%;width:90%;text-align:center;color:#fff;text-shadow:0 2px 10px #000b;opacity:0;transition:opacity 1s;pointer-events:none}
.jp-zone b{display:block;font-size:46px}.jp-zone span{font-size:18px}
.jp-side{position:absolute;right:14px;top:62px;display:flex;flex-direction:column;gap:8px;pointer-events:none}
.jp-pip{position:relative;border:2px solid #2b2622;border-radius:4px;overflow:hidden}.jp-stage .jp-pip canvas{position:static;display:block}
.jp-pip span,.jp-pip b{position:absolute;bottom:0;font:bold 13px "Malgun Gothic",sans-serif;color:#fff;background:#1d1916cc;padding:2px 6px}.jp-pip span{left:0;max-width:60%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.jp-pip b{right:0}
.jp{position:relative;flex:1;min-height:0;overflow:hidden;margin:3px;box-shadow:0 -3px 0 var(--ink),0 3px 0 var(--ink),-3px 0 0 var(--ink),3px 0 0 var(--ink);font-family:var(--font);color:var(--ink);word-break:keep-all}
.jp .jp-stage{font-family:var(--font)}.jp .jp-zone b{font-size:34px}.jp .jp-zone span{font-size:15px}
.jp .jp-cap{font-size:16px;background:var(--card);color:var(--ink);border-radius:0;bottom:22px;box-shadow:0 -3px 0 var(--ink),0 3px 0 var(--ink),-3px 0 0 var(--ink),3px 0 0 var(--ink)}
.jp .jp-pip{border:3px solid var(--ink);border-radius:0}.jp .jp-pip span,.jp .jp-pip b{font:700 12px var(--font);background:var(--card);color:var(--ink)}
.jp-ov{position:absolute;inset:0;display:flex;align-items:center;padding:12px 6%;overflow:auto}.jp-ov[hidden]{display:none}
.jp-panel{width:min(360px,100%);margin:auto 3px;padding:16px 18px}
.jp-panel h2{font:700 20px/1.3 var(--font);margin:0 0 6px;text-align:left}.jp-panel p{margin:0 0 12px;font-size:14px;line-height:1.55;text-align:left}
.jp-panel button{display:flex;justify-content:space-between;align-items:center;gap:10px;width:calc(100% - 6px);min-height:38px;margin:0 3px 13px;padding:6px 12px;font-size:15px;text-align:left;background:var(--chip)}
.jp-panel button small{font-size:12px;color:var(--soft)}.jp-panel button.main{background:var(--accent);color:#fff}.jp-panel button.main small{color:#fff}
.jp-panel button:hover,.jp-panel button:focus-visible{outline:3px solid var(--felt)}
.jp-ck,.jp-sens{display:flex;align-items:center;gap:8px;font-size:13px}.jp-sens input{flex:1;accent-color:var(--accent)}.jp-ck input{width:18px;height:18px;flex:none;accent-color:var(--accent)}
`;
// ---------- 방에서 함께 오르기 ----------
let LV = null; const level = () => LV || (LV = Level.build());
const GOALS = [[1, '바위산 입구', '짧게 한 판'], [3, '산사 처마', '제법 긴 판'], [5, '공사장', '오래 하는 판'], [8, '구름 위', '하루 잡고'], [11, '달토끼', '끝까지']];
const TINT = ['#ff7a59', '#5b7cff', '#4fcfa6', '#f6a821', '#b892ff', '#ff6f91']; // 엔진의 사람 색과 같아요
const hOf = (k) => Math.round(k >= 11 ? level().top : level().zones[k].y0);
const KEY = 'bg_jar-moon';
const loadAll = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const saveAll = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };

function view(ctx) {
  const me = ctx.me, L = level(), opt = Object.assign({ sens: 1 }, loadAll().opt), friends = {};
  Draw.font('Galmuri11,"Apple SD Gothic Neo",monospace');
  ctx.board.innerHTML = `<style>${CSS}</style><div class="jp"><div class="jp-ov"></div></div>`;
  const root = ctx.board.querySelector('.jp'), ov = root.querySelector('.jp-ov');
  let S = null, core = null, sentZ = 0, saved = null, begun = false, zAt = ctx.names.map(() => Date.now()), sent = '', sentAt = 0, softPick = true, volAt = 0, finWant = 0;
  const muted = () => localStorage.getItem('bg_mute') === '1';
  const slot = () => ctx.chat ? 'r' + S.seed : 'practice';
  function save() {
    if (me < 0 || !core || !S || S.goal < 0 || !begun) return;
    const a = loadAll(); a.runs = a.runs || {}; a.runs[slot()] = { goal: S.goal, at: Date.now(), run: core.data() }; a.opt = opt;
    const ks = Object.keys(a.runs).sort((x, y) => a.runs[y].at - a.runs[x].at); for (const k of ks.slice(6)) delete a.runs[k]; saveAll(a);
  }
  const forget = () => { const a = loadAll(); if (a.runs) delete a.runs[slot()]; saveAll(a); };
  // 데구리는 발판을 따라 콩콩 올라가는 모습만 보여 줘요
  function botAt(i) {
    const Z = L.zones, z = S.z[i], a = Z[z].wp, b = z + 1 < Z.length ? Z[z + 1].wp : L.way.length - 1, u = Math.min(.96, 1 - Math.exp(-(Date.now() - zAt[i]) / (130000 + i * 35000))) * (b - a), k = Math.floor(u), f = Math.min(1, (u - k) * 1.6), p = L.way[a + k], q = L.way[Math.min(b, a + k + 1)];
    const x = p.x + (q.x - p.x) * f + (z + k ? 0 : i * 1.1 * (1 - f)), y = p.y + .05 + (q.y - p.y) * f + Math.sin(f * Math.PI) * .7, w = f < 1 ? -Math.PI / 2 : .6; return { x, y, hx: x + Math.cos(w + i) * 1.4, hy: y + .45 + Math.sin(w) * 1.3, name: ctx.names[i], id: i, tint: TINT[i % 6] };
  }
  function others(dt) {
    const out = [];
    ctx.names.forEach((nm, i) => {
      if (i === me || !S) return; if (ctx.isBot(i)) { out.push(botAt(i)); return; }
      const f = friends[i]; if (!f) return; const k = Math.hypot(f.tx - f.x, f.ty - f.y) > 12 ? 1 : 1 - Math.exp(-dt * (f.gap > 700 ? 2.5 : 7));
      f.x += (f.tx - f.x) * k; f.y += (f.ty - f.y) * k; f.hx += (f.thx - f.hx) * k; f.hy += (f.thy - f.hy) * k; out.push(f);
    });
    if (core && begun) share(out); return out;
  }
  function share(list) { // 가까운 친구가 있으면 자주, 작은 창으로만 보이면 1초에 한 번 (메시지 수 아끼기)
    if (!ctx.chat || me < 0) return; const s = core.run.s, now = Date.now(), near = list.some((f) => f.tx !== undefined && Math.abs(f.y - s.y) < 24);
    if (now - sentAt < (near ? Math.max(250, 90 * ctx.names.length) : 1000)) return; const d = [s.x, s.y, s.hx, s.hy].map((v) => Math.round(v * 100)), t = d.join(); if (t === sent && now - sentAt < 6000) return; sent = t; sentAt = now; ctx.peek({ v: d }, 100);
  }
  const btn = (a, t, s, main) => `<button type="button" data-a="${a}" class="pb${main ? ' main' : ''}">${t}${s ? `<small>${s}</small>` : ''}</button>`;
  function panel(html) { ov.innerHTML = html ? `<div class="pb jp-panel">${html}</div>` : ''; ov.hidden = !html; }
  function pick() {
    if (me !== 0) return panel(`<h2>달까지 항아리</h2><p>${me < 0 ? '구경 중이에요. ' : ''}방장이 어디까지 오를지 고르고 있어요.</p>`);
    const p = !ctx.chat && loadAll().runs && loadAll().runs.practice;
    panel(`<h2>어디까지 오를까요?</h2><p>먼저 도착한 사람이 이겨요.</p>${p && p.run && p.run.s ? btn('resume', '지난 연습 이어하기', `${Math.max(0, p.run.s.y - .5).toFixed(0)}m · 목표 ${hOf(p.goal)}m`, true) : ''}${GOALS.map(([k, n, d]) => btn('g' + k, `${n} ${hOf(k)}m`, d)).join('')}<label class="jp-ck"><input type="checkbox" ${softPick ? 'checked' : ''} data-soft>순한 맛 (R 키로 마지막 구역 깃발로 돌아가기)</label>`);
  }
  function ready() { panel(`<h2>목표 ${hOf(S.goal)}m</h2><p>마우스를 움직이면 떡메가 따라와요. 땅을 밀면 뛰고, 턱에 걸고 당기면 올라가요.<br>쉬려면 Esc를 눌러요.${S.soft ? '<br>떨어지면 R 키로 마지막 구역 깃발에 돌아갈 수 있어요.' : ''}</p>${btn('go', saved ? '이어서 오르기' : '오르기 시작', '', true)}`); }
  function rest() { panel(`<h2>쉬는 중</h2><p>친구들은 계속 오르고 있어요.</p>${btn('go', '계속하기', '', true)}<label class="jp-sens">마우스 감도<input type="range" min="0.3" max="2.5" step="0.05" value="${opt.sens}" data-sens></label>`); }
  const act = (a) => {
    if (a === 'resume') { const p = loadAll().runs.practice; saved = p.run; ctx.send({ t: 'goal', g: p.goal, soft: !!p.run.soft }); }
    else if (a[0] === 'g' && a !== 'go') { if (!ctx.chat) forget(); ctx.send({ t: 'goal', g: +a.slice(1), soft: softPick }); }
    else if (a === 'go') { begun = true; panel(''); core.play(); Snd.vol(muted() ? 0 : .6); }
  };
  ov.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a); });
  ov.addEventListener('input', (e) => { if (e.target.dataset.sens !== undefined) opt.sens = +e.target.value; if (e.target.dataset.soft !== undefined) softPick = e.target.checked; });
  function make(goal) {
    if (core) core.dispose();
    core = JarCore(root, { level: L, goal, opt, others, tint: TINT[Math.max(0, me) % 6], onSave: save, onPause() { save(); if (S.done < 0) rest(); }, onFinish(r) { finWant = Math.max(1, Math.round(r.time)); ctx.send({ t: 'fin', sec: finWant }, { quiet: true }); } });
  }
  // 구역 도착 알리기: 다른 수와 겹쳐 못 보냈으면 다시 보내요
  const beat = () => {
    if (S && S.goal >= 0 && S.done < 0 && core && begun && me >= 0) { const z = Math.min(core.run.zone, S.goal - 1); if (finWant) ctx.send({ t: 'fin', sec: finWant }, { quiet: true }); else if (z > S.z[me]) ctx.send({ t: 'z', z }, { quiet: true }); Snd.vol(muted() ? 0 : .6); }
    ctx.later(1500, beat);
  };
  ctx.later(1500, beat);
  if (/[?&]test(&|=|$)/.test(location.search)) window.__jp = { get core() { return core; }, friends };
  return {
    draw(s) {
      const prev = S; S = s; s.z.forEach((z, i) => { if (prev && prev.z[i] !== z) { zAt[i] = Date.now(); if (i !== me && s.done < 0) ctx.toast(`${ctx.names[i]}: ${L.zones[z].name} 도착!`); } });
      if (s.goal < 0) { if (!core) make(11); if (!prev || prev.goal >= 0) pick(); return; }
      if (!prev || prev.goal < 0) {
        zAt = zAt.map(() => Date.now()); const r = (loadAll().runs || {})[slot()]; if (ctx.chat && r && r.goal === s.goal) saved = r.run;
        make(s.goal); core.load(saved, s.soft);
        if (me < 0) panel('<h2>구경 중</h2><p>오른쪽 작은 창에서 친구들을 볼 수 있어요.</p>'); else if (s.done < 0) ready();
      }
      if (s.done >= 0 && (!prev || prev.done < 0)) { if (core.state !== 'end') { core.end(); } forget(); panel(`<h2>${s.done === me ? '도착!' : ctx.names[s.done] + ' 도착!'}</h2><p>${hOf(s.goal)}m까지 ${JarCore.fmt(s.sec)}</p>`); }
    },
    peek(p, d) {
      if (!Number.isInteger(p) || p < 0 || p >= ctx.names.length || !d || !Array.isArray(d.v) || d.v.length !== 4 || !d.v.every(Number.isFinite)) return;
      const [x, y, hx, hy] = d.v.map((v) => Math.max(-100, Math.min(600, v / 100))), f = friends[p]; if (!f) friends[p] = { x, y, hx, hy, tx: x, ty: y, thx: hx, thy: hy, name: ctx.names[p], id: p, tint: TINT[p % 6], at: Date.now(), gap: 0 }; else Object.assign(f, { gap: Date.now() - f.at, at: Date.now(), tx: x, ty: y, thx: hx, thy: hy });
    },
    dispose() { save(); if (core) core.dispose(); },
  };
}

export default {
  id: 'jar-moon', name: '달까지 항아리', desc: '항아리에 들어간 데구리가 떡메 하나로 달까지! 먼저 도착하면 이겨요. 떨어지는 건 순식간이에요', author: '지닝', minutes: '10분~몇 시간', wide: true,
  players: { min: 2, max: 6 },
  rules: ['마우스를 움직이면 떡메가 따라와요. 땅을 밀면 뛰고, 턱에 걸고 당기면 올라가요', '방장이 고른 높이에 먼저 도착한 사람이 이겨요', '떨어지면 떨어진 곳에서 다시 올라가요. 순한 맛이면 R 키로 마지막에 도착한 구역 깃발로 돌아가요', '친구 항아리는 늘 보여요. 멀면 오른쪽 작은 창에 나와요. 서로 부딪히지는 않아요', 'Esc를 누르면 쉬어요. 나갔다 같은 방에 다시 들어오면 그 자리부터 이어서 해요', '점수는 오른 높이예요. 이긴 사람은 빨리 도착할수록 점수를 더 받아요'],
  score: { label: '높이 + 빠르기', order: 'high', format: (v) => v + '점' },
  thumb() { return `<svg viewBox="0 0 100 100" width="100%" height="100%"><rect width="100" height="100" fill="#3b4a78"/><circle cx="74" cy="25" r="16" fill="#ffe9a8"/><path d="M0 100V84l24-14 22 16 24-10 30 14v10z" fill="#4fcfa6"/><g stroke="#2f3e66" stroke-width="3" stroke-linejoin="round"><path d="M44 58 76 44" stroke="#c9926b" stroke-width="5"/><rect x="71" y="33" width="11" height="20" transform="rotate(-24 76 43)" fill="#c9926b"/><rect x="20" y="30" width="36" height="32" rx="3" fill="#fff"/><path d="M22 60h32l-2 6q9 8 1 18l-4 7H27l-4-7q-8-10 1-18z" fill="#ff7a59"/></g><path d="M26 39h6v7h-6zM44 39h6v7h-6zM35 50h6v3h-6z" fill="#2f3e66"/></svg>`; },

  setup(n, rng) { return { seed: Math.floor(rng() * 2 ** 31), goal: -1, soft: true, z: Array(n).fill(0), done: -1, sec: 0 }; },
  current: (s) => (s.done >= 0 ? -1 : s.goal < 0 ? 0 : -1),
  actors: (s) => (s.done >= 0 ? [] : s.goal < 0 ? [0] : s.z.map((_, i) => i)),
  play(s, p, a) {
    if (s.done >= 0 || !a || !Number.isInteger(p) || p < 0 || p >= s.z.length) return null;
    if (a.t === 'goal') return s.goal < 0 && p === 0 && GOALS.some((g) => g[0] === a.g) ? { ...s, goal: a.g, soft: !!a.soft } : null;
    if (s.goal < 0) return null;
    if (a.t === 'z') return Number.isInteger(a.z) && a.z > s.z[p] && a.z < s.goal ? { ...s, z: s.z.map((v, i) => (i === p ? a.z : v)) } : null;
    if (a.t === 'fin') return Number.isInteger(a.sec) && a.sec > 0 && a.sec < 1e7 ? { ...s, done: p, sec: a.sec } : null;
    return null;
  },
  result(s) { return s.done < 0 ? null : { winners: [s.done], scores: s.z.map((z, i) => (i === s.done ? hOf(s.goal) + Math.round(100 * 1200 / (1200 + s.sec)) : hOf(z))) }; },
  points: (s, i) => (s.done === i ? '도착!' : s.goal < 0 ? '준비' : hOf(s.z[i]) + 'm~'),
  bot(s, p, rng) { return s.goal < 0 ? { t: 'goal', g: 1, soft: true } : s.z[p] + 1 < s.goal ? { t: 'z', z: s.z[p] + 1 } : { t: 'fin', sec: Math.round(s.goal * (420 + rng() * 240)) }; },
  botKey: (s, p) => (s.goal < 0 ? 'g' : 'z' + s.z[p]),
  botDelay: (s, p, rng) => (s.goal < 0 ? 900 : Math.round((420 + rng() * 420) * 1000)),
  view,
};

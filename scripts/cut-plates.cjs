// Cut the plate photograph (an earlier design study's assembly.jpg, 1000x1000, five
// machined plates on black) into five neutral steel layers with alpha, for
// the home page "How I work" stages. Output: <outdir>/plate-1..5.webp at the
// photo's own resolution, plus the rectangles used in PlateStack.tsx.
//
//   node scripts/cut-plates.cjs <assembly.jpg> public/images/home-stack [debugdir]
//
// sharp is not a dependency: install it locally to rerun this script.
//
// Plates touch where each sits over the next, so they are split along seams
// (the bottom edge of the plate above), read off zoomed crops of the photo.
const sharp = require(require.resolve('sharp', { paths: [process.cwd()] }));
const [, , IN, OUT, DBG] = process.argv;
(async () => {
  const { data, info } = await sharp(IN)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const W = info.width,
    H = info.height,
    C = info.channels,
    N = W * H;
  const lum = new Float32Array(N);
  for (let i = 0; i < N; i++)
    lum[i] =
      0.2126 * data[i * C] +
      0.7152 * data[i * C + 1] +
      0.0722 * data[i * C + 2];
  const nb = (p, f) => {
    const x = p % W,
      y = (p / W) | 0;
    if (x > 0) f(p - 1);
    if (x < W - 1) f(p + 1);
    if (y > 0) f(p - W);
    if (y < H - 1) f(p + W);
  };

  // 1. Background: dark regions (lum < T) that touch the border or are large (the see-through holes).
  const T = 24;
  const comp = new Int32Array(N).fill(-1);
  const bg = new Uint8Array(N);
  let id = 0;
  for (let s = 0; s < N; s++) {
    if (lum[s] >= T || comp[s] !== -1) continue;
    const q = [s];
    comp[s] = id;
    let border = false;
    for (let k = 0; k < q.length; k++) {
      const p = q[k],
        x = p % W,
        y = (p / W) | 0;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) border = true;
      nb(p, (n) => {
        if (comp[n] === -1 && lum[n] < T) {
          comp[n] = id;
          q.push(n);
        }
      });
    }
    if (border) for (const p of q) bg[p] = 1;
    // Enclosed see-through holes: only the near-black void, not the dark inner walls.
    else if (q.length > 4000) for (const p of q) if (lum[p] < 21) bg[p] = 1;
    id++;
  }

  // Mask touch-up: plate 5's inner wall on the right (x 600-626, y 812-860)
  // is as black as the see-through void below it and was cut out with it.
  // Keep it solid above the void's real edge, the line (560,843)-(605,858).
  for (let y = 812; y <= 860; y++)
    for (let x = 600; x <= 626; x++)
      if (y < 843 + (x - 560) * (15 / 45)) bg[y * W + x] = 0;

  // 2. Split plates by seams: each seam is the bottom edge of the plate above,
  // read off zoomed crops of the photo (y as a function of x).
  const lerp = (x, x0, y0, x1, y1) =>
    y0 + ((Math.min(Math.max(x, x0), x1) - x0) / (x1 - x0)) * (y1 - y0);
  const seams = [
    () => 225,
    () => 397,
    (x) => (x <= 650 ? 592 : lerp(x, 650, 592, 720, 583)),
    (x) => (x <= 650 ? 769 : lerp(x, 650, 769, 720, 766)),
  ];
  const plateOf = new Int32Array(N).fill(-1);
  for (let p = 0; p < N; p++) {
    if (bg[p]) continue;
    const x = p % W,
      y = (p / W) | 0;
    let k = 0;
    while (k < seams.length && y > seams[k](x)) k++;
    plateOf[p] = k;
  }

  // distance to background (for soft edges)
  const dist = new Int32Array(N).fill(99);
  const dq = [];
  for (let p = 0; p < N; p++)
    if (bg[p]) {
      dist[p] = 0;
      dq.push(p);
    }
  for (let k = 0; k < dq.length; k++) {
    const p = dq[k];
    if (dist[p] >= 3) continue;
    nb(p, (n) => {
      if (dist[n] > dist[p] + 1) {
        dist[n] = dist[p] + 1;
        dq.push(n);
      }
    });
  }

  // mean luminance of steel plates, to bring the orange one to the same level once desaturated
  const sum = [0, 0, 0, 0, 0],
    cnt = [0, 0, 0, 0, 0],
    sat = [0, 0, 0, 0, 0];
  for (let p = 0; p < N; p++) {
    const k = plateOf[p];
    if (k < 0 || dist[p] < 3) continue;
    sum[k] += lum[p];
    cnt[k]++;
    const r = data[p * C],
      g = data[p * C + 1],
      b = data[p * C + 2];
    sat[k] += Math.max(r, g, b) - Math.min(r, g, b);
  }
  const mean = sum.map((s, k) => s / cnt[k]),
    msat = sat.map((s, k) => s / cnt[k]);
  console.log(
    'mean lum',
    mean.map(Math.round),
    'mean chroma',
    msat.map(Math.round)
  );
  const colourful = msat.indexOf(Math.max(...msat));
  const steel = mean.filter((_, k) => k !== colourful);
  const gain =
    steel.reduce((a, b) => a + b, 0) / steel.length / mean[colourful];
  console.log('desaturating plate', colourful, 'gain', gain.toFixed(2));

  const meta = [];
  for (let k = 0; k < 5; k++) {
    let x0 = W,
      y0 = H,
      x1 = 0,
      y1 = 0;
    for (let p = 0; p < N; p++)
      if (plateOf[p] === k) {
        const x = p % W,
          y = (p / W) | 0;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    x0 = Math.max(0, x0 - 1);
    y0 = Math.max(0, y0 - 1);
    x1 = Math.min(W - 1, x1 + 1);
    y1 = Math.min(H - 1, y1 + 1);
    const w = x1 - x0 + 1,
      h = y1 - y0 + 1;
    const out = Buffer.alloc(w * h * 4);
    let rx = 0,
      ry = 0;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const p = y * W + x,
          o = ((y - y0) * w + (x - x0)) * 4;
        if (plateOf[p] !== k) continue;
        let r = data[p * C],
          g = data[p * C + 1],
          b = data[p * C + 2];
        // All plates neutral: luminance only (removes the orange plate's colour and its spill).
        {
          const l = Math.min(255, lum[p] * (k === colourful ? gain : 1));
          r = g = b = Math.round(l);
        }
        const a =
          dist[p] >= 3
            ? 1
            : Math.max(0, Math.min(1, (lum[p] - 19) / (48 - 19)));
        out[o] = r;
        out[o + 1] = g;
        out[o + 2] = b;
        out[o + 3] = Math.round(a * 255);
        if (x > rx) {
          rx = x;
          ry = y;
        }
      }
    const name = `plate-${k + 1}`;
    await sharp(out, { raw: { width: w, height: h, channels: 4 } })
      .webp({ quality: 90, alphaQuality: 100, smartSubsample: true })
      .toFile(`${OUT}/${name}.webp`);
    if (DBG)
      await sharp(out, { raw: { width: w, height: h, channels: 4 } })
        .flatten({ background: '#f6f5f1' })
        .png()
        .toFile(`${DBG}/${name}-on-light.png`);
    meta.push({ name, x: x0, y: y0, w, h, rightX: rx, rightY: ry });
  }
  console.log(JSON.stringify({ width: W, height: H, plates: meta }));
})();

// A drawn model, so the page opens working without anyone's photo. Returns pixels plus an exact hair mask.
function drawSample(w = 720, h = 860) {
  const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
  let sd = 11; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, P = (g, d, f) => { g.fillStyle = f; g.fill(new Path2D(d)); };
  const grad = (g, x0, y0, x1, y1, ...s) => { const q = g.createLinearGradient(x0, y0, x1, y1); s.forEach((c, i) => q.addColorStop(i / (s.length - 1), c)); return q; };
  const strands = (g, list, n) => { // each: two bezier guides, strands interpolate between them
    for (const [a, b, k] of list) for (let i = 0; i < n * k; i++) { const t = R(), p = a.map((v, j) => v + (b[j] - v) * t + (j > 1 ? (R() - .5) * 9 : 0)), li = 12 + R() * 16 + Math.max(0, Math.sin(t * 19)) * 11; g.strokeStyle = `hsl(${18 + R() * 8} ${34 + R() * 12}% ${li}%)`; g.globalAlpha = .5; g.lineWidth = .8 + R() * 2.2; g.beginPath(); g.moveTo(p[0], p[1]); g.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]); g.bezierCurveTo(2 * p[6] - p[4], 2 * p[7] - p[5], p[8], p[9], p[10], p[11]); g.stroke(); } g.globalAlpha = 1; };
  const back = mk(), body = mk(), front = mk(), out = mk(), hair = '#26140f';
  P(back, 'M360 78C230 72 172 170 170 300C168 420 120 500 128 620C134 720 176 790 250 800L470 800C548 788 590 716 592 620C598 500 552 420 550 300C548 170 490 72 360 78Z', hair);
  strands(back, [[[350, 82, 200, 120, 190, 260, 176, 380, 116, 560, 190, 780], [350, 84, 280, 160, 270, 300, 262, 420, 230, 600, 300, 800], 1.2], [[370, 82, 520, 120, 530, 260, 544, 380, 604, 560, 530, 780], [370, 84, 440, 160, 450, 300, 458, 420, 490, 600, 420, 800], 1.2]], 520);
  P(body, 'M300 500L300 610C290 660 180 672 130 730C104 764 96 810 92 860L628 860C624 810 616 764 590 730C540 672 430 660 420 610L420 500Z', grad(body, 0, 500, 0, 860, '#a86f4e', '#c08560'));
  P(body, 'M300 520C330 580 392 580 420 520L420 580C392 622 330 622 300 580Z', '#8d5738');
  P(body, 'M92 860C96 790 120 740 170 706C230 760 300 790 360 790S490 760 550 706C600 740 624 790 628 860Z', '#8c1d4f'); P(body, 'M92 860C96 790 120 740 170 706C176 760 190 820 196 860Z', '#6d123b');
  P(body, 'M360 170C268 170 236 250 238 340C240 440 300 556 360 558S480 440 482 340C484 250 452 170 360 170Z', grad(body, 240, 200, 490, 520, '#cf9670', '#c48861', '#ab6f4c'));
  P(body, 'M482 330C482 440 422 554 360 558C420 530 452 440 452 330Z', '#9c603f55');
  for (const s of [-1, 1]) { body.save(); body.translate(360, 0); body.scale(s, 1);
    P(body, 'M96 272C78 256 44 256 24 270C46 262 76 266 96 276Z', '#2d1711'); P(body, 'M26 318C40 298 76 296 94 316C76 332 42 334 26 318Z', '#f8efe8');
    body.fillStyle = '#3c2015'; body.beginPath(); body.arc(60, 315, 15, 0, 7); body.fill(); body.fillStyle = '#120806'; body.beginPath(); body.arc(60, 315, 7, 0, 7); body.fill(); body.fillStyle = '#fff'; body.beginPath(); body.arc(60 + 5 * s, 309, 4, 0, 7); body.fill();
    P(body, 'M22 320C38 294 78 290 102 310C78 300 42 302 22 320Z', '#1a0c09'); P(body, 'M30 300C46 286 76 284 94 298C76 291 48 292 30 300Z', '#9a5f42');
    body.fillStyle = '#d2705f30'; body.beginPath(); body.ellipse(76, 395, 34, 24, 0, 0, 7); body.fill(); P(body, 'M8 414C20 408 28 416 22 424C16 420 10 420 6 422Z', '#8a4f35'); body.restore(); }
  P(body, 'M352 330C348 370 338 394 344 412C352 424 370 424 378 412C366 416 356 412 354 400C352 378 356 350 352 330Z', '#a4694877');
  P(body, 'M312 466C330 452 348 450 360 456C372 450 392 452 408 466C392 472 330 472 312 466Z', '#a63a49'); P(body, 'M312 466C330 472 392 472 408 466C394 496 326 496 312 466Z', '#c45261'); P(body, 'M338 482C352 488 370 488 384 482C370 480 352 480 338 482Z', '#e58a92');
  const lock = 'M352 84C250 86 190 170 190 300C188 420 150 480 158 600C166 680 200 720 238 730C222 640 262 560 256 460C250 380 246 330 262 280C280 222 330 190 352 150Z', lockR = 'M352 84C470 82 530 170 530 300C532 420 570 480 562 600C554 680 520 720 482 730C498 640 460 560 466 460C472 380 476 330 462 280C444 222 384 190 352 150Z';
  for (const [d, a, b] of [[lock, [352, 90, 230, 110, 200, 220, 194, 330, 150, 540, 190, 700], [352, 146, 300, 196, 262, 250, 252, 330, 250, 560, 232, 720]], [lockR, [352, 90, 474, 110, 520, 220, 526, 330, 570, 540, 530, 700], [352, 146, 404, 196, 458, 250, 468, 330, 470, 560, 488, 720]]]) { front.save(); front.clip(new Path2D(d)); P(front, d, hair); strands(front, [[a, b, 1]], 620); front.restore(); }
  out.fillStyle = grad(out, 0, 0, w, h, '#f3d3dc', '#e2a9ba'); out.fillRect(0, 0, w, h); out.fillStyle = '#ffffff40'; out.beginPath(); out.arc(360, 360, 330, 0, 7); out.fill();
  for (const g of [back, body, front]) out.drawImage(g.canvas, 0, 0);
  const A = g => g.getImageData(0, 0, w, h).data, bk = A(back), bd = A(body), fr = A(front), m = new Float32Array(w * h);
  for (let i = 0; i < m.length; i++) { const f = fr[i * 4 + 3] / 255; m[i] = f + (1 - f) * (1 - bd[i * 4 + 3] / 255) * bk[i * 4 + 3] / 255; }
  return { image: out.getImageData(0, 0, w, h), mask: m };
}

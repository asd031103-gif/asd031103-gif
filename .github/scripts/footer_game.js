// footer_base.svg(블럭 언덕 + THANKS FOR VISITING) 위에 플랫포머 장면을 그린다 → footer.svg (README 맨 아래)
// 공중 블럭 줄 1개 = 프로젝트 1개: 가운데 언어 색 아이템 블럭(머리글자) + 양옆 벽돌, 벽돌 줄 길이 = 코드 양(log)
// 빨간 모자 캐릭터가 블럭을 머리로 치면 보석 + 이름 + 용량이 튀어나오고, 마지막엔 골 깃대에 매달려 내려오며 CLEAR!
// 맨 위에 Top Languages처럼 색 = 어떤 프로젝트인지 범례
// 사용: node footer_game.js <user> [바탕=footer_base.svg] [출력=footer.svg]   (GH_TOKEN 필요, gh CLI 사용)
const { execSync } = require("child_process");
const fs = require("fs");
const [USER = "asd031103-gif", BASE = "footer_base.svg", OUT = "footer.svg"] = process.argv.slice(2);

const PROJECTS = ["SpecPilot", "Dogether"]; // 보여줄 프로젝트 (순서대로 왼쪽부터)
const SPOT = [150, 545];
const LIFT = [28, -7];                         // 블럭 줄을 땅에서 더 띄우는 높이 (프로젝트마다 다르게)                     // 블럭 줄 가운데 x
const GX = 770;                              // 골 깃대 x
const DOWN = 72, TXT = 2;                    // 풍경은 92 아래로, 글씨는 12만 → 글씨·범례와 블럭 사이 여유
const T = 14;                                // 한 바퀴 초
const COLORS = { Python: "#3572A5", JavaScript: "#f1e05a", TypeScript: "#3178c6", HTML: "#e34c26", CSS: "#663399", Java: "#b07219", C: "#555555", "C++": "#f34b7d", Shell: "#89e051", Kotlin: "#A97BFF", Go: "#00ADD8", Rust: "#dea584" };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const F = {
  A: "01110 10001 10001 11111 10001 10001 10001", B: "11110 10001 10001 11110 10001 10001 11110", C: "01110 10001 10000 10000 10000 10001 01110",
  D: "11110 10001 10001 10001 10001 10001 11110", E: "11111 10000 10000 11110 10000 10000 11111", F: "11111 10000 10000 11110 10000 10000 10000",
  G: "01110 10001 10000 10111 10001 10001 01111", H: "10001 10001 10001 11111 10001 10001 10001", I: "111 010 010 010 010 010 111",
  J: "00111 00010 00010 00010 00010 10010 01100", K: "10001 10010 10100 11000 10100 10010 10001", L: "10000 10000 10000 10000 10000 10000 11111",
  M: "10001 11011 10101 10101 10001 10001 10001", N: "10001 11001 10101 10011 10001 10001 10001", O: "01110 10001 10001 10001 10001 10001 01110",
  P: "11110 10001 10001 11110 10000 10000 10000", Q: "01110 10001 10001 10001 10101 10010 01101", R: "11110 10001 10001 11110 10100 10010 10001",
  S: "01111 10000 10000 01110 00001 00001 11110", T: "11111 00100 00100 00100 00100 00100 00100", U: "10001 10001 10001 10001 10001 10001 01110",
  V: "10001 10001 10001 10001 10001 01010 00100", W: "10001 10001 10001 10101 10101 11011 10001", X: "10001 10001 01010 00100 01010 10001 10001",
  Y: "10001 10001 01010 00100 00100 00100 00100", Z: "11111 00001 00010 00100 01000 10000 11111",
};
const glyph = (ch, x, y, p, col) => (F[ch] || F.O).split(" ").map((row, r) => [...row].map((b, k) => (b === "1" ? `<rect x="${+(x + k * p).toFixed(2)}" y="${+(y + r * p).toFixed(2)}" width="${+(p * 0.85).toFixed(2)}" height="${+(p * 0.85).toFixed(2)}" fill="${col}"/>` : "")).join("")).join("");
const blk = (x, y, c, s = 10, extra = "") => `<rect x="${x}" y="${y}" width="${s - 1}" height="${s - 1}" rx="${s / 4}" fill="${c}"${extra}/>`;
const label = (x, y, t, c = "#8b949e") => `<text x="${x}" y="${y}" text-anchor="middle" style="font:600 9px ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',monospace" fill="${c}">${esc(t)}</text>`;
// 블럭을 치면 이름 위로 함께 튀어나오는 작은 야광 별
const popStar = (cx, y) => ["....y....", "....y....", "...yyy...", "yyyyyyyyy", "..yyyyy..", "..yyyyy..", ".yy...yy.", ".y.....y."].map((row, r) => [...row].map((ch, k) => (ch === "." ? "" : `<rect x="${(cx - 6.3 + k * 1.4).toFixed(1)}" y="${(y + r * 1.4).toFixed(1)}" width="1.45" height="1.45" fill="#fff12e"/>`)).join("")).join("").replace(/^/, '<g filter="url(#glow)">') + "</g>";
const sizeTxt = (kb) => (kb >= 1000 ? (kb / 1024).toFixed(1) + "MB" : kb + "KB");

// 빨간 모자 캐릭터 (2px 칸, 오른쪽 보기)
const P = 2;
const BODY = ["..cccc..", ".cccccc.", ".hsss...", ".ssss...", "..ss....", ".ybby...", "yybbyy..", "sbbbbs..", ".bbbb...", ".bbbb..."];
const LEGS_A = [".b..b...", "kk..kk.."], LEGS_B = ["..bb....", "..kk...."];
const COL = { c: "#e5534b", h: "#5b3a22", s: "#f3c9a0", y: "#e5534b", b: "#6b4a32", k: "#30363d" };
const pix = (rows, oy = 0) => rows.map((row, r) => [...row].map((c, k) => (c === "." ? "" : `<rect x="${k * P}" y="${(r + oy) * P}" width="${P}" height="${P}" fill="${COL[c]}"/>`)).join("")).join("");
const CH = (BODY.length + 2) * P, CW = 8 * P;
const hero = `<g class="flip">${pix(BODY)}<g class="la">${pix(LEGS_A, BODY.length)}</g><g class="lb">${pix(LEGS_B, BODY.length)}</g></g>`;

function render(base, projects) {
  const head = base.match(/^<svg[^>]*>/)[0];
  const style = (base.match(/<style>[\s\S]*?<\/style>/) || [""])[0];
  const parts = base.slice(head.length).replace(style, "").replace(/<\/svg>\s*$/, "").match(/<rect[^>]*\/>|<[^>]+>[^<]*<\/[^>]+>|<[^>]+\/>/g) || [];
  const isText = (e) => /width="2\.13"/.test(e); // THANKS FOR VISITING 점 글씨
  const isFlake = (e) => /class="fl"/.test(e);  // 원래 짧게 떨어지던 눈 → 배너처럼 새로 그림
  const isMush = (e) => /width="1\.4"/.test(e);
  const leftMush = (e) => { const m = e.match(/<rect x="([\d.]+)" y="[\d.]+" width="2"/); return m && +m[1] < 130; }; // 맨 왼쪽 버섯은 뺌
  const nearFlag = (e) => { const m = e.match(/<rect x="([\d.]+)" y="[\d.]+" width="1\.6"/); return m && +m[1] > GX - 40 && +m[1] < GX + 10; }; // 깃발 천에 가리는 작은 장식은 뺌  // x≈300 작은 버섯 → 눈사람으로 바꿈
  let ls = 3;
  const lr = () => ((ls = (ls * 9301 + 49297) % 233280) / 233280);
  const GREENS = ["#9be9a8", "#40c463", "#30a14e", "#216e39"];
  const raw = parts.filter((e) => !isText(e) && !isFlake(e) && !isMush(e) && !nearFlag(e) && !leftMush(e) && !/width="2\.4"/.test(e)); // 버섯은 뺌 (덜 정신없게)
  // 버섯은 D 블럭 쪽으로 붙여서 (블럭·깃발 정가운데는 피함) (간격에 리듬: 모인 곳은 모이고 빈 곳은 비게)
  for (let k = 0; k < raw.length; k++) if (/width="2\.4"/.test(raw[k])) raw[k] = raw[k].replace(/<rect x="([\d.]+)"/, (m, x) => `<rect x="${(+x + 40).toFixed(1)}"`);
  const colTop = {};
  for (const e of raw) { const m = e.match(/<rect x="([\d.]+)" y="([\d.]+)" width="9"/); if (m && (colTop[m[1]] === undefined || +m[2] < colTop[m[1]])) colTop[m[1]] = +m[2]; }
  // 땅 윗면을 배너처럼 울퉁불퉁하게: 열마다 한 칸 빼거나 한두 칸 더 쌓음
  const keep = new Set(); // 작은 장식(버섯 등) 밑 열은 그대로 둬서 파묻히지 않게
  for (const e of raw) { const m = e.match(/<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/); if (m && m[2] !== "9") for (let k = -1; k <= 1; k++) keep.add(String(Math.floor(+m[1] / 10) * 10 + k * 10)); }
  const changed = new Set();
  // 혼자 툭 튀어나온 칸·혼자 패인 칸은 옆 칸 높이로 다듬음
  for (const x of Object.keys(colTop).sort((p, q) => p - q)) {
    if (keep.has(x)) continue;
    const L = colTop[String(+x - 10)], R = colTop[String(+x + 10)];
    if (L === undefined || R === undefined) continue;
    if (colTop[x] < L && colTop[x] < R) { const i = raw.findIndex((e) => e.startsWith(`<rect x="${x}" y="${colTop[x]}" width="9"`)); if (i >= 0) { raw.splice(i, 1); colTop[x] += 10; } }
    else if (colTop[x] > L && colTop[x] > R) { raw.push(`<rect x="${x}" y="${colTop[x] - 10}" width="9" height="9" rx="2.5" fill="#40c463"/>`); colTop[x] -= 10; }
  }
  for (const x of Object.keys(colTop).sort((p, q) => p - q)) {
    if (keep.has(x)) continue;
    if (changed.has(String(+x - 10))) { lr(); continue; } // 옆 칸이 바뀌었으면 그대로 → 완만하게
    const r = lr(), n = raw.filter((e) => e.includes(`<rect x="${x}" y=`) && e.includes('width="9"')).length;
    if (r < 0.06 && n > 2) { changed.add(x); const i = raw.findIndex((e) => e.startsWith(`<rect x="${x}" y="${colTop[x]}" width="9"`)); if (i >= 0) { raw.splice(i, 1); colTop[x] += 10; } }
    else if (r > 2) { changed.add(x); const k = 1; /* 한 칸만, 가끔 */ for (let j = 1; j <= k; j++) raw.push(`<rect x="${x}" y="${colTop[x] - 10 * j}" width="9" height="9" rx="2.5" fill="#40c463"/>`); colTop[x] -= 10 * k; }
  }
  // 동전 쪽 평평한 땅에 살짝 굴곡 (+ 한 칸 올림, - 한 칸 내림)
  for (const [x, d] of [["170", 1], ["180", 1], ["210", -1], ["240", 1]]) {
    if (colTop[x] === undefined) continue;
    if (d > 0) { colTop[x] -= 10; raw.push(`<rect x="${x}" y="${colTop[x]}" width="9" height="9" rx="2.5" fill="#40c463"/>`); }
    else { const i = raw.findIndex((e) => e.startsWith(`<rect x="${x}" y="${colTop[x]}" width="9"`)); if (i >= 0) { raw.splice(i, 1); colTop[x] += 10; } }
  }
  // 깃발 밑은 평평하게 채워서 깃발이 땅에 단단히 서게
  {
    const xs = [-30, -20, -10, 0].map((d) => String(Math.round((GX + d) / 10) * 10)).filter((x) => colTop[x] !== undefined);
    const tgt = Math.min(...xs.map((x) => colTop[x]));
    for (const x of xs) while (colTop[x] > tgt) { colTop[x] -= 10; raw.push(`<rect x="${x}" y="${colTop[x]}" width="9" height="9" rx="2.5" fill="#40c463"/>`); }
  }
  // 깃발 오른쪽은 계단처럼 한 칸씩만 내려가게
  for (let x = Math.round(GX / 10) * 10 + 10; x <= 850; x += 10) {
    const k = String(x), pk = String(x - 10);
    if (colTop[k] === undefined || colTop[pk] === undefined) continue;
    while (colTop[k] > colTop[pk] + 10) { colTop[k] -= 10; raw.push(`<rect x="${k}" y="${colTop[k]}" width="9" height="9" rx="2.5" fill="#40c463"/>`); }
  }
  // 버섯을 발밑 잔디 위에 딱 붙게
  {
    const idx = raw.map((e, k) => (/width="2\.4"/.test(e) ? k : -1)).filter((k) => k >= 0);
    const pos = idx.map((k) => raw[k].match(/<rect x="([\d.]+)" y="([\d.]+)"/)).map((m) => [+m[1], +m[2]]);
    if (pos.length) {
      const x0 = Math.min(...pos.map((p) => p[0])), x1 = Math.max(...pos.map((p) => p[0])) + 2.4, bot = Math.max(...pos.map((p) => p[1])) + 2.4;
      const cols = Object.keys(colTop).filter((x) => +x + 9 > x0 && +x < x1), grd = Math.min(...cols.map((x) => colTop[x]));
      const dy = grd - bot - 3; // 잔디 위로 살짝 띄움
      for (const k of idx) raw[k] = raw[k].replace(/ y="([\d.]+)"/, (m, y) => ` y="${(+y + dy).toFixed(1)}"`);
    }
  }
  // 땅 색: 위 배너처럼 깃허브 잔디 4색을 칸마다 섞되, 아래로 갈수록 진하게
  /* 땅 높이를 낮춤: 열마다 두께를 약 0.65배로 (최소 1칸), 바닥(120)은 그대로 */
  {
    const BOT = 120;
    for (const x of Object.keys(colTop)) {
      const rows = (BOT - colTop[x]) / 10 + 1, nr = Math.max(1, Math.round(rows * 0.65));
      colTop[x] = BOT - (nr - 1) * 10;
    }
    for (let k = raw.length - 1; k >= 0; k--) { const m = raw[k].match(/<rect x="([\d.]+)" y="([\d.]+)" width="9"/); if (m && +m[2] >= 55 && colTop[m[1]] !== undefined && +m[2] < colTop[m[1]]) raw.splice(k, 1); }
  }
  const land = raw.map((e) => e.replace(/<rect x="([\d.]+)" y="([\d.]+)" width="9"([^>]*?)fill="#\w+"( stroke="[^"]*" stroke-width="[^"]*")?/, (m, x, y, mid) => {
    const d = (+y - colTop[x]) / 10; // 위에서 몇 칸
    let v = Math.min(3, Math.floor(d * 0.53) + (lr() < 0.4 ? 1 : 0));
    if (v === 3 && lr() < 0.22) v = 2; // 가장 진한 초록은 조금만
    return `<rect x="${x}" y="${y}" width="9"${mid}fill="${GREENS[v]}"`;
  })).join(""), text = parts.filter(isText).join("");
  const top = {}, topFill = {};
  for (const m of land.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="9"[^>]*fill="(#\w+)"/g)) if (top[+m[1]] === undefined || +m[2] < top[+m[1]]) { top[+m[1]] = +m[2]; topFill[+m[1]] = m[3]; }
  const g = (x) => top[Math.max(0, Math.min(850, Math.round(x / 10) * 10))];

  let o = "", css = "", leg = "", lx = 2, caps = "", nq = 0;
  // 배너처럼: 맨 위 칸마다 얇은 눈이 천천히 쌓였다가 같이 사라짐 (20초 주기)
  let seed = 7;
  const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const SNW = ["#f2f8ff", "#dcecff"];
  const cap = (x, y, w = 9) => { // 코드트리처럼: 폭·두께·위치 제각각
    const h = [3.5, 4, 4.5, 5, 5.5][Math.floor(rand() * 5)], ww = w + Math.round(rand() * 6) - 2, dx = Math.round(rand() * 4) - 2;
    return `<rect x="${x - 0.5 + dx}" y="${y - h + 1}" width="${ww}" height="${h}" rx="2" fill="${SNW[nq++ % 2]}" stroke="#a9cdf0" stroke-width=".9"/>`;
  };
  for (const x of Object.keys(top).map(Number)) if (rand() > 0.8) caps += cap(x, top[x]); // 군데군데만
  const pts = [[0, 30]]; // [시점%, x, 점프 높이]
  projects.forEach((p, i) => {
    const x = SPOT[i], c = COLORS[p.lang] || "#8b949e", by = g(x) - CH - 14 - 12 - LIFT[i], hit = 10 + i * 20;
    leg += `<rect x="${lx}" y="4" width="10" height="10" rx="2.5" fill="${c}"/><text x="${lx + 17}" y="13.5" class="lt">${esc(p.name)} <tspan class="lp">${esc(p.lang)}</tspan></text>`;
    lx += 17 + (p.name.length + 1 + p.lang.length) * 7.2 + 22;
    const n = 2 * Math.max(0, Math.min(3, Math.round((Math.log10(Math.max(p.kb, 1)) - 1.2) * 2) >> 1)) + 1; // 1,3,5,7칸
    let blocks = "";
    for (let k = -(n >> 1); k <= n >> 1; k++) {
      const bx = x - 6 + k * 12;
      blocks += k === 0 ? blk(bx, by, c, 12, ` stroke="#00000022"`) + glyph(p.name[0].toUpperCase(), bx + 3.3, by + 2.2, 1.1, "#fff")
        : blk(bx, by, "#c8805a", 12, ` stroke="#00000022"`) + `<rect x="${bx + 1}" y="${by + 5}" width="9" height=".8" fill="#8a5238"/><rect x="${bx + 5}" y="${by + 1}" width=".8" height="4" fill="#8a5238"/>`;
    }
    for (let k = -(n >> 1); k <= n >> 1; k++) { rand(); } /* 블럭 위 눈 없음 (난수 순서 유지) */
    o += `<g class="bk${i}">${blocks}</g>`;
    o += `<g class="gm${i}" opacity="0"><rect x="${x - 3}" y="${by - 10}" width="6" height="6" rx="1.3" transform="rotate(45 ${x} ${by - 7})" fill="${c}" stroke="#fff" stroke-width=".8"/>${label(x, by - 26, p.name, c)}${label(x, by - 17, sizeTxt(p.kb))}</g>`;
    css += `.bk${i}{animation:bk${i} ${T}s infinite}@keyframes bk${i}{0%,${hit - 1}%{transform:none}${hit}%{transform:translateY(-4px)}${hit + 2}%,100%{transform:none}}`;
    css += `.gm${i}{animation:gm${i} ${T}s infinite}@keyframes gm${i}{0%,${hit}%{opacity:0;transform:none}${hit + 2}%{opacity:1;transform:translateY(-6px)}${hit + 16}%{opacity:1;transform:translateY(-6px)}${hit + 20}%,100%{opacity:0;transform:translateY(-6px)}}`;
    const sx = x - CW / 2;
    pts.push([hit - 5, sx], [hit - 2, sx], [hit, sx, 12 + LIFT[i]], [hit + 3, sx], [hit + 6, sx]);
  });

  // 눈사람 (버섯 하나 대신): 2px 칸, w 눈, k 눈·단추, n 당근 코, r 목도리, t 나뭇가지 팔
  const SNOWMAN = [
    "...wwww...", "..wwwwww..", "..wkwwkw..", "..wwwwwnn.", "..wwwwww..", "...wwww...",
    "..rrrrrr..", "...wwwrr..", "t.wwwwww.t", ".twwkwwwt.", "..wwwwww..", ".wwwwkwww.", ".wwwwwwww.", "..wwwwww..",
  ];
  const SC = { w: "#f2f8ff", k: "#30363d", n: "#f0883e", r: "#e5534b", t: "#7a5c48" };
  const smx = 400, smy = Math.min(g(smx), g(smx + 10), g(smx + 19)) - SNOWMAN.length * 2; // 평평한 땅 위, 발밑 가장 높은 땅에 맞춤
  o += SNOWMAN.map((row, r) => [...row].map((c, k) => (c === "." ? "" : `<rect x="${smx + k * 2}" y="${smy + r * 2}" width="2" height="2" fill="${SC[c]}"${c === "w" ? ' stroke="#a9cdf0" stroke-width=".25"' : ""}/>`)).join("")).join("");

  // 골 깃대: 점프해서 매달려 미끄러져 내려오면 깃발이 올라가고 CLEAR!
  const gy = Math.min(...[-30, -20, -10, 0].map((d) => g(GX + d))), ph = 58, ptop = gy - ph; // 깃발·받침이 옆 땅에 안 겹치게 가장 높은 땅에 맞춤
  o += blk(GX - 6, gy - 10, "#8b949e", 12) + `<rect x="${GX - 1}" y="${ptop}" width="2.4" height="${ph - 10}" fill="#8b949e"/><rect x="${GX - 3}" y="${ptop - 6}" width="7" height="7" rx="3.5" fill="#2da44e"/>`;
  o += `<g class="gf"><path d="M${GX - 1} ${gy - 22}h-22l6 5-6 5h22z" fill="#2da44e"/></g>`;
  o += `<g class="clr" opacity="0">${label(GX - 62, ptop + 4, "CLEAR!", "#2da44e")}${label(GX - 62, ptop + 14, `${projects.length} PROJECTS`)}</g>`;
  pts.push([60, 700], [66, GX - 14], [69, GX - 12, 44], [72, GX - 12, 40], [80, GX - 12], [83, GX + 14], [90, GX + 14], [100, 30]);
  css += `.gf{animation:gf ${T}s infinite}@keyframes gf{0%,72%{transform:none}80%,94%{transform:translateY(-${ph - 32}px)}100%{transform:none}}`;
  css += `.clr{animation:clr ${T}s infinite}@keyframes clr{0%,80%{opacity:0}81%,94%{opacity:1}96%,100%{opacity:0}}`;
  css += `.vis{animation:vis ${T}s infinite}@keyframes vis{0%,89%{opacity:1}90%,99%{opacity:0}100%{opacity:1}}`;

  // ── 볼거리: 코인 · 불꽃놀이(골인)
  o += `<defs><filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`; // 야광 별 빛 번짐 — 서로 떨어뜨려 빈 곳은 비워 둠 ──
  const tAt = (x) => { // 캐릭터가 x를 지나는 시점(%)
    for (let i = 0; i + 1 < pts.length; i++) { const [a, xa] = pts[i], [b, xb] = pts[i + 1]; if (xb > xa && x >= xa && x <= xb) return a + ((x - xa) / (xb - xa)) * (b - a); }
    return 50;
  };
  const px = (rows, ox, oy, p, C) => rows.map((row, r) => [...row].map((c, k) => (c === "." ? "" : `<rect x="${ox + k * p}" y="${oy + r * p}" width="${p}" height="${p}" fill="${C[c]}"/>`)).join("")).join("");
  const pop = (cls, t, inner) => { css += `.${cls}{opacity:0;animation:${cls} ${T}s infinite}@keyframes ${cls}{0%,${t.toFixed(1)}%{opacity:0;transform:none}${(t + 1).toFixed(1)}%{opacity:1}${(t + 7).toFixed(1)}%{opacity:0;transform:translateY(-10px)}100%{opacity:0}}`; return `<g class="${cls}">${inner}</g>`; };
  // 코인: 뺌 (덜 정신없게)
  [].forEach((x, i) => {
    const t = tAt(x), y = g(x) - 30;
    css += `.cn${i}{animation:cn${i} ${T}s infinite}@keyframes cn${i}{0%,${(t - 0.4).toFixed(1)}%{opacity:1;transform:none}${(t + 1.5).toFixed(1)}%{opacity:0;transform:translateY(-10px)}97%{opacity:0;transform:none}100%{opacity:1}}`;
    o += `<g class="cn${i}"><rect x="${x}" y="${y}" width="8" height="10" rx="3" fill="#f2c94c" stroke="#c99a12"/><rect x="${x + 3}" y="${y + 2.5}" width="2" height="5" fill="#fff7c2"/></g>`;
    o += pop(`cp${i}`, t, label(x + 4, y - 3, "+1", "#c99a12"));
  });
  // 불꽃놀이: 깃발 근처에만 3개, 색·크기·시점 제각각
  [[GX - 92, ptop - 8, 9, "#ff9a1f", 80], [GX - 22, ptop - 24, 13, "#f778ba", 82.5], [GX + 44, ptop - 2, 10, "#58a6ff", 85]].forEach(([cx, cy, R, c, dl], i) => {
    let b = "";
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; b += `<rect x="${(cx + Math.cos(a) * R - 1.5).toFixed(1)}" y="${(cy + Math.sin(a) * R - 1.5).toFixed(1)}" width="3" height="3" rx=".8" fill="${c}"/><rect x="${(cx + Math.cos(a + 0.4) * R * 0.5 - 1).toFixed(1)}" y="${(cy + Math.sin(a + 0.4) * R * 0.5 - 1).toFixed(1)}" width="2" height="2" fill="${c}"/>`; }
    css += `.fw${i}{opacity:0;transform-origin:${cx}px ${cy}px;animation:fw${i} ${T}s infinite}@keyframes fw${i}{0%,${dl}%{opacity:0;transform:scale(.2)}${dl + 2}%{opacity:1;transform:scale(1)}${dl + 7}%{opacity:0;transform:scale(1.35)}100%{opacity:0}}`;
    o += `<g class="fw${i}">${b}</g>`;
  });

  // 걷기: 땅 높이 따라가고, 다음 지점이 왼쪽이면 뒤집기
  // 걷는 길을 10px마다 쪼개서 잔디 높이를 그대로 따라가게 (잔디 속으로 파고들지 않게)
  const foot = (x) => Math.min(g(x + 3), g(x + CW - 3));
  const path = [];
  pts.forEach(([t, x, j = 0], i) => {
    path.push([t, x, j]);
    const n = pts[i + 1];
    if (!n || j || (n[2] || 0)) return;
    const steps = Math.floor(Math.abs(n[1] - x) / 10);
    for (let k = 1; k < steps; k++) path.push([+(t + ((n[0] - t) * k) / steps).toFixed(2), x + ((n[1] - x) * k) / steps, 0]);
  });
  const kf = path.map(([t, x, j = 0]) => `${t}%{transform:translate(${x.toFixed(1)}px,${foot(x) - CH - j}px)}`).join("");
  let fk = "";
  pts.forEach(([t, x], i) => { const n = pts[i + 1]; if (n && n[1] !== x) fk += `${t}%{transform:scaleX(${n[1] < x ? -1 : 1})}`; });
  css += `.w{animation:w ${T}s infinite}@keyframes w{${kf}}.flip{transform-box:fill-box;transform-origin:center;animation:wf ${T}s steps(1) infinite}@keyframes wf{${fk}}`;
  css += `.la{animation:la .3s steps(1) infinite}.lb{animation:lb .3s steps(1) infinite}@keyframes la{0%{opacity:1}50%{opacity:0}}@keyframes lb{0%{opacity:0}50%{opacity:1}}`;
  o += `<g class="w"><g class="vis">${hero}</g></g>`;

  const H = 130 + DOWN;
  // 글씨 가운데 정렬: THANKS FOR VISITING을 가운데, 범례는 그 바로 아래 가운데
  const txs = [...text.matchAll(/ x="([\d.]+)"/g)].map((m) => +m[1]);
  const tdx = 427 - (Math.min(...txs) + Math.max(...txs) + 2) / 2;
  // 배너처럼 내리는 눈: 흰 눈 블럭이 위에서 바닥까지 천천히 비스듬히
  let flakes = "";
  for (let i = 0; i < 12; i++) { // 위 배너(20개+잔디 22개)보다 적게, 가운데 카드(7~8개)보다는 많이
    const x = Math.round(rand() * 854), s = rand() < 0.5 ? 5 : 6, dur = (7 + rand() * 6).toFixed(1), del = (-rand() * 12).toFixed(1), drift = Math.round(-14 + rand() * 28);
    flakes += `<rect x="${x}" y="-8" width="${s}" height="${s}" rx="1.5" fill="${i % 2 ? "#dcecff" : "#f2f8ff"}" stroke="#a9cdf0" stroke-width=".9"><animateTransform attributeName="transform" type="translate" values="0 0;${drift} ${H + 12}" dur="${dur}s" begin="${del}s" repeatCount="indefinite"/></rect>`;
  }
  css += `.q{opacity:0;animation-duration:20s;animation-timing-function:linear;animation-iteration-count:infinite}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="854" height="${H}" viewBox="0 0 854 ${H}">${style}<style>.lt{font:12px ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',monospace;fill:#8b949e}.lp{fill:#30a14e;font-weight:600}${css}</style><g transform="translate(${(427 - (lx - 24) / 2 - 2).toFixed(1)} ${TXT + 36})">${leg}</g><g transform="translate(${tdx.toFixed(1)} ${TXT})">${text}</g><g transform="translate(0 ${DOWN})">${land}${caps}${o}</g>${flakes}</svg>`;
}

// 자체 확인
{
  const land = SPOT.concat(GX, 30, 700).map((x) => `<rect x="${Math.round(x / 10) * 10}" y="80" width="9" height="9" fill="#40c463"/>`).join("");
  const t = render(`<svg xmlns="http://www.w3.org/2000/svg" width="854" height="130"><style>.x{}</style>${land}<rect x="600" y="12" width="2.13" height="2.13" fill="#39d353"/></svg>`,
    [{ name: "SpecPilot", lang: "Python", kb: 5471 }, { name: "Dogether", lang: "JavaScript", kb: 534 }]);
  if (!t.includes("#3572A5") || !t.includes("5.3MB") || !t.includes("2 PROJECTS") || (t.match(/class="lt"/g) || []).length !== 2 || (t.match(/fill="#c8805a"/g) || []).length !== 6) throw new Error("footer self-check failed");
}

const all = JSON.parse(execSync(`gh api "users/${USER}/repos?per_page=100&type=owner"`, { encoding: "utf8" }));
const projects = PROJECTS.map((n) => all.find((r) => r.name === n)).filter(Boolean).map((r) => ({ name: r.name, lang: r.language || "Code", kb: r.size }));
fs.writeFileSync(OUT, render(fs.readFileSync(BASE, "utf8"), projects));
console.log(`${OUT}: ${projects.map((p) => `${p.name}(${p.lang}, ${sizeTxt(p.kb)})`).join(", ")}`);

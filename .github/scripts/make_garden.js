// 주간 잔디 기둥 정원(garden.svg): 이번 계절 13주, 주마다 7일 잔디 칸이 기둥으로 쌓이고 그 주 풀이 수만큼 위에 식물이 자람 (53+면 🍄)
// 매일 한국시간 자정에 워크플로가 다시 그림. 사용: node make_garden.js <codetree 폴더> <출력 svg>  (DEMO=2027-02-20 이면 예시 데이터)
// 한 주 풀이 수 → 흙 · 새싹(1–4) · 잎(5–12) · 꽃봉오리(13–20) · 꽃(21–36) · 세 송이(37–52) · 세 송이 + 🍄 버섯(53+)
const fs = require("fs");
const { execSync } = require("child_process");
const [repo, outFile] = process.argv.slice(2);
const git = (cmd) => execSync(`git -C "${repo}" -c core.quotePath=false ${cmd}`, { encoding: "utf8", maxBuffer: 64 << 20 });
function countAt(rev) {
  const seen = new Set(), code = {};
  for (const p of git(`ls-tree -r --name-only ${rev}`).split("\n")) {
    const parts = p.split("/");
    if (parts.length < 3 || parts[0] === ".github") continue;
    const dir = parts.slice(0, -1).join("/");
    seen.add(dir);
    if (parts.at(-1) !== "README.md") code[dir] = (code[dir] || 0) + 1;
  }
  let s = 0;
  for (const d of seen) s += code[d] > 0 ? code[d] : 1;
  return s;
}
const kst = (iso) => new Date(new Date(iso).getTime() + 9 * 3600e3).toISOString().slice(0, 10);
const endOfDay = {};
for (const line of git('log --reverse "--format=%H_%cI"').trim().split("\n")) {
  const [h, d] = line.split("_");
  endOfDay[kst(d)] = countAt(h);
}

const kstToday = kst(new Date().toISOString());
const addDays = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 86400e3).toISOString().slice(0, 10);

// 날짜별 풀이 수: 그날 마지막 커밋의 누적 - 전날 누적
function realData(today) {
  const solved = {};
  let prev = 0;
  const first = Object.keys(endOfDay).sort()[0] || today;
  for (let d = first; d <= today; d = addDays(d, 1)) {
    const v = endOfDay[d] ?? prev;
    solved[d] = Math.max(0, v - prev);
    prev = v;
  }
  return { solved, today };
}
function demoData(today) {
  const solved = {};
  let q = 5;
  for (let d = "2026-12-01"; d <= today; d = addDays(d, 1)) {
    q = (q * 9301 + 49297) % 233280;
    const r = q / 233280;
    solved[d] = r < 0.15 ? 0 : r < 0.35 ? 1 : r < 0.58 ? 2 + (q % 2) : r < 0.82 ? 4 + (q % 3) : r < 0.96 ? 7 + (q % 8) : 15;
  }
  return { solved, today };
}

const STAGES = {
  empty: [],
  sprout: ["...........", "...........", "...........", "...........", "...........", "...........", "...........", "...GG.GG...", "....GgG....", ".....g.....", ".....g.....", ".....g....."],
  leafy: ["...........", "...........", "...........", "...........", "....GG.....", "...GGGg.GG.", "..GG.gGGGG.", ".GGG.g..G..", "..G..g.....", "...GGg.....", "....Gg.....", ".....g....."],
  bud: ["...........", "...........", ".....P.....", "....PQP....", "....PPP....", ".....g.....", "..GG.g.....", ".GGGGg.GG..", "..G..gGGGG.", ".....g..G..", "....Gg.....", ".....g....."],
  bloom: ["....P.P....", "...PPQPP...", "..PQQYQQP..", "...PPQPP...", "....P.P....", ".....g.....", "..GG.g.....", ".GGGGg.GG..", "..G..gGGGG.", ".....g..G..", "....Gg.....", ".....g....."],
  full: [".PP.....KK.", "PQYP...KYQK", ".PP..M..KK.", "..g.MYM.g..", "..g..M..g..", "...g.g.g...", "GG.ggggg.GG", ".GGG.g.GGG.", "..G..g..G..", ".....g.....", "....Gg.....", ".....g....."],
};
const ORDER = ["empty", "sprout", "leafy", "bud", "bloom", "full", "full"]; // 마지막 단계 = 활짝 + 버섯 친구
const MUSH = [".RRR.", "RWRRR", "RRRWR", ".SSS.", ".SES.", ".SSS."];
const BASE = { G: "#5cc77a", g: "#2f8f46", Y: "#f6c945", R: "#e5534b", W: "#ffffff", S: "#f3e6c9", E: "#5b4636" };
const SEASON = (m) => (m === 12 || m <= 2 ? 0 : m <= 5 ? 1 : m <= 8 ? 2 : 3); // 겨울·봄·여름·가을
const PETALS = [
  [["#9ecbff", "#d6e9ff"], ["#c8a6ff", "#e6d9ff"], ["#f7a8c8", "#fcd9e6"], ["#dfe7f0", "#ffffff"]],
  [["#f7a8c8", "#fde0ec"], ["#ffc4d6", "#fff0f5"], ["#c8a6ff", "#efe6ff"], ["#ffffff", "#fff6d6"]],
  [["#f6c945", "#fff1b8"], ["#ff9f6b", "#ffd8c2"], ["#f7a8c8", "#fde0ec"], ["#7fd1ff", "#d4f0ff"]],
  [["#f0883e", "#ffd2a8"], ["#e5534b", "#ffc2bd"], ["#d4a017", "#f8e6a0"], ["#b86bd6", "#ecd2f7"]],
];
const GLAZE = [
  { body: "#8fb3d9", rim: "#759dc6", dark: "#6488b0" },
  { body: "#f2a9be", rim: "#e391a9", dark: "#cf7a93" },
  { body: "#f3cf5c", rim: "#e0b843", dark: "#c9a032" },
  { body: "#cf875d", rim: "#b8714a", dark: "#9d5d3b" },
];
const TERRA = { body: "#cf875d", rim: "#b8714a", dark: "#9d5d3b" };
function colorsFor(season, i) {
  const p = PETALS[season];
  return { ...BASE, P: p[i % 4][0], Q: p[i % 4][1], K: p[(i + 1) % 4][0], M: p[(i + 2) % 4][0] };
}
const px = (rows, col, x, y, s) =>
  rows.map((row, r) => [...row].map((c, k) => (c === "." ? "" : `<rect x="${x + k * s}" y="${y + r * s}" width="${s}" height="${s}" fill="${col[c]}"/>`)).join("")).join("");

const FONT = `-apple-system,'Segoe UI',sans-serif`;
const W = 854, SHELF = 156, H = 200;
const CSS = `.sw{animation:sw 3.2s ease-in-out infinite}@keyframes sw{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
.tw{animation:tw 1.4s ease-in-out infinite}@keyframes tw{0%,100%{opacity:.2}50%{opacity:1}}
.h{font:700 16px ${FONT};fill:#3b7a4a}.s{font:11px ${FONT};fill:#8b949e}.lab{font:600 11px ${FONT};fill:#8a7560}
.n{font:800 12px ${FONT};fill:#fff}.st{font:600 12px ${FONT};fill:#6e7781}`;

function pot(cx, n, stage, season, i, state) {
  const top = SHELF - 36;
  if (state === "future")
    return `<path d="M${cx - 22} ${top + 6}h44l-5 30h-34z" fill="none" stroke="#d8cfc4" stroke-dasharray="3 3"/><rect x="${cx - 25}" y="${top}" width="50" height="7" rx="2" fill="none" stroke="#d8cfc4" stroke-dasharray="3 3"/>`;
  const S = 4, pw = 11 * S, g = TERRA;
  const col = colorsFor(season, i);
  const plant = stage === "empty" ? "" : `<g ${stage === "bloom" || stage === "full" ? `class="sw" style="animation-delay:-${(i % 5) * 0.6}s;transform-origin:${cx}px ${top}px"` : ""}>${px(STAGES[stage], col, cx - pw / 2, top - 12 * S + 2, S)}</g>`;
  const mush = state.buddy ? px(MUSH, BASE, cx + 20, SHELF - 6 * 3, 3) : "";
  const star = (x, y) => px(["..W..", ".WYW.", "..W.."], { W: "#fff4b0", Y: "#f6c945" }, x, y, 3);
  const glow = state.now ? `<ellipse cx="${cx}" cy="${top - 10}" rx="34" ry="44" fill="#eafbe9"/><g class="tw">${star(cx - 30, top - 52)}</g><g class="tw" style="animation-delay:-.7s">${star(cx + 18, top - 38)}</g>` : "";
  return `${glow}${plant}
  <ellipse cx="${cx}" cy="${SHELF + 1}" rx="22" ry="3" fill="#000" opacity=".08"/>
  <path d="M${cx - 22} ${top + 6}h44l-5 30h-34z" fill="${g.body}"/>
  <path d="M${cx + 12} ${top + 6}h10l-5 30h-8z" fill="${g.dark}" opacity=".45"/>
  <rect x="${cx - 16}" y="${top + 11}" width="4" height="17" rx="2" fill="#fff" opacity=".28"/>
  <rect x="${cx - 25}" y="${top}" width="50" height="8" rx="2" fill="${g.rim}"/>
  <rect x="${cx - 21}" y="${top + 1}" width="42" height="3" rx="1.5" fill="#6b4a32"/>
  <text x="${cx}" y="${top + 26}" text-anchor="middle" class="n">${n}</text>${mush}`;
}
const butterfly = `<g><g>${px(["P.P", ".B.", "P.P"], { P: "#f7a8c8", B: "#5b4636" }, 0, 0, 3)}<animateTransform attributeName="transform" type="scale" values="1 1;0.4 1;1 1" dur="0.3s" repeatCount="indefinite" additive="sum"/></g>
<animateMotion dur="22s" repeatCount="indefinite" path="M-20 70 C 150 30, 260 100, 420 60 S 700 40, 880 80"/></g>`;
const shelf = `<rect x="14" y="${SHELF}" width="${W - 28}" height="9" rx="2" fill="#d6ab7e"/><rect x="14" y="${SHELF}" width="${W - 28}" height="2" fill="#e8c49c"/>
<rect x="14" y="${SHELF + 9}" width="${W - 28}" height="3" fill="#b58658"/>
<path d="M60 ${SHELF + 12}h10v8l-10 0z" fill="#b58658"/><path d="M${W - 70} ${SHELF + 12}h10v8l-10 0z" fill="#b58658"/>`;
const stageOf = (n) => ORDER[n === 0 ? 0 : n <= 4 ? 1 : n <= 12 ? 2 : n <= 20 ? 3 : n <= 36 ? 4 : n <= 52 ? 5 : 6];
function streakOf({ solved, today }) {
  let s = 0, d = today;
  if (!solved[d]) d = addDays(d, -1); // 오늘 아직 안 풀었으면 어제까지
  while (solved[d] > 0) { s++; d = addDays(d, -1); }
  return s;
}
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SEASON_NAME = ["Winter", "Spring", "Summer", "Autumn"];

// 이번 계절(12·3·6·9월 1일 시작)을 7일씩 13주로. 계절이 7의 배수가 아니면 남는 1~2일은 마지막 주에 붙임
function seasonWeeks(today) {
  const y = +today.slice(0, 4), m = +today.slice(5, 7);
  const sm = [12, 3, 6, 9].find((s) => (s === 12 ? m === 12 || m <= 2 : m >= s && m < s + 3));
  const sy = sm === 12 && m <= 2 ? y - 1 : y;
  const start = `${sy}-${String(sm).padStart(2, "0")}-01`;
  const end = new Date(Date.UTC(sy, sm - 1 + 3, 1)).toISOString().slice(0, 10);
  const weeks = Array.from({ length: 13 }, () => []);
  for (let d = start, i = 0; d < end; d = addDays(d, 1), i++) weeks[Math.min(12, Math.floor(i / 7))].push(d);
  return { weeks, season: SEASON(sm) };
}


// ───── 잔디 블럭 컨셉 시안 (make_garden.js 앞부분의 데이터·도트 그림을 그대로 씀) ─────
const GR = ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"]; // 깃허브 잔디 5단계
const VW = 854;
const dayLevel = (n) => (n === 0 ? 0 : n <= 1 ? 1 : n <= 3 ? 2 : n <= 6 ? 3 : 4);
// 둥근 네모 블럭으로 도트 그림 찍기 (배너 글자와 같은 느낌)
const blocks = (rows, col, x, y, p, r = 1) =>
  rows.map((row, ri) => [...row].map((c, k) => (c === "." || !col[c] ? "" : `<rect x="${x + k * p}" y="${y + ri * p}" width="${p - 1}" height="${p - 1}" rx="${r}" fill="${col[c]}"/>`)).join("")).join("");

// 5x7 점 글꼴 (타이핑 배너와 같은 글씨)
const DF = {
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"], E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"], L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"], P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"], T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"], " ": ["000", "000", "000", "000", "000", "000", "000"],
};
function dotText(str, x, y, p, colors) {
  let s = "", cx = x;
  for (const ch of str) {
    const g = DF[ch];
    g.forEach((row, r) => [...row].forEach((b, k) => { if (b === "1") s += `<rect x="${cx + k * p}" y="${y + r * p}" width="${p - 0.6}" height="${p - 0.6}" rx="${p / 5}" fill="${colors[(r + k) % colors.length]}"/>`; }));
    cx += (g[0].length + 1) * p;
  }
  return s;
}
const CSS2 = `.sw{animation:sw 3.2s ease-in-out infinite}@keyframes sw{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
.tw{animation:tw 1.4s ease-in-out infinite}@keyframes tw{0%,100%{opacity:.25}50%{opacity:1}}
.s{font:11px ${FONT};fill:#8b949e}.lab{font:600 10px ui-monospace,Consolas,monospace;fill:#8b949e}.st{font:600 11px ui-monospace,Consolas,monospace;fill:#30a14e}
.n{font:700 10px ui-monospace,Consolas,monospace;fill:#57606a}`;
function header(sub, right) {
  return `${dotText("WEEKLY POTS", 22, 14, 3, ["#39d353", "#26a641"])}<text x="22" y="52" class="s">${sub}</text><text x="${VW - 22}" y="30" text-anchor="end" class="st">${right}</text>`;
}
function weeksOf(data) {
  const { weeks, season } = seasonWeeks(data.today);
  return {
    season,
    list: weeks.map((wk, w) => {
      const past = wk.filter((d) => d <= data.today);
      return { w, wk, past, n: past.reduce((a, d) => a + (data.solved[d] || 0), 0), now: wk.includes(data.today), future: past.length === 0 };
    }),
  };
}
const sparkles = (cx, top) =>
  `<g class="tw">${blocks(["..W..", ".WYW.", "..W.."], { W: "#9be9a8", Y: "#39d353" }, cx - 32, top - 50, 3, 0.6)}</g><g class="tw" style="animation-delay:-.7s">${blocks(["..W..", ".WYW.", "..W.."], { W: "#9be9a8", Y: "#39d353" }, cx + 18, top - 34, 3, 0.6)}</g>`;
const swayG = (inner, i, cx, oy) => `<g class="sw" style="animation-delay:-${(i % 5) * 0.6}s;transform-origin:${cx}px ${oy}px">${inner}</g>`;
const label = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" class="lab">${t}</text>`;
const right = (data, total) => `${total} solved · ${streakOf(data)}d streak`;
const svgWrap = (h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${VW}" height="${h}" viewBox="0 0 ${VW} ${h}"><style>${CSS2}</style>${body}</svg>`;
const slotX = (w) => 20 + ((VW - 40) / 13) * w + (VW - 40) / 26;

// B. 주간 잔디 기둥: 화분 대신 그 주 7일 잔디 칸이 쌓인 기둥, 위에 식물
function vB(data) {
  const { season, list } = weeksOf(data), BASEY = 212, P = 5;
  let body = "", total = 0;
  for (const k of list) {
    total += k.n;
    const cx = slotX(k.w);
    const col7 = k.wk.slice(0, 7).map((d, j) => {
      const fut = d > data.today, lv = fut ? 0 : dayLevel(data.solved[d] || 0);
      return `<rect x="${cx - 6}" y="${BASEY - (j + 1) * 12}" width="11" height="11" rx="2.5" fill="${fut ? "none" : GR[lv]}"${fut ? ' stroke="#d0d7de" stroke-dasharray="2 2"' : ""}><title>${d} · ${data.solved[d] ?? "-"} solved</title></rect>`;
    }).join("");
    const top = BASEY - 7 * 12 - 2;
    body += col7;
    if (!k.future) {
      const st = stageOf(k.n);
      if (k.now) body += sparkles(cx, top + 6);
      if (st !== "empty") body += swayG(blocks(STAGES[st], colorsFor(season, k.w), cx - 27.5, top - 60, P), k.w, cx, top);
      if (k.n > 52) body += blocks(MUSH, BASE, cx + 10, top - 22, 4);
      body += label(cx, BASEY + 14, `W${k.w + 1}`);
    } else body += label(cx, BASEY + 14, `W${k.w + 1}`);
  }
  return svgWrap(232, header(`${SEASON_NAME[season]} season · each pillar = one week of grass`, right(data, total)) + body);
}


const data = process.env.DEMO ? demoData(process.env.DEMO) : realData(kstToday);
fs.writeFileSync(outFile, vB(data));
console.log("garden", data.today, "->", outFile);

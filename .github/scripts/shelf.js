// 내 공개 저장소(포크 제외)를 블럭 책장으로 그린다 → shelf.svg (프로필 README의 Top Languages 아래)
// 책 1권 = 저장소 1개 · 키 = 코드 양(log) · 색 = 주 언어 · 아래 색 네모 = 어떤 저장소인지(Top Languages처럼) · 전부 오른쪽 정렬 · 왼쪽에 작은 버섯, 끝에 북엔드
// 책장 바닥(base)은 README에서 옆 SpecPilot 설명 마지막 줄과 높이를 맞춘 값
// 사용: node shelf.js <user> [출력=shelf.svg]   (GH_TOKEN 필요, gh CLI 사용)
const { execSync } = require("child_process");
const fs = require("fs");
const [USER = "asd031103-gif", OUT = "shelf.svg"] = process.argv.slice(2);

// ── 5x7 점 글꼴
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
  0: "01110 10011 10101 10101 11001 10001 01110", 1: "010 110 010 010 010 010 111", 2: "01110 10001 00001 00110 01000 10000 11111",
  3: "11110 00001 00001 01110 00001 00001 11110", 4: "00010 00110 01010 10010 11111 00010 00010", 5: "11111 10000 11110 00001 00001 10001 01110",
  6: "00110 01000 10000 11110 10001 10001 01110", 7: "11111 00001 00010 00100 01000 01000 01000", 8: "01110 10001 10001 01110 10001 10001 01110",
  9: "01110 10001 10001 01111 00001 00010 01100", ":": "0 1 1 0 1 1 0", ".": "0 0 0 0 0 1 1", "+": "000 000 010 111 010 000 000",
  "-": "000 000 000 111 000 000 000", "/": "00001 00010 00010 00100 01000 01000 10000", " ": "00 00 00 00 00 00 00",
};
const glyph = (c) => (F[c] || F[" "]).split(" ");
const LANG = { Python: "#3572A5", JavaScript: "#e8cf3a", TypeScript: "#3178c6", HTML: "#e34c26", CSS: "#663399", Java: "#b07219", C: "#555555", "C++": "#f34b7d", Shell: "#89e051" };
const LIGHT = { Python: "#9cc3e6", JavaScript: "#fff3a3", TypeScript: "#a9c8ee", HTML: "#f4ab97", CSS: "#c2a8e0", Java: "#e0b07a", C: "#b0b0b0", "C++": "#f9b3c8", Shell: "#c9efa6" };
const DARK = { Python: "#24527a", JavaScript: "#b89f1c", TypeScript: "#1f5592", HTML: "#a8331a", CSS: "#43216b", Java: "#7a4e12", C: "#333333", "C++": "#b8325a", Shell: "#5ea431" };
const GRAY = ["#8b949e", "#d0d7de", "#57606a"];
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const C = 8; // 블럭 한 칸
const blk = (x, y, c, s = C) => `<rect x="${x}" y="${y}" width="${s - 0.8}" height="${s - 0.8}" rx="${s / 4}" fill="${c}"/>`;
const dot = (t, x, y, p, col) => {
  let o = "", cx = x;
  for (const ch of t) { const g = glyph(ch); g.forEach((row, r) => [...row].forEach((b, k) => { if (b === "1") o += `<rect x="${(cx + k * p).toFixed(1)}" y="${(y + r * p).toFixed(1)}" width="${(p * .82).toFixed(2)}" height="${(p * .82).toFixed(2)}" rx="${(p * .25).toFixed(2)}" fill="${col}"/>`; })); cx += (g[0].length + 1) * p; }
  return o;
};

function shelf(repos) {
  const base = 170;
  let b = "", x = 0; // 책장 내용은 0부터 그리고 마지막에 오른쪽 끝으로 밀어 붙임
  // 작은 버섯 (맨 왼쪽)
  const MU = [".RRR.", "RWRWR", "RRRRR", ".SSS.", ".SSS."], MC = { R: "#e5534b", W: "#ffffff", S: "#f3e6c9" };
  MU.forEach((row, r) => [...row].forEach((ch, k) => { if (ch !== ".") b += blk(x + k * 5, base - (MU.length - r) * 5, MC[ch], 5); }));
  x += 34;
  const marked = repos.reduce((m, r, i) => (r.size > repos[m].size ? i : m), 0); // 책갈피는 제일 큰 책 한 권만
  repos.forEach((r, i) => {
    const l = LANG[r.language] ? r.language : null, lv = Math.log2(Math.max(r.size, 2));
    const h = Math.min(14, Math.round(lv) + 2), w = lv > 10 ? 3 : 2; // 너무 크지 않게: 최대 14칸(112px)
    const [main, light, dark] = l ? [LANG[l], LIGHT[l], DARK[l]] : GRAY;
    let o = `<title>${esc(r.name)} · ${r.language || "-"} · ${r.size}KB</title>`;
    for (let rr = 0; rr < h; rr++) for (let c = 0; c < w; c++) o += blk(x + c * C, base - (rr + 1) * C, rr === 1 || rr === h - 2 ? light : c === 0 ? dark : main);
    if (i === marked) { const bx = x + w * C - 7, by = base - h * C; o += `<path d="M${bx} ${by + 3}V${by - 10}l2.5 3l2.5 -3V${by + 3}z" fill="#e5534b"/>`; }
    const lean = i === 1 && repos.length > 2;
    b += lean ? `<g transform="rotate(12 ${x} ${base})">${o}</g>` : `<g class="pull" style="animation-delay:${(i * .15).toFixed(2)}s">${o}</g>`;
    x += w * C + (lean ? 20 : 5);
  });
  // 북엔드
  for (let r = 0; r < 4; r++) b += blk(x + 4, base - (r + 1) * C, "#57606a");
  b += blk(x + 4 + C, base - C, "#57606a");
  const CW = x + 4 + 2 * C, W = 220, off = W - CW;
  let shelfRow = "";
  for (let c = 0; c * C < CW + 8; c++) shelfRow += blk(CW + 8 - (c + 1) * C, base, c % 3 ? "#c89b6d" : "#b5885b");
  const title = "REPO SHELF", tw = [...title].reduce((a, ch) => a + (glyph(ch)[0].length + 1) * 3, -3);
  // 설명: 이름 + 색 네모(오른쪽), 2칸씩 오른쪽 끝에 맞춤
  let leg = "";
  const nm = (r) => (r.name === USER ? "profile" : r.name), cw = (r) => 17 + nm(r).length * 7.2; // 12px 고정폭 글자 ≈ 7.2px
  const col2 = Math.max(0, ...repos.filter((_, i) => i % 2).map(cw)); // 오른쪽 칸 폭 → 왼쪽 칸 오른쪽 끝 위치
  repos.forEach((r, i) => {
    const l = LANG[r.language] ? r.language : null, right = i % 2 ? W - 2 : W - 2 - col2 - 14, ny = base + 20 + Math.floor(i / 2) * 20;
    leg += blk(right - 11, ny, l ? LANG[l] : GRAY[0], 11) + `<text x="${right - 17}" y="${ny + 9.5}" text-anchor="end" class="t">${esc(nm(r))}</text>`;
  });
  const H = base + 20 + 20 * Math.ceil(repos.length / 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style>.t{font:12px ui-monospace,Consolas,monospace;fill:#8b949e}.pull{animation:pull .6s ease-out both}@keyframes pull{from{transform:translateY(-20px);opacity:0}}</style>${dot(title, W - tw - 2, 2, 3, "#39d353")}<g transform="translate(${off - 8} 0)">${b}${shelfRow}</g>${leg}</svg>`;
}

// 자기 점검: 가짜 저장소로 그려서 책 수·버섯이 들어갔는지
{
  const t = shelf([{ name: "a", language: "Python", size: 5000 }, { name: "b", language: null, size: 10 }]);
  if ((t.match(/<title>/g) || []).length !== 2 || !t.includes("#e5534b")) throw new Error("shelf self-check failed");
}

const gh = (p) => JSON.parse(execSync(`gh api --paginate "${p}"`, { encoding: "utf8" }));
const repos = gh(`users/${USER}/repos?type=owner&per_page=100`).filter((r) => !r.fork && !r.private).sort((a, b) => a.created_at.localeCompare(b.created_at));
fs.writeFileSync(OUT, shelf(repos));
console.log(`${OUT}: ${repos.length} books`);

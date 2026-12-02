// Dogether 저장소의 내 커밋을 블럭 달력으로 그린다 → dogether_cal.svg (README에서 Dogether 설명 오른쪽, 제목·글씨 오른쪽 정렬)
// 제일 많이 커밋한 달을 보여줌 · 칸 안 블럭 수 = 그날 커밋 수(최대 6개), 색 = 많을수록 진한 잔디
// 사용: node dogether_cal.js <user> [repo=Dogether] [출력=dogether_cal.svg]   (GH_TOKEN 필요, gh CLI 사용)
const { execSync } = require("child_process");
const fs = require("fs");
const [USER = "asd031103-gif", REPO = "Dogether", OUT = "dogether_cal.svg"] = process.argv.slice(2);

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
const GR = ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"];
const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const dot = (t, x, y, p, col) => {
  let o = "", cx = x;
  for (const ch of t) { const g = glyph(ch); g.forEach((row, r) => [...row].forEach((b, k) => { if (b === "1") o += `<rect x="${(cx + k * p).toFixed(1)}" y="${(y + r * p).toFixed(1)}" width="${(p * .82).toFixed(2)}" height="${(p * .82).toFixed(2)}" rx="${(p * .25).toFixed(2)}" fill="${col}"/>`; })); cx += (g[0].length + 1) * p; }
  return o;
};
const lvl = (n) => (n >= 10 ? 4 : n >= 6 ? 3 : n >= 3 ? 2 : n ? 1 : 0);

// days: { "YYYY-MM-DD": 커밋 수 } (KST)
function calendar(days) {
  const months = {};
  for (const [d, n] of Object.entries(days)) months[d.slice(0, 7)] = (months[d.slice(0, 7)] || 0) + n;
  const ym = Object.entries(months).sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0]?.[0] || new Date().toISOString().slice(0, 7);
  const [Y, M] = ym.split("-").map(Number), first = new Date(Date.UTC(Y, M - 1, 1)).getUTCDay(), last = new Date(Date.UTC(Y, M, 0)).getUTCDate();
  const P = 26, y0 = 50, rows = Math.ceil((first + last) / 7);
  const W = 7 * P - 3, tw = [..."DOGETHER"].reduce((a, ch) => a + (glyph(ch)[0].length + 1) * 3, -3);
  let b = dot("DOGETHER", W - tw, 0, 3, "#39d353") + `<text x="${W}" y="40" text-anchor="end" class="g">${MON[M - 1]} ${Y} · my commits ${months[ym] || 0}</text>`;
  ["S", "M", "T", "W", "T", "F", "S"].forEach((d, i) => (b += `<text x="${i * P + 11.5}" y="${y0 + 8}" text-anchor="middle" class="t">${d}</text>`));
  for (let d = 1; d <= last; d++) {
    const k = first + d - 1, x = (k % 7) * P, y = y0 + 14 + Math.floor(k / 7) * P, key = `${ym}-${String(d).padStart(2, "0")}`, n = days[key] || 0;
    b += `<g><title>${key} · ${n} commits</title><rect x="${x}" y="${y}" width="${P - 3}" height="${P - 3}" rx="5" fill="${n ? "#fff" : "#f6f8fa"}" stroke="${n ? GR[2] : "#d8dee4"}"/>`;
    b += `<text x="${x + 11.5}" y="${y + 9}" text-anchor="middle" class="n">${d}</text>`; // 요일 글자와 같은 가운데 줄
    for (let t = 0; t < Math.min(6, n); t++) b += `<rect x="${x + 3 + (t % 3) * 6.5}" y="${y + 11 + Math.floor(t / 3) * 5.5}" width="5.5" height="4.6" rx="1.3" fill="${GR[lvl(n)]}"/>`;
    b += `</g>`;
  }
  const H = y0 + 14 + rows * P;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W + 1}" height="${H}" viewBox="0 0 ${W + 1} ${H}"><style>.t{font:600 10px ui-monospace,Consolas,monospace;fill:#8b949e}.g{font:600 11px ui-monospace,Consolas,monospace;fill:#30a14e}.n{font:8px ui-monospace,Consolas,monospace;fill:#8b949e}</style>${b}</svg>`;
}

// 자기 점검: 2026-11 커밋 20개 날은 블럭 6개, 달 이름은 NOV
{
  const t = calendar({ "2026-11-25": 20, "2026-12-01": 1 });
  if (!t.includes("NOV 2026") || (t.match(/height="4.6"/g) || []).length !== 6) throw new Error("calendar self-check failed");
}

const dates = execSync(`gh api --paginate "repos/${USER}/${REPO}/commits?author=${USER}&per_page=100" --jq ".[].commit.author.date"`, { encoding: "utf8" }).trim().split("\n").filter(Boolean);
const days = {};
for (const s of dates) { const d = new Date(new Date(s).getTime() + 9 * 3600e3).toISOString().slice(0, 10); days[d] = (days[d] || 0) + 1; }
fs.writeFileSync(OUT, calendar(days));
console.log(`${OUT}: ${dates.length} commits`);

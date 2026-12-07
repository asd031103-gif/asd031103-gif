// Top Languages 카드(langs.svg)를 배너·잔디와 같은 둥근 네모 블럭으로 그린다.
// 내 공개 레포(포크 제외)의 언어별 코드 양을 합산. 사용: node langs.js <user> [출력=langs.svg] [style=bar|waffle|green]
const { execSync } = require("child_process");
const fs = require("fs");
const [USER = "asd031103-gif", OUT = "langs.svg", STYLE = "bar"] = process.argv.slice(2);

const COLORS = { Python: "#3572A5", JavaScript: "#f1e05a", TypeScript: "#3178c6", HTML: "#e34c26", CSS: "#663399", Java: "#b07219", C: "#555555", "C++": "#f34b7d", Shell: "#89e051", Dockerfile: "#384d54" };
const GREENS = ["#216e39", "#30a14e", "#40c463", "#9be9a8", "#c6f0cf", "#e1f7e5"];
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

// 칸 수를 비율대로 나누되 합이 정확히 n (최대 나머지 방식), 0.5% 미만 언어도 최소 0칸
function split(top, n) {
  const s = top.reduce((a, [, v]) => a + v, 0) || 1;
  const raw = top.map(([, v]) => (v / s) * n);
  const cnt = raw.map(Math.floor);
  const order = raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; cnt.reduce((a, b) => a + b, 0) < n; k++) cnt[order[k][1]]++;
  return { cnt, pct: top.map(([, v]) => (100 * v) / s) };
}
const block = (x, y, c, t = "") => `<rect x="${x}" y="${y}" width="10" height="10" rx="2.5" fill="${c}">${t}</rect>`;

function card(totals, style) {
  const top = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (!top.length) return `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="30"><text x="0" y="20" font-size="12" fill="#8b949e">No code yet</text></svg>`;
  const color = (i, name) => (style === "green" ? GREENS[i] : COLORS[name] || "#8b949e");
  const legend = (x0, y0, cols, colW) =>
    top.map(([name], i) => {
      const x = x0 + (i % cols) * colW, y = y0 + Math.floor(i / cols) * 22;
      return block(x, y, color(i, name)) + `<text x="${x + 17}" y="${y + 9.5}" class="t">${esc(name)} <tspan class="p">${pct[i].toFixed(1)}%</tspan></text>`;
    }).join("");
  let body, W, H, pct;
  if (style === "bar") {
    const N = 40;
    ({ cnt: body, pct } = split(top, N));
    const cells = [];
    body.forEach((c, i) => { for (let k = 0; k < c; k++) cells.push(color(i, top[i][0])); });
    W = 12 * N + 4; H = 22 + 22 * Math.ceil(top.length / 3) + 4;
    body = cells.map((c, k) => block(2 + k * 12, 2, c)).join("") + legend(2, 26, 3, 160);
  } else {
    // 와플: 25열 x 4줄 = 100칸(1칸 = 1%), 잔디처럼 위→아래, 왼→오른 순서로 채움
    const COLS = 25, ROWS = 4;
    let cnt;
    ({ cnt, pct } = split(top, COLS * ROWS));
    const cells = [];
    cnt.forEach((c, i) => { for (let k = 0; k < c; k++) cells.push(i); });
    body = cells.map((li, k) => block(2 + Math.floor(k / ROWS) * 12, 2 + (k % ROWS) * 12, color(li, top[li][0]), `<title>${esc(top[li][0])}</title>`)).join("");
    body += legend(2 + COLS * 12 + 18, 2, 2, 150);
    W = 2 + COLS * 12 + 18 + 300; H = Math.max(ROWS * 12 + 4, 22 * Math.ceil(top.length / 2));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style>.t{font:12px ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',monospace;fill:#8b949e}.p{fill:#30a14e;font-weight:600}</style>${body}</svg>`;
}

if (require.main === module) {
  const gh = (p) => JSON.parse(execSync(`gh api --paginate "${p}"`, { encoding: "utf8" }));
  const totals = {};
  for (const r of gh(`users/${USER}/repos?type=owner&per_page=100`)) {
    if (r.fork || r.private) continue;
    for (const [k, v] of Object.entries(gh(`repos/${USER}/${r.name}/languages`))) totals[k] = (totals[k] || 0) + v;
  }
  // 자체 점검: 칸 수 합이 정확히 맞는지
  if (split([["A", 1], ["B", 1], ["C", 1]], 100).cnt.reduce((a, b) => a + b) !== 100) throw new Error("split 오류");
  fs.writeFileSync(OUT, card(totals, STYLE));
  console.log(totals);
}
module.exports = { card };

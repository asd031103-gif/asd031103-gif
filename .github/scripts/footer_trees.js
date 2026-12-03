// footer_base.svg(블럭 언덕 + THANKS FOR VISITING) 위에 프로젝트 전나무를 심는다 → footer.svg (README 맨 아래)
// 나무 1그루 = 공개 저장소 1개(포크·프로필 저장소·언어 없음 제외, 코드 양 큰 순 3개) · 클수록 층이 많음
// 꼭대기 별 + 장식 = 주 언어 색 · 맨 위에 Top Languages처럼 색 = 어떤 프로젝트인지 범례
// 사용: node footer_trees.js <user> [바탕=footer_base.svg] [출력=footer.svg]   (GH_TOKEN 필요, gh CLI 사용)
const { execSync } = require("child_process");
const fs = require("fs");
const [USER = "asd031103-gif", BASE = "footer_base.svg", OUT = "footer.svg"] = process.argv.slice(2);

const COLORS = { Python: "#3572A5", JavaScript: "#f1e05a", TypeScript: "#3178c6", HTML: "#e34c26", CSS: "#663399", Java: "#b07219", C: "#555555", "C++": "#f34b7d", Shell: "#89e051", Dockerfile: "#384d54", Kotlin: "#A97BFF", Go: "#00ADD8", Rust: "#dea584" };
const LEAF = ["#2da44e", "#1a7f37", "#238636", "#116329"];
const TRUNK = "#7a5c48", SNOW = "#e3efff";
const SPOTS = [140, 250, 510]; // 언덕 위 심을 자리 (10px 칸 x)
const LAYERS = [4, 3, 2];      // 큰 순서대로 전나무 층 수
const DOWN = 72, TXT = 40;     // 범례와 나무 사이를 넉넉히 띄우려고 풍경은 72 아래로, 글씨는 40만 → 글씨가 잔디에서 32px 더 떨어짐
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const hash = (a, b, s = 1) => ((a * 73856093) ^ (b * 19349663) ^ (s * 83492791)) >>> 0;
const blk = (x, y, c, p, extra = "") => `<rect x="${+x.toFixed(2)}" y="${+y.toFixed(2)}" width="${+(p * 0.9).toFixed(2)}" height="${+(p * 0.9).toFixed(2)}" rx="${+(p / 4).toFixed(2)}" fill="${c}"${extra}/>`;

// 전나무 격자: * 별, s 눈, o 장식, # 잎, T 줄기 (맨 아래 줄이 땅)
function fir(layers, seed) {
  const widths = [];
  for (let L = 0; L < layers; L++) for (let r = 0; r < 3; r++) widths.push([1 + L * 2 + r * 2, r === 0 && L > 0]);
  const W = widths[widths.length - 1][0], half = (W - 1) / 2, pad = (n) => " ".repeat(n);
  const rows = [pad(half) + "*" + pad(half), pad(half - 1) + "***" + pad(half - 1), pad(half) + "*" + pad(half)];
  widths.forEach(([w, cap], i) => {
    let s = "";
    for (let k = 0; k < W; k++) {
      const d = Math.abs(k - half), edge = d === (w - 1) / 2;
      if (d > (w - 1) / 2) s += " ";
      else if (i === 0 || (cap && !edge && hash(k, i, seed) % 3)) s += "s";
      else if (edge && i % 3 === 2 && hash(k, i, seed) % 2) s += "o";
      else if (!edge && hash(k, i, seed) % 5 === 0) s += "o";
      else s += "#";
    }
    rows.push(s);
  });
  rows.push(pad(half) + "T" + pad(half), pad(half) + "T" + pad(half));
  return rows;
}

function tree(rows, col, groundY, color, seed, p = 5) {
  const mid = rows[rows.length - 1].indexOf("T");
  const ox = col + 5 - (mid + 0.5) * p + p * 0.05, oy = groundY - rows.length * p;
  let o = "", deco = "";
  rows.forEach((row, r) => [...row].forEach((c, k) => {
    const x = ox + k * p, y = oy + r * p;
    if (c === "#") o += blk(x, y, LEAF[hash(k, r, seed) % LEAF.length], p);
    else if (c === "T") o += blk(x, y, TRUNK, p);
    else if (c === "s") o += blk(x, y, SNOW, p, ` stroke="#a9cdf0" stroke-width=".6"`);
    else if (c === "*" || c === "o") deco += blk(x, y, color, p, c === "o" ? ` stroke="#fff" stroke-opacity=".5" stroke-width=".5"` : "");
  }));
  return o + `<g class="fr">${deco}</g>`;
}

function render(base, projects) {
  const head = base.match(/^<svg[^>]*>/)[0];
  const style = (base.match(/<style>[\s\S]*?<\/style>/) || [""])[0];
  const parts = base.slice(head.length).replace(style, "").replace(/<\/svg>\s*$/, "").match(/<rect[^>]*\/>|<[^>]+>[^<]*<\/[^>]+>|<[^>]+\/>/g) || [];
  const isText = (e) => /width="2\.13"/.test(e); // THANKS FOR VISITING 점 글씨
  const land = parts.filter((e) => !isText(e)).join(""), text = parts.filter(isText).join("");
  const top = {};
  for (const m of land.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="9"/g)) if (top[+m[1]] === undefined || +m[2] < top[+m[1]]) top[+m[1]] = +m[2];
  let trees = "", leg = "", lx = 2;
  projects.forEach((p, i) => {
    const color = COLORS[p.lang] || "#8b949e";
    trees += tree(fir(LAYERS[i], 21 + i), SPOTS[i], top[SPOTS[i]], color, 21 + i);
    leg += `<rect x="${lx}" y="4" width="10" height="10" rx="2.5" fill="${color}"/><text x="${lx + 17}" y="13.5" class="lt">${esc(p.name)} <tspan class="lp">${esc(p.lang)}</tspan></text>`;
    lx += 17 + (p.name.length + 1 + p.lang.length) * 7.2 + 22;
  });
  const H = 130 + DOWN;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="854" height="${H}" viewBox="0 0 854 ${H}">${style}<style>.lt{font:12px ui-monospace,Consolas,monospace;fill:#8b949e}.lp{fill:#30a14e;font-weight:600}.fr{animation:tw 2.4s ease-in-out infinite alternate}@keyframes tw{from{opacity:.75}}</style>${leg}<g transform="translate(0 ${TXT})">${text}</g><g transform="translate(0 ${DOWN})">${land}${trees}</g></svg>`;
}

// 자체 확인
{
  const t = render(`<svg xmlns="http://www.w3.org/2000/svg" width="854" height="130"><style>.x{}</style><rect x="140" y="70" width="9" height="9" fill="#40c463"/><rect x="250" y="80" width="9" height="9" fill="#40c463"/><rect x="510" y="90" width="9" height="9" fill="#40c463"/><rect x="600" y="12" width="2.13" height="2.13" fill="#39d353"/></svg>`,
    [{ name: "a", lang: "Python" }, { name: "b", lang: "Java" }]);
  if (!t.includes("#3572A5") || !t.includes(`translate(0 ${TXT})"><rect x="600"`) || (t.match(/class="lt"/g) || []).length !== 2) throw new Error("footer self-check failed");
}

const repos = JSON.parse(execSync(`gh api "users/${USER}/repos?per_page=100&type=owner"`, { encoding: "utf8" }))
  .filter((r) => !r.fork && r.language && r.name.toLowerCase() !== USER.toLowerCase())
  .sort((a, b) => b.size - a.size).slice(0, SPOTS.length)
  .map((r) => ({ name: r.name, lang: r.language }));
fs.writeFileSync(OUT, render(fs.readFileSync(BASE, "utf8"), repos));
console.log(`${OUT}: ${repos.map((r) => `${r.name}(${r.lang})`).join(", ")}`);

// 배너(banner.svg)에 세 가지를 더한다: ① 픽셀 버섯이 통통 튐 ② YUBIN 글자 점이 물결처럼 반짝임 ③ 바닥에 잔디가 쌓였다 사라짐
// 사용: node decorate_banner.js banner.svg out.svg
const fs = require("fs");
const [src, out] = process.argv.slice(2);
let svg = fs.readFileSync(src, "utf8");
if (svg.includes('class="deco"')) throw new Error("이미 꾸민 배너");

const W = 854;
const H = 150;
const SHIFT = -38; // 버섯이 들어갈 자리만큼 글자를 왼쪽으로 (글자+버섯 묶음이 가운데 오게)

// ② 글자 점: 떨어지는 네모(<g> 안)는 빼고, 맨 바깥 rect만 글자 점
const head = svg.indexOf("<rect");
const firstG = svg.indexOf("<g>");
let letters = svg.slice(head, firstG);
let i = 0;
letters = letters.replace(/<rect x="(\d+)"/g, (m, x) => {
  const delay = (-((Number(x) - 283) / 300) * 2.4).toFixed(2); // 왼쪽에서 오른쪽으로 물결
  return `<rect class="l" style="animation-delay:${delay}s" x="${x}"`;
});
svg = svg.slice(0, head) + `<g transform="translate(${SHIFT} 0)">` + letters + "</g>" + svg.slice(firstG);

// ① 픽셀 버섯 (R 빨강, D 진한 빨강, W 흰 점, S 줄기)
const MUSH = [
  "..DRRRD..",
  ".DRRWRRD.",
  "DRWWRRRWD",
  "DRWRRRWWD",
  "DDRRRRRDD",
  "...SSS...",
  "...SSS...",
  "..SSSSS..",
];
const COLOR = { R: "#e5534b", D: "#c93c37", W: "#ffffff", S: "#e3cfa8" };
const P = 8; // 점 간격 (글자는 10)
const DOT = 6.5;
const mx = 571 + SHIFT + 22; // 글자 오른쪽 끝 + 여백
const my = 109 - MUSH.length * P + 1; // 글자 바닥에 맞춤
let mush = "";
MUSH.forEach((row, r) =>
  [...row].forEach((c, k) => {
    if (c === ".") return;
    const stroke = c === "W" || c === "S" ? ' stroke="#d0c4ad" stroke-width="0.6"' : "";
    mush += `<rect x="${mx + k * P}" y="${my + r * P}" width="${DOT}" height="${DOT}" rx="1.6" fill="${COLOR[c]}"${stroke}/>`;
  }),
);
const mushroom =
  `<g class="deco"><g>${mush}` +
  `<animateTransform attributeName="transform" type="translate" values="0 0;0 -9;0 0;0 0" keyTimes="0;0.25;0.5;1" ` +
  `calcMode="spline" keySplines="0.3 0 0.5 1;0.5 0 0.7 1;0 0 1 1" dur="1.6s" repeatCount="indefinite"/></g></g>`;

// ③ 바닥 잔디: 칸마다 정해진 때에 나타나 쌓이고, 끝에 다 같이 사라짐
const GREENS = ["#9be9a8", "#40c463", "#30a14e", "#216e39"];
const CYCLE = 18;
const cells = Math.floor(W / 10);
let grassCss = "";
let grass = "";
let seed = 7;
const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
for (let c = 0; c < cells; c++) {
  const on = (5 + rand() * 70).toFixed(2); // 5%~75% 사이에 하나씩 자람
  grassCss += `@keyframes q${c}{0%,${on}%{opacity:0}${(+on + 2).toFixed(2)}%,88%{opacity:1}96%,100%{opacity:0}}.q${c}{animation-name:q${c}}`;
  const fill = GREENS[Math.floor(rand() * GREENS.length)];
  grass += `<rect class="q q${c}" x="${c * 10 + 3}" y="${H - 11}" width="8" height="8" rx="2" fill="${fill}"/>`;
}

const style =
  `<style>` +
  `.l{animation:shine 2.4s ease-in-out infinite}@keyframes shine{0%,100%{fill:#26a641}50%{fill:#56e07a}}` +
  `.q{opacity:0;animation-duration:${CYCLE}s;animation-timing-function:linear;animation-iteration-count:infinite}${grassCss}` +
  `</style>`;

svg = svg.replace("</defs>", "</defs>" + style).replace("</svg>", mushroom + `<g class="deco">${grass}</g></svg>`);
fs.writeFileSync(out, svg);
console.log("ok", out, svg.length, "bytes");

// 배너(banner.svg)에 두 가지를 더한다: ① YUBIN 글자 점이 물결처럼 반짝임 ② 바닥에 잔디가 울퉁불퉁 쌓였다 사라짐
// 사용: node decorate_banner.js banner_base.svg out.svg   (원본은 꾸미기 전 배너)
const fs = require("fs");
const [src, out] = process.argv.slice(2);
let svg = fs.readFileSync(src, "utf8")
  .replace('height="150" viewBox="0 0 854 150"', 'height="170" viewBox="0 0 854 170"')
  .replace(/ 158"/g, ' 178"'); // 떨어지는 네모도 새 바닥까지
if (svg.includes('class="deco"')) throw new Error("이미 꾸민 배너 — 꾸미기 전 원본을 넣어야 함");

const W = 854;
const H = 170; // 원본 150 + 20: 글자와 바닥 잔디 사이 2칸 띄움

// ① 글자 점: 떨어지는 네모(<g> 안)는 빼고, 맨 바깥 rect만 글자 점
const head = svg.indexOf("<rect");
const firstG = svg.indexOf("<g>");
const letters = svg.slice(head, firstG).replace(/<rect x="(\d+)"/g, (m, x) => {
  const delay = (-((Number(x) - 283) / 300) * 2.4).toFixed(2); // 왼쪽에서 오른쪽으로 물결
  return `<rect class="l" style="animation-delay:${delay}s" x="${x}"`;
});
svg = svg.slice(0, head) + letters + svg.slice(firstG);

// ② 바닥 잔디: 열마다 높이(1~3칸)가 달라 울퉁불퉁. 아래 칸부터 하나씩 자라고, 끝에 다 같이 사라짐
const GREENS = ["#9be9a8", "#40c463", "#30a14e", "#216e39"];
const CYCLE = 20;
const cols = Math.floor(W / 10);
let seed = 11;
const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);

// 높이: 무작위 + 옆 칸과 부드럽게 이어지게 (언덕 모양)
const raw = Array.from({ length: cols }, () => rand());
const heights = raw.map((_, c) => {
  const avg = (raw[c - 1] ?? raw[c]) * 0.3 + raw[c] * 0.4 + (raw[c + 1] ?? raw[c]) * 0.3;
  return 1 + Math.min(2, Math.floor(avg * 3.2));
});

let css = "";
let grass = "";
let n = 0;
heights.forEach((h, c) => {
  let t = 4 + rand() * 30; // 첫 칸이 돋는 때(%)
  for (let r = 0; r < h; r++) {
    const on = t.toFixed(2);
    css += `@keyframes q${n}{0%,${on}%{opacity:0}${(t + 1.5).toFixed(2)}%,86%{opacity:1}94%,100%{opacity:0}}.q${n}{animation-name:q${n}}`;
    const fill = GREENS[Math.min(3, r + Math.floor(rand() * 2))]; // 위로 갈수록 진한 초록
    grass += `<rect class="q q${n}" x="${c * 10 + 3}" y="${H - 11 - r * 10}" width="8" height="8" rx="2" fill="${fill}"/>`;
    t += 6 + rand() * 14; // 다음 칸은 조금 뒤에 위로 쌓임
    if (t > 80) break;
    n++;
  }
  n++;
});

const style =
  `<style>` +
  `.l{animation:shine 2.4s ease-in-out infinite}@keyframes shine{0%,100%{fill:#26a641}50%{fill:#56e07a}}` +
  `.q{opacity:0;animation-duration:${CYCLE}s;animation-timing-function:linear;animation-iteration-count:infinite}${css}` +
  `</style>`;

svg = svg.replace("</defs>", "</defs>" + style).replace("</svg>", `<g class="deco">${grass}</g></svg>`);
fs.writeFileSync(out, svg);
console.log("ok", out, svg.length, "bytes", "max height", Math.max(...heights));

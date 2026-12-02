// 배너(banner.svg)에 더한다: ① YUBIN 글자 점 물결 반짝임 ② 바닥에 잔디+눈이 울퉁불퉁 쌓였다 사라짐 ③ 흰 눈 블럭이 내림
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
const SNOW = ["#f2f8ff", "#dcecff"]; // 밝은 화면에서도 보이게 살짝 하늘빛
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
    const next = t + 6 + rand() * 14; // 다음 칸은 조금 뒤에 위로 쌓임
    const isTop = r === h - 1 || next > 80;
    const snow = isTop && rand() < 0.55; // 맨 위 칸 절반쯤은 눈이 덮임
    const fill = snow ? SNOW[Math.floor(rand() * 2)] : GREENS[Math.min(3, r + Math.floor(rand() * 2))]; // 위로 갈수록 진한 초록
    grass += `<rect class="q q${n}" x="${c * 10 + 3}" y="${H - 11 - r * 10}" width="8" height="8" rx="2" fill="${fill}"${snow ? ' stroke="#a9cdf0" stroke-width=".9"' : ""}/>`;
    t = next;
    if (t > 80) break;
    n++;
  }
  n++;
});

// ③ 내리는 눈: 초록 네모 사이로 흰 눈 블럭이 천천히 비스듬히 떨어짐
let flakes = "";
for (let i = 0; i < 34; i++) {
  const x = Math.round(rand() * W), s = rand() < 0.5 ? 5 : 6, dur = (7 + rand() * 6).toFixed(1), del = (-rand() * 12).toFixed(1), drift = Math.round(-14 + rand() * 28);
  flakes += `<rect x="${x}" y="-8" width="${s}" height="${s}" rx="1.5" fill="${SNOW[i % 2]}" stroke="#a9cdf0" stroke-width=".9"><animateTransform attributeName="transform" type="translate" values="0 0;${drift} ${H + 12}" dur="${dur}s" begin="${del}s" repeatCount="indefinite"/></rect>`;
}

// ④ 글자 위 눈: 위가 뚫린 글자 점마다 얇은 눈이 천천히 쌓였다 같이 사라짐 (산타 모자 쓴 I 윗줄은 뺌)
const dots = [...svg.slice(head, svg.indexOf("<g>")).matchAll(/x="(\d+)" y="(\d+)"/g)].map((m) => [+m[1], +m[2]]);
const has = new Set(dots.map(([x, y]) => `${x},${y}`));
let caps = "";
dots.filter(([x, y]) => !has.has(`${x},${y - 10}`) && !(y === 41 && x >= 463 && x <= 503)).forEach(([x, y], i) => {
  const on = (15 + rand() * 50).toFixed(2), k = n + 1000 + i;
  css += `@keyframes q${k}{0%,${on}%{opacity:0}${(+on + 3).toFixed(2)}%,86%{opacity:1}94%,100%{opacity:0}}.q${k}{animation-name:q${k}}`;
  caps += `<rect class="q q${k}" x="${x - 0.5}" y="${y - 3.5}" width="9" height="4.5" rx="2" fill="${SNOW[i % 2]}" stroke="#a9cdf0" stroke-width=".9"/>`;
});

// ⑤ I 위 산타 모자: 작은 도트, 꼬리가 오른쪽으로 축 늘어지고 방울이 대롱
const HAT = ["..RRRR....", ".RRRRRRR..", ".RRRRRRRRr", "RRRRRRRR.W", "WWWWWWWW.."];
const HC = { R: "#e5534b", r: "#c93c37", W: "#ffffff" };
const hat = HAT.map((row, r) => [...row].map((c, k) => (c === "." ? "" : `<rect x="${475 + k * 3}" y="${41 - (HAT.length - r) * 3}" width="2.6" height="2.6" rx=".7" fill="${HC[c]}"${c === "W" ? ' stroke="#c9d1d9" stroke-width=".5"' : ""}/>`)).join("")).join("");

const style =
  `<style>` +
  `.l{animation:shine 2.4s ease-in-out infinite}@keyframes shine{0%,100%{fill:#26a641}50%{fill:#56e07a}}` +
  `.q{opacity:0;animation-duration:${CYCLE}s;animation-timing-function:linear;animation-iteration-count:infinite}${css}` +
  `</style>`;

svg = svg.replace("</defs>", "</defs>" + style).replace("</svg>", `<g class="deco">${caps}${hat}${flakes}${grass}</g></svg>`);
fs.writeFileSync(out, svg);
console.log("ok", out, svg.length, "bytes", "max height", Math.max(...heights));

// 배너(YUBIN)와 같은 네모 점 글씨로 문장을 한 글자씩 타이핑했다가 지우는 그림(typing.svg)을 만든다.
// 사용: node make_typing.js typing.svg
const fs = require("fs");

const LINES = ["HI, I'M YUBIN", "TRACING CODE, ONE VALUE AT A TIME", "FROM SPEC TO SCREEN"];

// 5x7 점 글꼴 (1 = 점)
const FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["111", "010", "010", "010", "010", "010", "111"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  ",": ["00", "00", "00", "00", "01", "01", "10"],
  "'": ["1", "1", "0", "0", "0", "0", "0"],
  " ": ["00", "00", "00", "00", "00", "00", "00"],
};

const PITCH = 4; // 점 간격 (배너는 10)
const DOT = 3; // 점 크기 (배너는 8)
const WIDTH = 854; // 배너와 같은 폭
const HEIGHT = 7 * PITCH + 16;
const COLORS = ["#39d353", "#26a641"]; // 배너와 같은 초록 두 가지

const TYPE = 0.08; // 한 글자 치는 시간(초)
const HOLD = 1.6; // 다 친 뒤 보여 주는 시간
const GAP = 0.35; // 지운 뒤 다음 문장까지

// 문장마다 글자 위치 계산 (가운데 정렬)
const layout = LINES.map((line) => {
  const chars = [];
  let col = 0;
  for (const ch of line) {
    const g = FONT[ch];
    if (!g) throw new Error("글꼴에 없는 글자: " + ch);
    chars.push({ ch, col, g });
    col += g[0].length + 1;
  }
  return { chars, width: (col - 1) * PITCH };
});

// 시간표
let t = 0;
const timeline = layout.map((l) => {
  const start = t;
  const typed = l.chars.length * TYPE;
  const end = start + typed + HOLD;
  t = end + GAP;
  return { start, end };
});
const TOTAL = t;
const pct = (s) => ((s / TOTAL) * 100).toFixed(3);

let css = "";
let body = "";
let n = 0;
layout.forEach((l, li) => {
  const x0 = Math.round((WIDTH - l.width) / 2);
  const { start, end } = timeline[li];
  l.chars.forEach((c, ci) => {
    if (c.ch === " ") return;
    const on = start + ci * TYPE;
    const name = "k" + n;
    css += `@keyframes ${name}{0%,${pct(on)}%{opacity:0}${pct(on)}%,${pct(end)}%{opacity:1}${pct(end)}%,100%{opacity:0}}.${name}{animation-name:${name}}`;
    let dots = "";
    c.g.forEach((row, r) => {
      [...row].forEach((bit, k) => {
        if (bit !== "1") return;
        const x = x0 + (c.col + k) * PITCH;
        const y = 8 + r * PITCH;
        dots += `<rect x="${x}" y="${y}" width="${DOT}" height="${DOT}" rx="0.8" fill="${COLORS[(r + k + c.col) % 2]}"/>`;
      });
    });
    body += `<g class="g ${name}">${dots}</g>`;
    n++;
  });
});

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">` +
  `<desc>Hi, I'm Yubin / Tracing code, one value at a time / From spec to screen</desc>` +
  `<style>.g{opacity:0;animation-duration:${TOTAL.toFixed(2)}s;animation-timing-function:step-end;animation-iteration-count:infinite}${css}</style>` +
  body +
  `</svg>`;
fs.writeFileSync(process.argv[2] || "typing.svg", svg);
console.log("total", TOTAL.toFixed(2) + "s", "glyphs", n, "bytes", svg.length);

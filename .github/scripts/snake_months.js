// 뱀 그림(snk)에는 달 이름이 없어서, 잔디 위쪽에 Jan·Feb 같은 달 이름을 써 넣는다.
// 칸은 x = 2 + 16 * 열 번호, 맨 오른쪽 열이 이번 주(일요일 시작, 한국 시간 기준).
// 사용: node snake_months.js dist/snake.svg dist/snake-dark.svg
const fs = require("fs");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LABEL_SPACE = 18; // 달 이름을 넣으려고 그림 위쪽을 늘리는 높이

function kstToday() {
  const now = new Date(Date.now() + 9 * 60 * 60 * 1000); // 한국 시간
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function addMonths(file) {
  let svg = fs.readFileSync(file, "utf8");
  if (svg.includes('class="m"')) return; // 이미 넣었으면 그대로

  const xs = [...new Set([...svg.matchAll(/<rect class="c[^"]*" x="(\d+)"/g)].map((m) => Number(m[1])))].sort((a, b) => a - b);
  if (xs.length === 0) throw new Error("칸을 못 찾음: " + file);
  const cols = xs.length;

  const today = kstToday();
  const lastSunday = new Date(today);
  lastSunday.setUTCDate(today.getUTCDate() - today.getUTCDay());

  // 열마다 그 주 일요일 날짜 → 달이 바뀌는 열에 이름
  const labels = [];
  let prevMonth = -1;
  for (let i = 0; i < cols; i++) {
    const sunday = new Date(lastSunday);
    sunday.setUTCDate(lastSunday.getUTCDate() - (cols - 1 - i) * 7);
    const month = sunday.getUTCMonth();
    if (month !== prevMonth) labels.push({ col: i, text: MONTHS[month] });
    prevMonth = month;
  }
  // 맨 앞 이름이 다음 이름과 너무 붙으면(3열 미만) 뺀다
  if (labels.length > 1 && labels[1].col - labels[0].col < 3) labels.shift();

  // 그림 위쪽을 늘리고, 늘린 자리에 달 이름을 쓴다
  const vb = svg.match(/viewBox="(-?\d+) (-?\d+) (\d+) (\d+)"/);
  const [minX, minY, w, h] = vb.slice(1).map(Number);
  const top = minY - LABEL_SPACE;
  svg = svg
    .replace(vb[0], `viewBox="${minX} ${top} ${w} ${h + LABEL_SPACE}"`)
    .replace(/height="(\d+)"/, (_, v) => `height="${Number(v) + LABEL_SPACE}"`);

  const y = top + 13;
  const texts = labels
    .map((l) => `<text class="m" x="${2 + 16 * l.col}" y="${y}">${l.text}</text>`)
    .join("");
  const style = `<style>.m{font:10px -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;fill:#8b949e}</style>`;
  svg = svg.replace("</svg>", style + texts + "</svg>");
  fs.writeFileSync(file, svg);
  console.log(file, labels.map((l) => l.text).join(" "));
}

process.argv.slice(2).forEach(addMonths);

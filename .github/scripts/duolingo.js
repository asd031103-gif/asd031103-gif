// 듀오링고 공개 API에서 학습 기록을 조회해 일별 XP(duolingo.json)를 누적하고 픽셀 위젯(duolingo.svg)을 생성한다.
// 사용: node duolingo.js <username> [data.json=duolingo.json] [out.svg=duolingo.svg]
const fs = require("fs");

const [USERNAME = "ph.y7rG1n", DATA_FILE = "duolingo.json", OUT_SVG = "duolingo.svg"] = process.argv.slice(2);

const KST_OFFSET_MS = 9 * 3600e3;
const kstDate = (d = new Date()) => new Date(d.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
const addDays = (iso, n) => new Date(Date.parse(iso + "T00:00:00Z") + n * 86400e3).toISOString().slice(0, 10);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const LANG_MAP = {
  zh: { label: "Chinese", color: "#58CC02" },
  ja: { label: "Japanese", color: "#1CB0F6" },
  en: { label: "English", color: "#FF9600" },
  es: { label: "Spanish", color: "#CE82FF" },
  fr: { label: "French", color: "#1CB0F6" },
  de: { label: "German", color: "#FF9600" },
  ko: { label: "Korean", color: "#58CC02" },
};
const CHIP_PALETTE = ["#58CC02", "#1CB0F6", "#FF9600", "#CE82FF"];

// 픽셀 3: 잔디 도트 질감 + 산타 모자 듀오 (20x18)
const OWL_BODY = [
  ".....rrrrr..........",
  "....rrrrrrrr........",
  "...rrrrrrrrWW.......",
  "...WWWWWWWWWW.......",
  "..oGGGoooooooGGGo...",
  ".oGGGGGGGGGGGGGGGo..",
  ".oGlllllGGGlllllGo..",
  "oGlWWWWWlGlWWWWWlGo.",
  "oGlWWWWWlGlWWWWWlGo.",
  "oGlWWWWWlGlWWWWWlGo.",
  "oGGlllllYYYlllllGGo.",
  "oGGGGGGGGOGGGGGGGGo.",
  "oGGGGGlllllllGGGGGo.",
  ".oGGGllblllbllGGGo..",
  ".oGGGGlllllllGGGGo..",
  "..ooGGGGGGGGGGGoo...",
  "....ooo.....ooo.....",
  "....OOO.....OOO.....",
];
const OWL_EYES = [
  "....................",
  "....................",
  "....................",
  "....................",
  "....................",
  "....................",
  "....................",
  ".....KW.....WK......",
  ".....KK.....KK......",
];
const OWL_BLINK = [
  "....................",
  "....................",
  "....................",
  "....................",
  "....................",
  "....................",
  "....................",
  "....................",
  "...ooooo...ooooo....",
];
const PC = {
  o: "#357a00",
  G: "#58CC02",
  l: "#89E219",
  b: "#B4F272",
  W: "#FFFFFF",
  K: "#2B2B2B",
  Y: "#FFC800",
  O: "#FF9600",
  r: "#E5534B",
};

const dotGrid = (rows, x, y, s) =>
  rows
    .map((row, r) =>
      [...row]
        .map((c, k) =>
          c === "."
            ? ""
            : `<rect x="${+(x + k * s).toFixed(2)}" y="${+(y + r * s).toFixed(2)}" width="${+(s * 0.92).toFixed(2)}" height="${+(s * 0.92).toFixed(2)}" rx="0.7" fill="${PC[c]}"/>`
        )
        .join("")
    )
    .join("");

async function fetchDuolingo(username) {
  const url = `https://www.duolingo.com/2017-06-30/users?username=${encodeURIComponent(username)}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; github-profile-sync/1.0)",
      Accept: "application/json",
    },
  });
  if (!res.ok) throw new Error(`Duolingo API HTTP ${res.status}`);
  const data = await res.json();
  const user = data?.users?.[0];
  if (!user) throw new Error(`Duolingo user not found: ${username}`);
  return user;
}

function updateState(user, today) {
  let state = { username: USERNAME, currentDay: today, baselineXp: null, lastTotalXp: null, dailyXp: {}, courses: [] };
  if (fs.existsSync(DATA_FILE)) {
    try {
      state = { ...state, ...JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) };
    } catch {
      // 손상된 JSON이면 초기 상태로 재생성
    }
  }

  const totalXp = Number(user.totalXp || 0);
  const streak = Number(user.streakData?.currentStreak?.length ?? user.streak ?? 0);
  const courses = (user.courses || [])
    .slice()
    .sort((a, b) => (b.xp || 0) - (a.xp || 0))
    .slice(0, 3)
    .map((c) => ({ lang: c.learningLanguage, title: c.title, xp: Number(c.xp || 0) }));

  if (state.baselineXp === null) {
    state.baselineXp = totalXp;
    state.currentDay = today;
  } else if (state.currentDay !== today) {
    state.baselineXp = state.lastTotalXp ?? totalXp;
    state.currentDay = today;
  }

  const todayXp = Math.max(0, totalXp - state.baselineXp);
  state.dailyXp = { ...state.dailyXp, [today]: todayXp };
  state.lastTotalXp = totalXp;
  state.streak = streak;
  state.totalXp = totalXp;
  state.courses = courses;
  state.updatedAtKst = new Date(Date.now() + KST_OFFSET_MS).toISOString().replace("T", " ").slice(0, 16) + " KST";

  return state;
}

function weekDatesKst(today) {
  const d = new Date(Date.parse(today + "T00:00:00Z"));
  const dow = (d.getUTCDay() + 6) % 7; // 월=0 .. 일=6
  const monday = addDays(today, -dow);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

function renderSvg(state, today) {
  const weekDates = weekDatesKst(today);
  const labels = ["M", "T", "W", "T", "F", "S", "S"];

  const tiles = weekDates
    .map((date, i) => {
      const xp = state.dailyXp[date] || 0;
      const active = xp > 0;
      const isToday = date === today;
      const x = 564 + i * 38;
      const fill = active ? "#58CC02" : "rgba(139,148,158,0.18)";
      const textCol = active ? "#FFFFFF" : "#8b949e";
      const subCol = active ? "#46A302" : "#8b949e";
      const subTxt = date > today ? "" : active ? `+${xp}` : "-";

      return `<g ${isToday && active ? 'class="pls"' : ""}>
      <rect x="${x}" y="22" width="30" height="30" rx="7" fill="${fill}"${isToday ? ' stroke="#FFC800" stroke-width="2"' : ""}/>
      <text x="${x + 15}" y="41" text-anchor="middle" style="font:800 11px -apple-system,'Segoe UI',sans-serif;fill:${textCol}">${labels[i]}</text>
      <text x="${x + 15}" y="66" text-anchor="middle" style="font:700 10px ui-monospace,Consolas,monospace;fill:${subCol}">${subTxt}</text>
    </g>`;
    })
    .join("");

  let chipX = 104;
  const chips = state.courses
    .map((c, idx) => {
      const meta = LANG_MAP[c.lang] || { label: c.lang.toUpperCase(), color: CHIP_PALETTE[idx % CHIP_PALETTE.length] };
      const text = `${meta.label} ${c.xp.toLocaleString()}`;
      const width = Math.max(48, text.length * 7.2 + 16);
      const x = chipX;
      chipX += width + 6;
      return `<rect x="${x}" y="61" width="${width.toFixed(0)}" height="16" rx="4" fill="${meta.color}"/><text x="${(x + width / 2).toFixed(1)}" y="73" text-anchor="middle" style="font:700 10px -apple-system,'Segoe UI',sans-serif;fill:#FFFFFF">${esc(text)}</text>`;
    })
    .join("");

  const owl = `<g transform="translate(24,18)">
    <g class="bob">
      ${dotGrid(OWL_BODY, 0, 0, 2.8)}
      <g class="eyes">${dotGrid(OWL_EYES, 0, 0, 2.8)}</g>
      <g class="blink">${dotGrid(OWL_BLINK, 0, 0, 2.8)}</g>
    </g>
  </g>`;

  return `<svg viewBox="0 0 854 90" width="854" height="90" xmlns="http://www.w3.org/2000/svg">
  <style>
    .title{font:800 15px -apple-system,'Segoe UI',sans-serif;fill:#24292f}
    .bd{stroke:#d0d7de}
    @media (prefers-color-scheme:dark){.title{fill:#e6edf3}.bd{stroke:#30363d}}
    .bob{animation:bob 1.9s ease-in-out infinite;transform-box:fill-box;transform-origin:center bottom}
    @keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2.5px)}}
    .eyes{animation:eo 4.2s infinite}
    @keyframes eo{0%,88%,100%{opacity:1}91%,96%{opacity:0}}
    .blink{opacity:0;animation:eb 4.2s infinite}
    @keyframes eb{0%,88%,100%{opacity:0}91%,96%{opacity:1}}
    .flk{animation:flk 1s ease-in-out infinite;transform-box:fill-box;transform-origin:center bottom}
    @keyframes flk{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.14)}}
    .pls{animation:pls 1.8s ease-in-out infinite}
    @keyframes pls{0%,100%{opacity:1}50%{opacity:.65}}
  </style>
  <rect class="bd" x="1" y="2" width="852" height="86" rx="12" fill="none" stroke-width="1.2"/>
  ${owl}
  <text x="104" y="31" class="title">Duolingo · ${esc(state.username)}</text>
  <path class="flk" d="M109 38 C112 42,114 45,114 49 A5 5 0 0 1 104 49 C104 45,107 42,109 38 Z" fill="#FF9600"/>
  <path class="flk" d="M109 43 C111 45,111.5 48,111.5 50 A2.5 2.5 0 0 1 106.5 50 C106.5 48,107.5 45,109 43 Z" fill="#FFC800"/>
  <text x="120" y="52" style="font:800 12.5px -apple-system,'Segoe UI',sans-serif;fill:#FF9600">${state.streak}d streak <tspan fill="#58CC02" font-weight="700">· ${state.totalXp.toLocaleString()} XP</tspan></text>
  ${chips}
  <line class="bd" x1="538" y1="18" x2="538" y2="72" stroke-dasharray="3 3"/>
  ${tiles}
</svg>`;
}

(async () => {
  const today = kstDate();
  const user = await fetchDuolingo(USERNAME);
  const state = updateState(user, today);
  fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2) + "\n");
  fs.writeFileSync(OUT_SVG, renderSvg(state, today));
  console.log(`ok: ${state.username} | streak=${state.streak}d | totalXp=${state.totalXp} | today=${state.dailyXp[today]}XP`);
})();

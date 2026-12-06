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

// 옆모습 힐끔 부엉이 (26x22): 프레임 A/B를 번갈아 보여 엉덩이를 씰룩인다
const OWL_A = [
"..........................",
"........oooo....oooo......",
".......oGGGo....oGGGo.....",
"......oGGGGGooooGGGGGo....",
".....oGGGGGGGGGGGGGGGlo...",
".....oGGGGGGGGGGGGGGllo...",
".....oGGGGGGGGGGGGGGllo...",
".....oGGGGGGGGGGGGGlllo...",
".....oGGGGGGGGGGGGllloo...",
".....oGGGGGGGGGGGGloolo...",
"...ooGGGGGGGGGGGGGldddo...",
"..oGGGGGGGGGGGGGGGlKKWoYY.",
".oGGllGGGGGGGGGGGdlWWWoYYY",
"oGGlGGGGGGlllGGGdGlllloYO.",
"oGGGGGGGGGGGGGGGdGGlllo...",
"oGGGGGGGGdGGGGGGdGGGllo...",
"oGGGGGGGGdGGGGGGdGGGGGo...",
"oGGGGGGGGdGGGGGGGdGGGGo...",
".oGGGGGGGdGGGGGGGGdGGo....",
"..oGGGGGGdGGGGGGGGGGo.....",
"...ooooooooooooooooOOO....",
"....................OOO..."
];
const OWL_B = [
"..........................",
"........oooo....oooo......",
".......oGGGo....oGGGo.....",
"......oGGGGGooooGGGGGo....",
".....oGGGGGGGGGGGGGGGlo...",
".....oGGGGGGGGGGGGGGllo...",
".....oGGGGGGGGGGGGGGllo...",
".....oGGGGGGGGGGGGGlllo...",
".....oGGGGGGGGGGGGllloo...",
".....oGGGGGGGGGGGGloolo...",
"..oooGGGGGGGGGGGGGldddo...",
".oGGGGGGGGGGGGGGGGlKKWoYY.",
"oGGllGGGGGGGGGGGGdlWWWoYYY",
"oGlGGGGGGlllGGGGdGlllloYO.",
"oGGGGGGGGGGGGGGGdGGlllo...",
"oGGGGGGGdGGGGGGGdGGGllo...",
"oGGGGGGGdGGGGGGGdGGGGGo...",
"oGGGGGGGdGGGGGGGGdGGGGo...",
"oGGGGGGGdGGGGGGGGGdGGo....",
".oGGGGGGdGGGGGGGGGGGo.....",
"..oooooooooooooooooOOO....",
"....................OOO..."
];

const PC = {
  o: "#46a302",
  d: "#46a302",
  G: "#58CC02",
  l: "#89E219",
  b: "#B4F272",
  W: "#FFFFFF",
  w: "#FFF3B0",
  K: "#2B2B2B",
  Y: "#FFC800",
  O: "#FF9600",
  r: "#E5534B",
  k: "#57606a",
  R: "#E07B00",
  s: "#d0d7de",
  v: "#e6ebef",
  q: "#f85149",
  z: "#e6edf3",
  x: "#39d353",
  y: "#8b949e",
};

const FLAME = ["......O.....", ".....OO.....", ".....OOO....", "....OOOO..O.", "...OOOOOO.O.", "...OOOOOOO..", "..OOOOYOOOO.", ".OOOOYYOOOO.", ".OOOYYYYOOOO", "OOOYYwwYYOOO", "OOOYwwwwYOOO", ".OOYwwwwYOO.", "..OOYwwYOO..", "...OOOOOO..."];
// D시안 달력 (캔버스 첫 시안)
const CAL = [".q....q.", "qqqqqqqq", "zzzzzzzz", "zxzxzxzz", "zzzzzzzz", "zxzxzyzz", "zzzzzzzz", "yyyyyyyy"];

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

// 로그인 토큰(DUOLINGO_JWT)이 있으면 가입일부터 오늘까지 일별 XP를 가져온다. 실패하면 null.
async function fetchHistory(user, today) {
  const jwt = process.env.DUOLINGO_JWT;
  if (!jwt) return null;
  const start = user.creationDate ? kstDate(new Date(user.creationDate * 1000)) : addDays(today, -730);
  const url = `https://www.duolingo.com/2017-06-30/users/${user.id}/xp_summaries?startDate=${start}&endDate=${today}&timezone=Asia/Seoul`;
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; github-profile-sync/1.0)",
        Accept: "application/json",
        Authorization: `Bearer ${jwt}`,
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const days = {};
    for (const s of data?.summaries || []) {
      if (typeof s.date !== "number") continue;
      days[kstDate(new Date(s.date * 1000))] = Number(s.gainedXp || 0);
    }
    return days;
  } catch (e) {
    console.warn(`history skipped: ${e.message}`);
    return null;
  }
}

// 로그인 토큰이 있으면 현재 코스의 진도(섹션·유닛)를 가져온다. 실패하면 null.
async function fetchProgress(user) {
  const jwt = process.env.DUOLINGO_JWT;
  if (!jwt) return null;
  try {
    const res = await fetch(`https://www.duolingo.com/2023-05-23/users/${user.id}?fields=currentCourse`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; github-profile-sync/1.0)",
        Accept: "application/json",
        Authorization: `Bearer ${jwt}`,
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const c = (await res.json())?.currentCourse;
    const secs = c?.pathSectioned || [];
    const i = secs.findIndex((x) => (x.completedUnits || 0) < (x.totalUnits || 0));
    if (!c?.learningLanguage || i < 0) return null;
    return { lang: c.learningLanguage, section: i + 1, unit: (secs[i].completedUnits || 0) + 1 };
  } catch (e) {
    console.warn(`progress skipped: ${e.message}`);
    return null;
  }
}

function updateState(user, today, history, progress) {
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
  if (history) {
    for (const [d, xp] of Object.entries(history)) state.dailyXp[d] = Math.max(state.dailyXp[d] || 0, xp);
    state.historySyncedAt = today;
  }
  state.dailyXp = Object.fromEntries(Object.entries(state.dailyXp).sort(([a], [b]) => (a < b ? -1 : 1)));
  const active = Object.keys(state.dailyXp).filter((d) => state.dailyXp[d] > 0);
  state.studyDays = active.length;
  state.firstStudyDay = active[0] || null;
  if (progress) state.progress = progress;
  let best = 0, run = 0, prev = null;
  for (const d of active) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  state.bestStreak = Math.max(best, state.streak || 0);
  state.lastTotalXp = totalXp;
  state.streak = streak;
  state.totalXp = totalXp;
  state.courses = courses;
  state.updatedAtKst = new Date(Date.now() + KST_OFFSET_MS).toISOString().replace("T", " ").slice(0, 16) + " KST";

  return state;
}

const TILE_W = 203;
const TILE_GAP = 14;
const TILE_H = 84;
const PAD_X = 24; // 타일 안쪽 좌우 여백 (아이콘 왼쪽 끝 = 코스 목록 왼쪽 끝)
const ICON_W = 60; // 아이콘 칸 너비, 아이콘은 이 칸의 가운데
const TEXT_X = PAD_X + ICON_W + 14;
const Y_LAB = 28; // 모든 타일 공통 기준선: 라벨 / 숫자 / 보조줄
const Y_VAL = 54;
const Y_SUB = 72;

function renderSvg(state, today) {
  const fmt = (n) => Number(n).toLocaleString("en-US");
  const tile = (i, body) => {
    const x = i * (TILE_W + TILE_GAP);
    return `<g transform="translate(${x},0)"><rect class="bg" width="${TILE_W}" height="${TILE_H}" rx="10"/>${body}</g>`;
  };
  const stat = (label, value, unit, sub) =>
    `<text x="${TEXT_X}" y="${Y_LAB}" class="lab">${label}</text>` +
    `<text x="${TEXT_X}" y="${Y_VAL}" class="val">${value}${unit ? `<tspan class="unit"> ${unit}</tspan>` : ""}</text>` +
    `<text x="${TEXT_X}" y="${Y_SUB}" class="sub">${sub}</text>`;
  // 아이콘을 아이콘 칸(PAD_X..PAD_X+ICON_W)과 타일 세로 가운데에 놓는다
  const icon = (rows, s, cls = "") => {
    const w = rows[0].length * s, h = rows.length * s;
    return `<g transform="translate(${+(PAD_X + (ICON_W - w) / 2).toFixed(1)},${+((TILE_H - h) / 2).toFixed(1)})"${cls ? ` class="${cls}"` : ""}>${dotGrid(rows, 0, 0, s)}</g>`;
  };
  const owl = `${icon(OWL_A, 2.3, "fa")}${icon(OWL_B, 2.3, "fb")}`;
  const since = state.firstStudyDay ? `since ${state.firstStudyDay.replace(/-/g, ".")}` : "";
  const prog = state.progress;

  const rows = state.courses
    .map((c, idx) => {
      const meta = LANG_MAP[c.lang] || { label: c.lang.toUpperCase(), color: CHIP_PALETTE[idx % CHIP_PALETTE.length] };
      const y = Y_LAB + 16 + idx * 14; // 마지막 줄이 보조줄(Y_SUB)과 같은 높이
      const tag = prog && prog.lang === c.lang ? `<tspan class="mut"> S${prog.section}·U${prog.unit}</tspan>` : "";
      return `<rect x="${PAD_X}" y="${y - 8}" width="8" height="8" rx="2" fill="${meta.color}"/><text x="${PAD_X + 14}" y="${y}" class="row">${esc(meta.label)}${tag}</text><text x="${TILE_W - PAD_X}" y="${y}" class="row mut" text-anchor="end">${fmt(c.xp)}</text>`;
    })
    .join("");

  return `<svg viewBox="0 0 854 ${TILE_H}" width="854" height="${TILE_H}" xmlns="http://www.w3.org/2000/svg">
  <style>
    text{font-family:ui-monospace,SFMono-Regular,Consolas,'Liberation Mono',monospace}
    .bg{fill:#f6f8fa}
    .lab{font-size:11px;font-weight:600;fill:#59636e}
    .val{font-size:22px;font-weight:700;fill:#1f2328}
    .unit{font-size:12px;font-weight:600;fill:#59636e}
    .sub{font-size:10px;fill:#59636e}
    .row{font-size:11.5px;fill:#1f2328}
    .mut{fill:#59636e}
    @media (prefers-color-scheme:dark){.bg{fill:#161b22}.val,.row{fill:#e6edf3}.lab,.unit,.sub,.mut{fill:#8b949e}}
    .fa{animation:fa .9s steps(1) infinite}
    .fb{opacity:0;animation:fb .9s steps(1) infinite}
    @keyframes fa{0%{opacity:1}50%{opacity:0}}
    @keyframes fb{0%{opacity:0}50%{opacity:1}}
  </style>
  ${tile(0, owl + stat("TOTAL XP", fmt(state.totalXp), "", `+${fmt(state.dailyXp[today] || 0)} today`))}
  ${tile(1, icon(CAL, 6) + stat("STUDY DAYS", fmt(state.studyDays), "days", since))}
  ${tile(2, icon(FLAME, 4) + stat("STREAK", fmt(state.streak), "days", `best ${fmt(state.bestStreak || 0)}d`))}
  ${tile(3, `<text x="${PAD_X}" y="${Y_LAB}" class="lab">COURSES</text>${rows}`)}
</svg>`;
}

(async () => {
  const today = kstDate();
  const user = await fetchDuolingo(USERNAME);
  const history = await fetchHistory(user, today);
  const progress = await fetchProgress(user);
  const state = updateState(user, today, history, progress);
  fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2) + "\n");
  fs.writeFileSync(OUT_SVG, renderSvg(state, today));
  console.log(`ok: ${state.username} | streak=${state.streak}d | totalXp=${state.totalXp} | studyDays=${state.studyDays} | history=${history ? Object.keys(history).length + "d" : "none"} | progress=${progress ? `${progress.lang} S${progress.section}U${progress.unit}` : "none"}`);
})();

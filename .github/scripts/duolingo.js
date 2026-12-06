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
  z: "#f0f3f6",
  x: "#39d353",
  y: "#b1bac4",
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

// ── 도트 전광판(I시안) ─────────────────────────────────────────────
const BOARD_W = 854;
const BOARD_H = 112;
const FONT_5x7 = {
  0: "01110100011001110101110011000101110", 1: "00100011000010000100001000010001110",
  2: "01110100010000100010001000100011111", 3: "11110000010000101110000010000111110",
  4: "00010001100101010010111110001000010", 5: "11111100001111000001000011000101110",
  6: "00110010001000011110100011000101110", 7: "11111000010001000100010000100001000",
  8: "01110100011000101110100011000101110", 9: "01110100011000101111000010001001100",
};
// 정면 부엉이 (12x12)
const OWL_FRONT = ["..d......d..", ".ddg....gdd.", ".gggggggggg.", "gwwwwggwwwwg", "gwwkkggwwkkg", "gwwkkggwwkkg", "gwwwwoowwwwg", "glllllllllg".padEnd(11, "l") + "g", "dgllllllllgd", "dgllllllllgd", ".dgllllllgd.", "..oo....oo.."];
const OWL_PAL = { g: "#58CC02", d: "#58A700", l: "#89E219", w: "#FFFFFF", k: "#1F2328", o: "#FF9600" };

// 숫자를 3x5 도트로 그린다. 꺼진 도트도 찍어 전광판 느낌을 낸다. 반환: [svg, 너비]
function ledNumber(text, x, y, dot, gap) {
  const step = dot + gap;
  const r = +(dot / 3).toFixed(1);
  let cx = x, out = "";
  const led = (px, py, on) => `<rect x="${+px.toFixed(1)}" y="${+py.toFixed(1)}" width="${dot}" height="${dot}" rx="${r}" class="${on ? "on" : "off"}"/>`;
  for (const ch of String(text)) {
    if (ch === ",") {
      out += led(cx, y + 6 * step, true) + led(cx, y + 5 * step, true);
      cx += step * 2;
      continue;
    }
    const bits = FONT_5x7[ch];
    if (!bits) continue;
    [...bits].forEach((b, i) => (out += led(cx + (i % 5) * step, y + Math.floor(i / 5) * step, b === "1")));
    cx += 6 * step; // 글자 사이 한 칸 비움
  }
  return [out, cx - x - step];
}

function renderSvg(state, today) {
  const fmt = (n) => Number(n).toLocaleString("en-US");
  const prog = state.progress;
  const owl = OWL_FRONT.map((row, r) =>
    [...row].map((c, k) => (OWL_PAL[c] ? `<rect x="${k * 5}" y="${r * 5}" width="4.4" height="4.4" rx="1" fill="${OWL_PAL[c]}"/>` : "")).join("")
  ).join("");

  const [xpDots] = ledNumber(fmt(state.totalXp), 104, 34, 4.6, 1.4);
  const small = (label, value, unit, sub, x) => {
    const [dots, w] = ledNumber(String(value), x, 38, 3.2, 0.8);
    return `<text x="${x}" y="24" class="lab">${label}</text>${dots}<text x="${+(x + w + 6).toFixed(1)}" y="66" class="unit">${unit}</text><text x="${x}" y="88" class="sub">${sub}</text>`;
  };
  const since = state.firstStudyDay ? `since ${state.firstStudyDay.slice(2).replace(/-/g, ".")}` : "";

  const rows = state.courses
    .map((c, idx) => {
      const meta = LANG_MAP[c.lang] || { label: c.lang.toUpperCase(), color: CHIP_PALETTE[idx % CHIP_PALETTE.length] };
      const y = 46 + idx * 21;
      const tag = prog && prog.lang === c.lang ? `<tspan class="dim"> S${prog.section}·U${prog.unit}</tspan>` : "";
      return `<rect x="624" y="${y - 8}" width="8" height="8" rx="2" fill="${meta.color}"/><text x="638" y="${y}" class="row">${esc(meta.label)}${tag}</text><text x="830" y="${y}" class="row" text-anchor="end">${fmt(c.xp)}</text>`;
    })
    .join("");

  const sep = (x) => `<line x1="${x}" y1="20" x2="${x}" y2="92" class="sep" stroke-width="1.5" stroke-dasharray="2 4"/>`;

  return `<svg viewBox="0 0 ${BOARD_W} ${BOARD_H}" width="${BOARD_W}" height="${BOARD_H}" xmlns="http://www.w3.org/2000/svg">
  <style>
    text{font-family:ui-monospace,SFMono-Regular,Consolas,'Liberation Mono',monospace}
    .on{fill:#58A700}
    .off{fill:#EEF1F4}
    .lab{font-size:11px;font-weight:700;fill:#58A700;letter-spacing:.5px}
    .unit,.sub{font-size:10.5px;fill:#59636E}
    .row{font-size:12px;fill:#1F2328}
    .dim{fill:#58A700}
    .sep{stroke:#D0D7DE}
    @media (prefers-color-scheme:dark){
      .on{fill:#89E219}.off{fill:#161B22}.lab,.dim{fill:#89E219}
      .unit,.sub{fill:#8B949E}.row{fill:#E6EDF3}.sep{stroke:#30363D}
    }
  </style>
  <g transform="translate(24,26)">${owl}</g>
  <text x="104" y="24" class="lab">TOTAL XP</text>
  ${xpDots}
  <text x="104" y="96" class="sub">+${fmt(state.dailyXp[today] || 0)} today</text>
  ${sep(290)}
  ${small("STUDY DAYS", fmt(state.studyDays).replace(/,/g, ""), "days", since, 310)}
  ${small("STREAK", state.streak, "days", "current", 418)}
  ${small("BEST", state.bestStreak || 0, "days", "longest", 512)}
  ${sep(604)}
  <text x="624" y="24" class="lab">COURSES</text>
  ${rows}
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

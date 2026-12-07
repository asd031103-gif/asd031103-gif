# 코드트리 저장소의 풀이 기록으로 "한 문장 + 자라는 잔디 나무" 카드(codetree.svg)를 그림.
# 레슨·연속 일수·통과 수·나무 단계가 모두 기록에서 계산되므로 풀수록 저절로 바뀜.
# 사용: python3 make_codetree_sentence.py <codetree 저장소> <출력.svg>
import os, re, sys, math, random, subprocess, datetime as dt, html, collections
CT, OUT = sys.argv[1], sys.argv[2]
KST = dt.timezone(dt.timedelta(hours=9))
G, G1, G3 = '#28cc69', '#8cf2a1', '#19813c'   # 기본과 형광의 중간 톤
GR = ['#a1f4b3', '#46db73', '#2aba5a', '#1b8841']
F = "-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif"  # 프로필 전체 공통: 영어는 시스템 UI 글꼴, 한국어는 Apple SD 고딕 Neo / 맑은 고딕
TH = [0, 10, 30, 60, 120, 250]   # 나무 단계별 누적 풀이 수
NAMES = ['씨앗', '새싹', '묘목', '어린 나무', '나무', '큰 나무']
def esc(s): return html.escape(str(s), quote=False)

# ── 데이터: [Passed] 커밋 = 제출 하나 ──
log = subprocess.run(['git', '-C', CT, '-c', 'core.quotePath=false', 'log', '--reverse', '--name-only', '--format=@@%cI|%s'],
                     capture_output=True, text=True, encoding='utf-8').stdout
subs, cur, first, ctime = [], None, {}, None
for l in log.splitlines():
    if l.startswith('@@'):
        tm, s = l[2:].split('|', 1); ctime = dt.datetime.fromisoformat(tm).astimezone(KST)
        cur = dict(t=ctime) if s.startswith('[Passed]') else None
        if cur: subs.append(cur)
        continue
    parts = l.split('/')
    if len(parts) >= 3 and re.match(r'trail\d+$', parts[0]):
        d = '/'.join(parts[:2]); first.setdefault(d, ctime)
        if cur and l.endswith(('.py', '.java', '.cpp', '.c', '.js')): cur['lang'] = 'py' if l.endswith('.py') else 'java'; cur['dir'] = d
probs = []
for d, tt in sorted(first.items(), key=lambda x: x[1]):
    p = os.path.join(CT, d, 'README.md')
    if not os.path.exists(p): continue
    m = re.search(r'커리큘럼 \| \[(Trail \d+) / (.+?) / (.+?)\]', open(p, encoding='utf-8').read())
    if m: probs.append(dict(trail=m.group(1), ch=m.group(2), les=m.group(3)))
subs = [s for s in subs if 'dir' in s]   # 코드 파일이 있는 제출만
days = collections.Counter(s['t'].date() for s in subs)
today = dt.datetime.now(KST).date()
streak, d = 0, today if days.get(today) else today - dt.timedelta(days=1)
while days.get(d): streak += 1; d -= dt.timedelta(days=1)
coded = {s.get('dir') for s in subs}
TOTAL = len(subs) + sum(1 for d in first if d not in coded)   # 배지와 같은 규칙
XP = len(probs) * 10
py = sum(1 for s in subs if s.get('lang') == 'py'); jv = sum(1 for s in subs if s.get('lang') == 'java') + sum(1 for d in first if d not in coded)
LES, CH, TR = probs[-1]['les'], probs[-1]['ch'], probs[-1]['trail']
chs = list(dict.fromkeys(p['ch'] for p in probs)); CHN = chs.index(CH) + 1
stage = max(i for i, t in enumerate(TH) if TOTAL >= t)
nxt = TH[stage + 1] if stage + 1 < len(TH) else None

# ── 잔디 칸 나무 (단계마다 커짐) ──
def blob(c, cx, cy, r):
    for y in range(int(cy - r - 1), int(cy + r + 2)):
        for x in range(int(cx - r - 1), int(cx + r + 2)):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r: c[(x, y)] = 1
def grass_tree(s):
    g = {}
    if s == 0: return {(0, 0): 't', (0, -1): 0}
    if s == 1: return {(0, -1): 't', (0, 0): 't', (-1, -2): 1, (1, -2): 2}
    R = [0, 0, 2.4, 3.5, 4.8, 6.2][s]; th = [0, 0, 2, 3, 4, 5][s]
    c = {}; blob(c, 0, -th - R, R); random.seed(s)
    for k in c: g[k] = random.choice([0, 1, 1, 2, 2, 3])
    for y in range(-th, 0):
        g[(0, y)] = 't'
        if s >= 4: g[(1, y)] = 'T'
    return g
COL = {0: GR[0], 1: GR[1], 2: GR[2], 3: GR[3], 't': '#c4915e', 'T': '#a8774a'}
def tree_svg(s, cx, base, p):
    # 잎 칸마다 초록 4단계를 따로따로 천천히 오가며 색이 바뀜 (줄기는 가만히)
    rr = random.Random(42)
    def leaf(v):
        return f' class="lf{v}" style="animation-duration:{rr.uniform(8, 12):.1f}s;animation-delay:{-rr.uniform(0, 12):.1f}s"'
    return ''.join(f'<rect x="{cx + x * p:.1f}" y="{base + y * p - p:.1f}" width="{p - .8:.1f}" height="{p - .8:.1f}" rx="{p / 5:.1f}" fill="{COL[v]}"' + (leaf(v) if v not in ('t', 'T') else '') + '/>' for (x, y), v in grass_tree(s).items())
def pxbar(x, y, w, frac, n=20):
    # 잔디 칸: 오른쪽으로 갈수록 한 칸씩 진해짐 (연두 → 진초록)
    def shade(i):
        t_ = i / (n - 1); a, b = GR[0], GR[3]
        return '#' + ''.join(f'{round(int(a[k:k + 2], 16) * (1 - t_) + int(b[k:k + 2], 16) * t_):02x}' for k in (1, 3, 5))
    cw = w / n
    return ''.join(f'<rect x="{x + i * cw:.1f}" y="{y}" width="{cw - 1.5:.1f}" height="8" rx="1.5"' + (f' fill="{shade(i)}"' if i < round(frac * n) else ' class="off"') + '/>' for i in range(n))
def T(x, y, s, cls): return f'<text x="{x}" y="{y}" text-anchor="middle" class="{cls}">{esc(s)}</text>'
SPROUT = [".a.b.", "aa.bb", "..s..", "..s.."]
spr = ('<svg xmlns="http://www.w3.org/2000/svg" width="15" height="12" style="vertical-align:-2px">' +
       ''.join(f'<rect x="{i * 3}" y="{j * 3}" width="2.4" height="2.4" rx=".6" fill="{ {"a": "#46db73", "b": G, "s": G3}[c] }"/>' for j, r in enumerate(SPROUT) for i, c in enumerate(r) if c != '.') + '</svg>')

# ── 눈 (푸터와 같은 눈송이·쌓인 눈, 불규칙하게) ──
import random as _rnd
SNOW = ('#f2f8ff', '#dcecff', '#a9cdf0')
def snow_caps(x0, x1, y, seed, holes=0):
    # holes: 군데군데 크게 비울 확률 (0이면 촘촘)
    r = _rnd.Random(seed); o = ''; x = x0 + r.uniform(0, 6)
    while x < x1 - 6:
        if holes and r.random() < holes: x += r.choice([14, 18, 24]); continue
        w = r.choice([6, 8, 9, 11, 13, 16, 20]); h = r.choice([3.5, 4, 4.5, 5, 5.5]); w = min(w, x1 - x)
        o += f'<rect x="{x:.1f}" y="{y - h + 1:.1f}" width="{w:.1f}" height="{h}" rx="2" fill="{SNOW[r.randint(0, 1)]}" stroke="{SNOW[2]}" stroke-width=".9"/>'
        x += w + r.choice([0, 0, 1, 3, 6, 10, 16])
    return o
def snow_flakes(W, H, n, seed):
    r = _rnd.Random(seed); o = ''
    for i in range(n):
        x = r.uniform(10, W - 10); s = r.choice([4, 5, 6]); dur = r.uniform(7, 12); dl = -r.uniform(0, dur)
        o += (f'<rect x="{x:.0f}" y="-8" width="{s}" height="{s}" rx="1.5" fill="{SNOW[i % 2]}" stroke="{SNOW[2]}" stroke-width=".9">'
              f'<animateTransform attributeName="transform" type="translate" values="0 0;{r.uniform(-20, 20):.0f} {H + 12}" dur="{dur:.1f}s" begin="{dl:.1f}s" repeatCount="indefinite"/></rect>')
    return o

frac = (TOTAL - TH[stage]) / (nxt - TH[stage]) if nxt else 1
left = f'다음 단계까지 {nxt - TOTAL}문제' if nxt else '다 자랐어요!'
meta = f'Codetree {TR} · Ch {CHN}. {CH} · Python {py} / Java {jv} · {XP} XP'
CSS = (f"*{{margin:0;box-sizing:border-box}}.w{{font-family:{F};color:#57606a;height:100%;display:flex;flex-direction:column;justify-content:center}}"
       f"b{{color:{G3};font-weight:800}}.mk{{background:linear-gradient(transparent 58%,{G1} 58%,{G1} 92%,transparent 92%);padding:0 2px}}"
       ".s{font-size:13px;color:#8b949e;margin-top:14px;display:flex;align-items:center;gap:8px}"
       "@media (prefers-color-scheme:dark){.w{color:#9da7b3}b{color:#56d364}.mk{background:linear-gradient(transparent 58%,#1f6f3a 58%,#1f6f3a 92%,transparent 92%)}}")
# 잎 색 바뀜: 각 칸이 자기 초록에서 출발해 4단계를 한 바퀴
LEAF_CSS = ''.join(f'.lf{i}{{animation:lf{i} 5s ease-in-out infinite}}@keyframes lf{i}{{' + ''.join(f'{k * 25}%{{fill:{GR[(i + k) % 4]}}}' for k in range(5)) + '}' for i in range(4))
SVGCSS = (LEAF_CSS +
          f".lv{{font:800 13px {F};fill:{G3}}}.sm{{font:11px {F};fill:#8b949e}}.on{{fill:{G}}}.off{{fill:#e5e7eb}}"
          "@media (prefers-color-scheme:dark){.lv{fill:#56d364}.off{fill:#30363d}}")
text = (f'<div style="font-size:28px;line-height:1.6;padding:0 0 0 24px">지금은 <b class="mk">{esc(LES)}</b>을 배우는 중이고,<br/>'
        f'<b class="mk">{len(days)}일</b> 동안 코드를 짜서 <b class="mk">{TOTAL}번</b> 통과했어요.</div>'
        f'<div class="s" style="padding:0 24px">{spr}{esc(meta)}</div>')
ex = (tree_svg(stage, 720, 132, 8) + f'<path d="M630 132H812" stroke="{G1}" stroke-width="3" stroke-linecap="round"/>'
      + T(720, 152, f'Lv.{stage + 1} {NAMES[stage]}', 'lv') + pxbar(640, 160, 160, frac)
      + T(720, 186, f'{TOTAL} / {nxt} · {left}' if nxt else left, 'sm')
      + snow_caps(630, 812, 132, 7, holes=.12) + snow_flakes(854, 196, 7, 3))
H = 196
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="854" height="{H}" viewBox="0 0 854 {H}"><style>{SVGCSS}</style>{ex}'
       f'<foreignObject x="0" y="0" width="600" height="{H}"><div xmlns="http://www.w3.org/1999/xhtml" class="w"><style>{CSS}</style>{text}</div></foreignObject></svg>')
open(OUT, 'w', encoding='utf-8').write(svg)
print(f'{TOTAL} solved, {len(days)} days, streak {streak}, {LES}, stage {stage + 1} ({NAMES[stage]})')

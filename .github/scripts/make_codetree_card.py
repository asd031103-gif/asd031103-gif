# 코드트리 저장소(trailN/<문제>/README.md + 코드)를 읽어 VS Code(윈도우) 느낌 대시보드 카드를 그림.
# 챕터·레슨·문제 이름은 전부 README에서 읽으므로, 다음 챕터(조건문 등)로 넘어가면 글자도 저절로 바뀜.
# 사용: python3 make_codetree_card.py <codetree 저장소> <출력.svg>
import os, re, sys, subprocess, datetime as dt, html, collections
CT, OUT = sys.argv[1], sys.argv[2]
KST = dt.timezone(dt.timedelta(hours=9))
G = '#2fb867'
def esc(s): return html.escape(str(s), quote=False)
def cut(s, n): return s if len(s) <= n else s[:n - 1] + '…'

# ── 데이터 ──
log = subprocess.run(['git', '-C', CT, '-c', 'core.quotePath=false', 'log', '--reverse', '--name-only', '--format=@@%cI'],
                     capture_output=True, text=True, encoding='utf-8').stdout
first, files, days, t = {}, set(), collections.Counter(), None
for l in log.splitlines():
    if l.startswith('@@'): t = dt.datetime.fromisoformat(l[2:]).astimezone(KST); continue
    parts = l.split('/')
    if len(parts) >= 3 and re.match(r'trail\d+$', parts[0]):
        d = '/'.join(parts[:2])
        if d not in first: first[d] = t; days[t.date()] += 1   # 문제 폴더가 처음 생긴 날
        elif parts[-1] != 'README.md' and l not in files: days[t.date()] += 1   # 같은 문제를 다른 언어로 또 푼 날
        if parts[-1] != 'README.md': files.add(l)
probs = []
for d, tt in sorted(first.items(), key=lambda x: x[1]):
    p = os.path.join(CT, d, 'README.md')
    if not os.path.exists(p): continue
    s = open(p, encoding='utf-8').read()
    m = re.search(r'커리큘럼 \| \[(Trail \d+) / (.+?) / (.+?)\]', s)
    if not m: continue
    k = re.search(r'# \[\[(.+?)\]', s); lv = re.search(r'난이도 \| (.+?) \|', s); xp = re.search(r'경험치 \| (\d+)', s)
    probs.append(dict(trail=m.group(1), ch=m.group(2), les=m.group(3), kind=k.group(1) if k else '', diff=lv.group(1).strip() if lv else '',
                      xp=int(xp.group(1)) if xp else 0, name=os.path.basename(d), t=tt))
today = dt.datetime.now(KST).date()
streak, d = 0, today if days.get(today) else today - dt.timedelta(days=1)
while days.get(d): streak += 1; d -= dt.timedelta(days=1)
code = collections.Counter('/'.join(f.split('/')[:2]) for f in files)
# 배지와 같은 규칙: 문제마다 풀이 파일 수(언어별), 코드 없는 문제는 1
TOTAL, XP, TODAY_N = sum(max(code[d], 1) for d in first), sum(p['xp'] for p in probs), days.get(today, 0)
chs = list(dict.fromkeys(p['ch'] for p in probs))
cnt = collections.Counter(p['ch'] for p in probs)
cur = probs[-1]; cur_ch, cur_les, trail = cur['ch'], cur['les'], cur['trail']
ch_no = {c: i + 1 for i, c in enumerate(chs)}
les_probs = [p for p in probs if p['ch'] == cur_ch and p['les'] == cur_les]
ch_lessons = list(dict.fromkeys(p['les'] for p in probs if p['ch'] == cur_ch))
n_lessons = len({(p['ch'], p['les']) for p in probs})

# ── 그리기 ──
W, H = 854, 286
LAYOUT = os.environ.get('LAYOUT', 'cards')
TAB = {'flat': 'dashboard.codetree', 'markdown': 'README.md', 'terminal': 'dashboard.codetree', 'hero': 'dashboard.codetree', 'timeline': 'history.codetree'}
PIX = set(filter(None, os.environ.get('PIX', '').split(',')))
DF = {'0':['111','101','101','101','111'],'1':['010','110','010','010','111'],'2':['111','001','111','100','111'],'3':['111','001','111','001','111'],
 '4':['101','101','111','001','001'],'5':['111','100','111','001','111'],'6':['111','100','111','101','111'],'7':['111','001','001','001','001'],
 '8':['111','101','111','101','111'],'9':['111','101','111','001','111'],'C':['111','100','100','100','111'],'O':['111','101','101','101','111'],
 'D':['110','101','101','101','110'],'E':['111','100','111','100','111'],'T':['111','010','010','010','010'],'R':['110','101','110','101','101'],
 'X':['101','101','010','101','101'],'P':['111','101','111','100','100'],' ':['0','0','0','0','0']}
el = []
def a(x): el.append(x)
def r(x, y, w, h, cls, rx=0, ex=''): a(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" class="{cls}"{ex}/>')
def t(x, y, s, cls, an='start'): a(f'<text x="{x}" y="{y}" class="{cls}" text-anchor="{an}">{esc(s)}</text>')
def dot(st, x, y, p, cls):
    for ch in st:
        g = DF[ch]
        for j, row in enumerate(g):
            for i, b in enumerate(row):
                if b == '1': a(f'<rect x="{x + i * p:.1f}" y="{y + j * p:.1f}" width="{p - .3:.1f}" height="{p - .3:.1f}" rx="{p / 5:.1f}" class="{cls}"/>')
        x += (len(g[0]) + 1) * p
    return x
def px(rows, x, y, p, pal):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch in pal: a(f'<rect x="{x + i * p:.1f}" y="{y + j * p:.1f}" width="{p - .4:.1f}" height="{p - .4:.1f}" rx=".5" class="{pal[ch]}"/>')
SPROUT = [".a.b.", "aa.bb", "..s..", "..s.."]; SPAL = {'a': 'g1', 'b': 'g2', 's': 'g3'}
TREE = ["..aaa..", ".aabaa.", "aabbbaa", ".aabaa.", "...s...", "...s..."]
FOLDER = ["xx....", "xxxxxx", "xxxxxx", "xxxxxx"]
LOCK = [".ll.", "l..l", "llll", "llll"]

r(.5, .5, W - 1, H - 1, 'bg', 12, ' stroke-width="1"')
# 윈도우 제목 표시줄
r(1, 1, W - 2, 30, 'bar', 11); r(1, 16, W - 2, 15, 'bar')
px(TREE, 14, 7, 2.6, {'a': 'g1', 'b': 'g2', 's': 'g3'})
t(40, 20, '파일   편집   보기   실행', 'menu')
if 'title' in PIX: dot('CODETREE', W / 2 - 38, 10, 1.5, 'g2')
else: t(W / 2, 20, f'dashboard.codetree — {trail}', 'menu', 'middle')
# 사이드바 (탐색기)
SW = 214
r(1, 31, SW, H - 31 - 23, 'side')
a(f'<path d="M{SW + 1} 31V{H - 23}" class="ln"/>')
t(16, 50, '탐색기', 'cap')
t(16, 70, '▾', 'sub'); t(30, 70, f'{trail.lower().replace(" ", "")} · codetree', 'b')
y = 92
shown = chs[-3:]
if len(chs) > 3:
    done_n = sum(cnt[c] for c in chs[:-3])
    t(30, y, '▸', 'sub'); px(FOLDER, 42, y - 9, 2, {'x': 'g2'}); t(60, y, f'Ch 1–{len(chs) - 3} 완료', 'sub'); t(SW - 12, y, str(done_n), 'num', 'end'); y += 22
for c in shown:
    now = c == cur_ch
    if now: r(5, y - 15, SW - 9, 21, 'hl', 4)
    t(30, y, '▾' if now else '▸', 'sub'); px(FOLDER, 42, y - 9, 2, {'x': 'g2'})
    t(60, y, cut(f'Ch {ch_no[c]}. {c}', 15), 'b' if now else 'm'); t(SW - 12, y, str(cnt[c]), 'num', 'end'); y += 22
    if now:
        for les in ch_lessons[-3:]:
            px(SPROUT, 56, y - 10, 2.2, SPAL); t(72, y, cut(les, 14), 'm' if les == cur_les else 'sub'); y += 19
px(LOCK, 44, y - 9, 2, {'l': 'lk'}); t(60, y, f'Ch {len(chs) + 1}. 다음 챕터', 'sub')
if 'heat' in PIX:
    t(16, H - 44, '최근 14일', 'tiny')
    for k in range(14):
        d = today - dt.timedelta(days=13 - k); n = days.get(d, 0)
        lv = 0 if not n else 1 if n <= 2 else 2 if n <= 5 else 3
        r(76 + k * 9.4, H - 52, 8, 8, ['track', 'l1', 'l2', 'l3'][lv], 1.5)
# 탭
X = SW + 1
r(X, 31, W - X - 1, 30, 'tabs')
r(X, 31, 178, 30, 'bg'); r(X, 31, 178, 2, 'gr')
px(SPROUT, X + 12, 41, 2.2, SPAL); t(X + 30, 50, TAB.get(LAYOUT, 'dashboard.codetree'), 'tab'); t(X + 164, 50, '×', 'sub', 'middle')
a(f'<path d="M{X} 61H{W - 1}" class="ln"/>')
def cards():
    # 스탯 카드
    cx = X + 14; cw = (W - 14 - cx - 20) / 3
    def card(i, num, unit, small, icon=None, extra=None):
        x = cx + i * (cw + 10)
        r(x, 72, cw, 50, 'card', 0 if 'frame' in PIX else 6, ' stroke-width="1"')
        ox = x + 14
        if icon: r(x + 10, 81, 32, 32, 'hl', 0 if 'frame' in PIX else 16); px(icon, x + 19, 88, 3, SPAL); ox = x + 52
        if 'dot' in PIX:
            ex = dot(num, ox, 82, 2.6, 'txtf'); t(ex + 3, 95, unit, 'b')
        else: t(ox, 95, f'{num}{unit}', 'big')
        t(ox, 112, small, 'sub')
        if extra and 'gauge' in PIX: extra(x)
    def week(x):
        for k in range(7):
            d = today - dt.timedelta(days=6 - k); n = days.get(d, 0)
            lv = 0 if not n else 1 if n <= 2 else 2 if n <= 5 else 3
            r(x + cw - 92 + k * 11, 100, 9, 9, ['track', 'l1', 'l2', 'l3'][lv], 1.5)
        t(x + cw - 14, 92, '7일', 'tiny', 'end')
    def lessons_px(x):
        for k in range(min(n_lessons, 20)): r(x + cw - 94 + (k % 10) * 8, 92 + (k // 10) * 8, 6.5, 6.5, 'g2', 1)
    def lang_px(x):
        py = sum(1 for f in files if f.endswith('.py')); n = 10; k = round(py / max(1, len(files)) * n)
        for j in range(n): r(x + cw - 94 + j * 8, 100, 6.5, 9, 'g1' if j < k else 'g3', 1)
        t(x + cw - 94, 93, 'py', 'tiny'); t(x + cw - 14, 93, 'java', 'tiny', 'end')
    card(0, str(streak), '일 연속', f'오늘 +{TODAY_N}', SPROUT, week)
    card(1, str(XP), ' XP', f'{n_lessons}개 레슨' if 'gauge' in PIX else f'{trail} · {n_lessons}개 레슨', None, lessons_px)
    card(2, str(TOTAL), ' 풀이', f'{len(probs)}문제' if 'gauge' in PIX else f'{len(probs)}문제 · Python/Java', None, lang_px)
    # 지금 레슨 표
    ty = 134; tw = W - 14 - cx
    r(cx, ty, tw, 118, 'card', 0 if 'frame' in PIX else 6, f' stroke="{G}" stroke-width="1.5"')
    t(cx + 16, ty + 21, f'지금 레슨 · Ch {ch_no[cur_ch]}. {cur_ch}', 'sub')
    t(cx + 16, ty + 42, cut(cur_les, 24), 'h')
    kinds = [('개념', '개념'), ('챌린지', '챌린지'), ('테스트', '테스트')]
    done = sum(any(p['kind'] == k for p in les_probs) for k, _ in kinds)
    for i in range(3): r(cx + tw - 92 + i * 26, ty + 30, 22, 8, 'gr' if i < done else 'track', 2)
    t(cx + tw - 16, ty + 21, f'{done}/3', 'num', 'end')
    for i, (k, lab) in enumerate(kinds):
        ry = ty + 50 + i * 22
        a(f'<path d="M{cx + 12} {ry}H{cx + tw - 12}" class="ln"/>')
        hit = [p for p in les_probs if p['kind'] == k]
        t(cx + 16, ry + 16, lab, 'm')
        if hit:
            px(SPROUT, cx + 98, ry + 6, 2.2, SPAL); t(cx + 116, ry + 16, cut(hit[-1]['name'], 26), 'm')
            if hit[-1]['diff']: r(cx + tw - 62, ry + 4, 46, 16, 'chip', 4); t(cx + tw - 39, ry + 16, hit[-1]['diff'], 'chipt', 'middle')
        else: t(cx + 98, ry + 16, '— 다음 차례', 'sub')

KINDS = [('개념', '개념'), ('챌린지', '챌린지'), ('테스트', '테스트')]
langs = collections.defaultdict(set)
for f in files: langs['/'.join(f.split('/')[:2])].add('py' if f.endswith('.py') else 'java')
for d in first:
    for p in probs:
        if p['name'] == d.split('/')[1]: p['langs'] = sorted(langs[d], reverse=True)
x0, x1, top, bot = X + 22, W - 22, 61, H - 23
def kind_done(k): return [p for p in les_probs if p['kind'] == k]
ndone = sum(bool(kind_done(k)) for k, _ in KINDS)
def dots(x, y, rad=4.5):  # 레슨 진행 점 3개 (오른쪽 끝 기준)
    for i in range(3): a(f'<circle cx="{x - (2 - i) * 14}" cy="{y}" r="{rad}" class="{"g2" if i < ndone else "track"}"/>')

def flat():  # A. 박스 없는 숫자 줄 + 목록
    items = [(f'{streak}', '일 연속', f'오늘 +{TODAY_N}'), (f'{XP}', 'XP', f'{n_lessons}개 레슨'), (f'{TOTAL}', '풀이', f'{len(probs)}문제')]
    cw = (x1 - x0) / 3
    for i, (n, u, sub) in enumerate(items):
        x = x0 + i * cw
        if i: a(f'<path d="M{x - 14} 80V116" class="ln"/>')
        if i == 0: px(SPROUT, x, 84, 3.2, SPAL); x += 24
        a(f'<text x="{x}" y="104" class="hero2">{n}<tspan class="unit"> {u}</tspan></text>'); t(x, 120, sub, 'sub')
    a(f'<path d="M{x0} 138H{x1}" class="ln"/>')
    t(x0, 160, f'{trail}  ›  Ch {ch_no[cur_ch]}. {cur_ch}', 'sub'); t(x0, 184, cut(cur_les, 24), 'h'); dots(x1 - 4, 178); t(x1 - 48, 182, f'{ndone}/3', 'num', 'end')
    for i, (k, lab) in enumerate(KINDS):
        y = 210 + i * 18; hit = kind_done(k)
        a(f'<circle cx="{x0 + 4}" cy="{y - 4}" r="3.5" class="{"g2" if hit else "track"}"/>')
        t(x0 + 16, y, lab, 'b' if hit else 'sub')
        t(x0 + 80, y, cut(hit[-1]['name'], 30) if hit else '아직', 'm' if hit else 'sub')
        if hit and hit[-1]['diff']: t(x1, y, hit[-1]['diff'], 'gtxt', 'end')

def markdown():  # B. README 미리보기
    t(x0, 92, cut(cur_les, 24), 'h2'); t(x1, 92, f'{trail} / Ch {ch_no[cur_ch]}. {cur_ch}', 'sub', 'end')
    a(f'<path d="M{x0} 102H{x1}" class="ln"/>')
    r(x0, 114, 4, 30, 'g2', 2)
    a(f'<text x="{x0 + 16}" y="134" class="m">🌱 <tspan class="b">{streak}일 연속</tspan>   ·   오늘 +{TODAY_N}   ·   <tspan class="b">{XP} XP</tspan>   ·   {TOTAL} 풀이 · {len(probs)}문제</text>')
    t(x0, 172, '오늘의 체크리스트', 'h3')
    for i, (k, lab) in enumerate(KINDS):
        y = 196 + i * 21; hit = kind_done(k)
        r(x0 + 2, y - 11, 13, 13, 'g2' if hit else 'bg', 3, '' if hit else ' stroke-width="1.2"')
        if hit: a(f'<path d="M{x0 + 5} {y - 4.5}l3 3l5.5 -6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>')
        a(f'<text x="{x0 + 24}" y="{y}" class="{"m" if hit else "sub"}"><tspan class="b">{lab}</tspan>  {esc(hit[-1]["name"]) if hit else "아직 안 풀었어요"}{"  <tspan class=\"code\">" + hit[-1]["diff"] + "</tspan>" if hit and hit[-1]["diff"] else ""}</text>')

def terminal():  # C. PowerShell 터미널 패널
    t(x0, 92, f'{trail}  ›  Ch {ch_no[cur_ch]}. {cur_ch}', 'sub'); t(x0, 118, cut(cur_les, 24), 'h2'); dots(x1 - 4, 110, 5)
    py = 132
    r(X + 1, py, W - X - 2, bot - py, 'side'); a(f'<path d="M{X} {py}H{W - 1}" class="ln"/>')
    for i, nm in enumerate(['문제', '출력', '터미널']):
        t(x0 + i * 52, py + 20, nm, 'pt' if nm == '터미널' else 'tiny')
    r(x0 + 104, py + 25, 38, 2, 'g2')
    lines = [[('PS C:\\codetree> ', 'monos'), ('codetree status', 'mono')],
             [(f'✔ {streak}일 연속  ', 'gmono'), (f'오늘 +{TODAY_N} · {XP} XP · {TOTAL} 풀이', 'mono')]]
    for k, lab in KINDS:
        hit = kind_done(k)
        lines.append([(f'  {"✔" if hit else "·"} {lab:<4}', 'gmono' if hit else 'monos'), (f' {cut(hit[-1]["name"], 26)}' if hit else ' 아직', 'mono' if hit else 'monos')])
    lines.append([('PS C:\\codetree> ', 'monos')])
    for i, parts in enumerate(lines):
        y = py + 44 + i * 15
        a(f'<text x="{x0}" y="{y}">' + ''.join(f'<tspan class="{c}">{esc(s_)}</tspan>' for s_, c in parts) + '</text>')
    r(x0 + 122, py + 44 + 5 * 15 - 11, 7, 13, 'txtf blink')

def hero():  # D. 큰 숫자 하나
    a(f'<text x="{x0}" y="148" class="hero">{TOTAL}</text>')
    t(x0 + 4, 172, f'풀이 · {len(probs)}문제 · {XP} XP', 'sub')
    px(SPROUT, x0 + 4, 196, 3, SPAL); t(x0 + 26, 210, f'{streak}일 연속', 'b'); t(x0 + 100, 210, f'오늘 +{TODAY_N}', 'sub')
    mx = x0 + 300
    a(f'<path d="M{mx} 84V240" class="ln"/>')
    t(mx + 24, 100, '지금 레슨', 'sub'); t(mx + 24, 126, cut(cur_les, 20), 'h2'); t(mx + 24, 146, f'{trail} › Ch {ch_no[cur_ch]}. {cur_ch}', 'sub')
    w = x1 - mx - 24
    for i, (k, lab) in enumerate(KINDS):
        hit = kind_done(k); xx = mx + 24 + i * (w / 3)
        r(xx, 168, w / 3 - 6, 4, 'g2' if hit else 'track', 2)
        t(xx, 190, lab, 'b' if hit else 'sub'); t(xx, 208, cut(hit[-1]['name'], 10) if hit else '—', 'sub')

def timeline():  # E. 최근 풀이 기록
    t(x0, 86, '최근 풀이', 'cap'); t(x1, 86, f'🌱 {streak}일 연속 · 오늘 +{TODAY_N} · {XP} XP', 'sub', 'end')
    rec = probs[-6:][::-1]
    a(f'<path d="M{x0 + 4} 104V{104 + (len(rec) - 1) * 26}" class="ln" stroke-width="2"/>')
    for i, p in enumerate(rec):
        y = 104 + i * 26
        a(f'<circle cx="{x0 + 4}" cy="{y}" r="{5 if i == 0 else 3.5}" class="{"g2" if i == 0 else "g1"}"/>')
        t(x0 + 20, y + 4, p['t'].strftime('%m.%d %H:%M'), 'monos')
        t(x0 + 120, y + 4, cut(p['name'], 22), 'b' if i == 0 else 'm')
        t(x0 + 330, y + 4, f'{p["ch"]} · {p["les"]}', 'sub')
        xx = x1
        for lg in p.get('langs', []):
            t(xx, y + 4, lg, 'code', 'end'); xx -= 40

{'cards': cards, 'flat': flat, 'markdown': markdown, 'terminal': terminal, 'hero': hero, 'timeline': timeline}[LAYOUT]()
# 상태 표시줄
r(1, H - 23, W - 2, 22, 'gr', 11); r(1, H - 23, W - 2, 12, 'gr')
t(12, H - 8, f'✓ {TOTAL} passed    ⎇ main    Ch {ch_no[cur_ch]}. {cur_ch}', 'stb')
t(W - 12, H - 8, f'{streak}d streak  ·  {XP} XP  ·  UTF-8', 'sts', 'end')

F = "'Segoe UI','Malgun Gothic',-apple-system,sans-serif"; M = "Consolas,ui-monospace,'Malgun Gothic',monospace"
LIGHT = dict(bg='#ffffff', bar='#f3f3f3', side='#f8f8f8', tabs='#f3f3f3', card='#ffffff', hl='#dcf5e6', ln='#e1e4e8', txt='#1f2328', sub='#6e7781', menu='#57606a', track='#e5e7eb', chip='#ddf4ff', chipt='#0969da', g1='#40c463', g2='#2fb867', g3='#216e39', lk='#afb8c1')
DARK = dict(bg='#0d1117', bar='#010409', side='#161b22', tabs='#010409', card='#161b22', hl='#12301f', ln='#30363d', txt='#e6edf3', sub='#8b949e', menu='#8b949e', track='#30363d', chip='#0c2d6b', chipt='#79c0ff', g1='#3fca78', g2='#2fb867', g3='#26a641', lk='#484f58')
def css(c): return (f".bg{{fill:{c['bg']};stroke:{c['ln']}}}.bar{{fill:{c['bar']}}}.side{{fill:{c['side']}}}.tabs{{fill:{c['tabs']}}}.card{{fill:{c['card']};stroke:{c['ln']}}}"
    f".hl{{fill:{c['hl']}}}.ln{{stroke:{c['ln']};fill:none}}.track{{fill:{c['track']}}}.chip{{fill:{c['chip']}}}.g1{{fill:{c['g1']}}}.g2{{fill:{c['g2']}}}.g3{{fill:{c['g3']}}}.lk{{fill:{c['lk']}}}"
    f".ic{{stroke:{c['menu']};stroke-width:1.2}}.menu{{font:12px {F};fill:{c['menu']}}}.cap{{font:700 11px {F};fill:{c['sub']};letter-spacing:.5px}}"
    f".b{{font:700 12.5px {F};fill:{c['txt']}}}.m{{font:12.5px {F};fill:{c['txt']}}}.sub{{font:12px {F};fill:{c['sub']}}}.num{{font:700 12px {M};fill:{G}}}"
    f".txtf{{fill:{c['txt']}}}.hero{{font:300 64px {F};fill:{G};letter-spacing:-2px}}.hero2{{font:700 24px {F};fill:{c['txt']}}}.unit{{font:600 13px {F};fill:{c['sub']}}}.h2{{font:700 20px {F};fill:{c['txt']}}}.h3{{font:700 14px {F};fill:{c['txt']}}}.gtxt{{font:600 12px {F};fill:{G}}}.mono{{font:12.5px {M};fill:{c['txt']}}}.monos{{font:12.5px {M};fill:{c['sub']}}}.gmono{{font:700 12.5px {M};fill:{G}}}.code{{font:11.5px {M};fill:{c['sub']}}}.pt{{font:700 10px {M};fill:{c['txt']}}}.blink{{animation:bl 1s steps(2) infinite}}@keyframes bl{{50%{{opacity:0}}}}.tiny{{font:10px {M};fill:{c['sub']}}}.l1{{fill:#9be9a8}}.l2{{fill:#40c463}}.l3{{fill:#216e39}}.tab{{font:12px {M};fill:{c['txt']}}}.big{{font:700 16px {F};fill:{c['txt']}}}.h{{font:700 16px {F};fill:{c['txt']}}}.chipt{{font:600 11px {F};fill:{c['chipt']}}}")
BASE = f".gr{{fill:{G}}}.stb{{font:700 11.5px {M};fill:#fff}}.sts{{font:11.5px {M};fill:#ffffffe6}}text{{white-space:pre}}"
body = ''.join(el)
def stair(w, h, s=3, n=3):
    pts = []
    for k in range(n + 1): pts += [((n - k) * s, k * s), ((n - k) * s, (k + 1) * s)] if k < n else [(0, n * s)]
    tl = [(0, n * s)] + [(i * s, (n - i) * s) for i in range(n + 1)] if False else None
    q = []
    for i in range(n): q += [(i * s, (n - i) * s), ((i + 1) * s, (n - i) * s)]
    q += [(n * s, 0)]
    path = [(x, y) for x, y in q] + [(w - x, y) for x, y in reversed(q)] + [(w - x, h - y) for x, y in q] + [(x, h - y) for x, y in reversed(q)]
    return ' '.join(f'{x},{y}' for x, y in path)
def svg(style):
    if 'frame' in PIX:
        pts = stair(W, H)
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><style>{style}</style>'
                f'<defs><clipPath id="f"><polygon points="{pts}"/></clipPath></defs><g clip-path="url(#f)">{body}</g>'
                f'<polygon points="{pts}" fill="none" stroke="{G}" stroke-width="2"/></svg>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><style>{style}</style>{body}</svg>'
open(OUT, 'w', encoding='utf-8').write(svg(BASE + css(LIGHT) + '@media (prefers-color-scheme: dark){' + css(DARK) + '}'))
if os.environ.get('PREVIEW_DARK'): open(os.environ['PREVIEW_DARK'], 'w', encoding='utf-8').write(svg(BASE + css(DARK)))
print(f'{TOTAL} files, {len(probs)} problems, {XP} XP, streak {streak}, now {cur_ch}/{cur_les}')

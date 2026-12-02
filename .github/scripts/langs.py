# 내 공개 레포(포크 제외)의 언어별 코드 양을 합쳐 langs.svg 카드로 그림 — 외부 서버 없이 Actions에서 실행
import json, subprocess, sys
from html import escape

USER = sys.argv[1] if len(sys.argv) > 1 else 'asd031103-gif'
COLORS = {'Python': '#3572A5', 'JavaScript': '#f1e05a', 'TypeScript': '#3178c6', 'HTML': '#e34c26', 'CSS': '#663399',
          'Java': '#b07219', 'C': '#555555', 'C++': '#f34b7d', 'EJS': '#a91e50', 'Shell': '#89e051', 'PowerShell': '#012456'}


def gh(path):
    return json.loads(subprocess.check_output(['gh', 'api', '--paginate', path], text=True, encoding='utf-8'))


def card(totals):
    top = sorted(totals.items(), key=lambda kv: -kv[1])[:6]
    s = sum(v for _, v in top) or 1
    W, row = 340, 26
    H = 58 + row * ((len(top) + 1) // 2) + (0 if top else row)
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="Segoe UI,Helvetica,Arial,sans-serif">',
         '<text x="16" y="24" font-size="15" font-weight="600" fill="#39d353">Top Languages</text>',
         f'<clipPath id="r"><rect x="16" y="36" width="{W - 32}" height="8" rx="4"/></clipPath><g clip-path="url(#r)">']
    x = 16.0
    for name, v in top:
        w = (W - 32) * v / s
        o.append(f'<rect x="{x:.2f}" y="36" width="{w + 0.5:.2f}" height="8" fill="{COLORS.get(name, "#8b949e")}"/>')
        x += w
    o.append('</g>')
    for i, (name, v) in enumerate(top):
        cx, cy = 16 + (i % 2) * 160, 66 + (i // 2) * row
        o.append(f'<circle cx="{cx + 5}" cy="{cy - 4}" r="5" fill="{COLORS.get(name, "#8b949e")}"/>'
                 f'<text x="{cx + 16}" y="{cy}" font-size="12" fill="#8b949e">{escape(name)} {100 * v / s:.1f}%</text>')
    if not top:
        o.append('<text x="16" y="66" font-size="12" fill="#8b949e">No code yet</text>')
    return ''.join(o) + '</svg>'


if __name__ == '__main__':
    totals = {}
    for r in gh(f'users/{USER}/repos?type=owner&per_page=100'):
        if r['fork'] or r['private']:
            continue
        for k, v in gh(f'repos/{USER}/{r["name"]}/languages').items():
            totals[k] = totals.get(k, 0) + v
    assert '50.0%' in card({'A': 1, 'B': 1}) and 'No code yet' in card({})  # self-check
    open('langs.svg', 'w', encoding='utf-8').write(card(totals))
    print(totals)

#!/usr/bin/env python3
"""
메인 페이지(index.html)의 게임 목록을 docs/tools/catalog.json 으로 다시 만듭니다.
- index.html 안의 <!-- GAMES:START --> ~ <!-- GAMES:END --> 사이와
  /* NAMES:START */ ~ /* NAMES:END */ 사이만 바꿉니다. 나머지는 손대지 않습니다.
- 사용법: python3 docs/tools/build_hub.py
"""
import json, os, html

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CAT = json.load(open(os.path.join(os.path.dirname(__file__), 'catalog.json'), encoding='utf-8'))
ORDER = ['액션', '원탭', '퍼즐', '보드·카드', '두뇌']
e = html.escape


def art(g, alt):
    """메인 카드 그림: 작은 webp 썸네일(make_thumbs.py)이 있으면 그것을, 없으면 원래 jpg"""
    gid = g['id']
    jpg = f'<img src="assets/{gid}-card.jpg" alt="{alt}" loading="lazy" decoding="async" width="1200" height="750">'
    if os.path.exists(os.path.join(ROOT, 'assets', 'thumbs', gid + '.webp')):
        return f'<picture><source type="image/webp" srcset="assets/thumbs/{gid}.webp">{jpg}</picture>'
    return jpg


# 맞는 기기 표시: catalog.json 의 dev 값. mobile 세로 화면만 있음 / pad 휴대폰에서는 작고 답답함 / all 모두 잘 맞음
DEV = {
    'mobile': ('모바일', '모바일 휴대폰', '<rect x="7" y="2.5" width="10" height="19" rx="2.4"/>'),
    'pad': ('패드·테슬라', '패드 태블릿 테슬라', '<rect x="2.5" y="5" width="19" height="14" rx="2.4"/>'),
    'all': ('모든 기기', '모바일 휴대폰 패드 태블릿 테슬라', '<rect x="2" y="4" width="14" height="11" rx="2"/><rect x="14.5" y="9" width="7.5" height="12" rx="1.8" fill="#0a0d18"/>'),
}


def device(g):
    name, _, icon = DEV[g['dev']]
    return f'<span class="gc-dev" title="{name}에 잘 맞아요"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">{icon}</svg>{name}</span>'


def card(i, g):
    tags = ''.join(f'<li>{e(t)}</li>' for t in g['tags'])
    new = '<span class="gc-new">NEW</span>' if g.get('new') else ''
    alt = e(g['name'] + ' 게임 화면')
    # 한 화면 2인 모드가 있는 게임: 제목 옆 '2인' 배지 + 검색어('2인', '둘이서')에도 걸리게
    duo = '<span class="gc-duo" title="한 화면에서 둘이 함께 플레이">2인</span>' if g.get('duo') else ''
    q = g['name'] + ' ' + g['kgenre'] + ' ' + ' '.join(g['tags']) + (' 2인 둘이서 2인용' if g.get('duo') else '') + ' ' + DEV[g['dev']][1]
    return f'''        <article class="gc" data-cat="{g['cat']}" data-q="{e(q)}" style="--c:{g['accent']};--cr:{g['rgb']}">
          <a class="cover" href="{g['id']}/" aria-label="{e(g['name'])} 플레이"></a>
          <div class="gc-top"><div class="gc-best"><span>BEST</span><b data-key="neowa_hub_{g['id']}_high">0</b></div><span class="gc-badges">{new}</span></div>
          <div class="gc-art"><span class="gc-no">{i + 1:02d}</span>{device(g)}{art(g, alt)}</div>
          <div class="gc-body">
            <p class="gc-genre">{e(g['genre'])}</p>
            <h3>{e(g['name'])}{duo}</h3>
            <p>{e(g['desc'])}</p>
            <ul class="tags">{tags}</ul>
          </div>
        </article>'''


def build():
    n = len(CAT)
    counts = {c: sum(1 for g in CAT if g['cat'] == c) for c in ORDER}
    btns = [f'<button class="on" data-f="all" role="tab" aria-selected="true">전체 <b>{n}</b></button>']
    for c in ORDER:
        if counts[c]:
            btns.append(f'<button data-f="{c}" role="tab" aria-selected="false">{c} <b>{counts[c]}</b></button>')
    block = f'''<!-- GAMES:START (docs/tools/build_hub.py 가 자동 생성. 직접 고치지 마세요) -->
      <div class="sec-head">
        <div><p class="eyebrow">ARCADE · {n} GAMES</p><h2>오늘은 뭘 할까요?</h2></div>
      </div>
      <div class="hub-grid">
      <div class="games-col">
      <p class="empty" id="emptyMsg" hidden>찾는 게임이 없어요. 다른 말로 찾아보세요.</p>
      <div class="games">
{chr(10).join(card(i, g) for i, g in enumerate(CAT))}
      </div>
      </div>
      <aside class="hub-side" aria-label="게임 찾기 도구">
        <label class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="gameSearch" type="search" placeholder="게임 찾기 (예: 퍼즐, 원탭)" aria-label="게임 찾기"></label>
        <button class="rand" id="randBtn" type="button" aria-label="아무 게임이나 시작"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg><span>아무거나</span></button>
        <div class="side-sort" role="group" aria-label="정렬">
          <button class="on" data-sort="default" aria-pressed="true">기본순</button><button data-sort="new" aria-pressed="false">최신순</button>
        </div>
        <div class="side-card">
          <h3>종류</h3>
          <div class="filters" role="tablist" aria-label="게임 종류">
            {"".join(btns)}
          </div>
        </div>
        <div class="side-card">
          <h3>내 플레이</h3>
          <div class="side-prog"><div class="side-prog-top"><span>플레이 완료</span><b id="playedText">0 / {n}</b></div><div class="side-prog-bar"><i id="playedBar"></i></div></div>
        </div>
      </aside>
      </div>
      <!-- GAMES:END -->'''
    names = '/* NAMES:START */ var NAMES = ' + json.dumps({g['id']: g['name'] for g in CAT}, ensure_ascii=False) + '; /* NAMES:END */'
    p = os.path.join(ROOT, 'index.html')
    s = open(p, encoding='utf-8').read()
    a, b = s.index('<!-- GAMES:START'), s.index('<!-- GAMES:END -->') + len('<!-- GAMES:END -->')
    s = s[:a] + block + s[b:]
    a, b = s.index('/* NAMES:START */'), s.index('/* NAMES:END */') + len('/* NAMES:END */')
    s = s[:a] + names + s[b:]
    # NEWS 한 줄: 새 게임(new:true)이 있으면 그 이름, 없으면 가장 최근 3개
    news_games = [g for g in CAT if g.get('new')] or CAT[-3:]
    news = '<!-- NEWS:START (docs/tools/build_hub.py 가 자동 생성) -->\n    <p class="news-line"><span class="news-tag">NEWS</span><span>최근 추가: ' + ' · '.join(f'<b>{e(g["name"])}</b>' for g in news_games) + '</span><a href="#games">목록 보기 →</a></p>\n    <!-- NEWS:END -->'
    a, b = s.index('<!-- NEWS:START'), s.index('<!-- NEWS:END -->') + len('<!-- NEWS:END -->')
    s = s[:a] + news + s[b:]
    # 푸터 전체 게임 목록
    foot = '<!-- FOOTGAMES:START (docs/tools/build_hub.py 가 자동 생성) -->\n      ' + '\n      '.join(f'<a href="{g["id"]}/">{e(g["name"])}</a>' for g in CAT) + '\n      <!-- FOOTGAMES:END -->'
    a, b = s.index('<!-- FOOTGAMES:START'), s.index('<!-- FOOTGAMES:END -->') + len('<!-- FOOTGAMES:END -->')
    s = s[:a] + foot + s[b:]
    open(p, 'w', encoding='utf-8').write(s)
    print(f'메인 갱신: 게임 {n}개', counts)
    # 랭킹 페이지가 쓰는 게임 목록
    games = [{'id': g['id'], 'name': g['name'], 'cat': g['cat'], 'accent': g['accent']} for g in CAT]
    open(os.path.join(ROOT, 'assets', 'arcade', 'games.js'), 'w', encoding='utf-8').write(
        '/* docs/tools/build_hub.py 가 자동 생성 */\nwindow.NEOWA_GAMES = ' + json.dumps(games, ensure_ascii=False) + ';\n')
    # 랭킹 서버(Supabase) 설정 SQL: 게임별 점수 상한 포함
    tpl = open(os.path.join(ROOT, 'docs', 'ranking', 'schema.sql'), encoding='utf-8').read()
    rows = ',\n'.join(f"  ('{g['id']}', {int(g.get('maxScore', 10000000))})" for g in CAT)
    sql = tpl.replace('-- @LIMITS@', rows)
    open(os.path.join(ROOT, 'docs', 'ranking', 'supabase.sql'), 'w', encoding='utf-8').write(sql)
    print('랭킹 SQL 갱신: docs/ranking/supabase.sql')


if __name__ == '__main__':
    build()

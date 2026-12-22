"""Refresh the app's BBM rankings (FPBBMD) and rest-of-season projection (FPPROJ.ros) in every app page.

usage: python3 tools/app_refresh.py BBM_APP_JSON ANALYST_NOTES_JSON [REPO_ROOT]

BBM_APP_JSON (pulled in Chrome from basketballmonster.com, DURANT H2H, standard 9-cat, no punts, All Players):
  {"pulled": iso, "win": {"season_Total": {"range":[a,b], "rows":[...]}, "season_PerGame":..., "l1w_Total", "l1w_PerGame",
   "l2w_*", "l1m_*"}, "ros": {"tot":[...], "pg":[...]}}
  each row: {rk, v, n, t, pos, g, m, cs:[pts,3pm,reb,ast,stl,blk,fg%,ft%,to] (per game)}
ANALYST_NOTES_JSON: HoopsDesk_notes/analyst_notes.json {name:{id,team,notes:{YYYY-MM-DD:text}}}
Only the FPBBMD object and the "ros" part of FPPROJ are replaced; no app code changes.
"""
import json, sys, re, glob, os, unicodedata, datetime as dt

src = json.load(open(sys.argv[1]))
notes = json.load(open(sys.argv[2]))
root = sys.argv[3] if len(sys.argv) > 3 else '.'

def norm(n):
    s = unicodedata.normalize('NFD', str(n or '').lower())
    s = ''.join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r'\b(jr|sr|ii|iii|iv)\b\.?', '', s)
    s = re.sub(r'[^a-z ]', '', s)
    return re.sub(r'\s+', ' ', s).strip()

def fmt(d):  # 2026-12-13 -> Dec 13
    x = dt.date.fromisoformat(d)
    return x.strftime('%b ') + str(x.day)

W = src['win']
for k in ['season_Total', 'season_PerGame', 'l1w_Total', 'l1w_PerGame', 'l2w_Total', 'l2w_PerGame', 'l1m_Total', 'l1m_PerGame']:
    assert k in W and len(W[k]['rows']) > 300, ('missing or thin window', k)
pulled = dt.datetime.fromisoformat(src['pulled'].replace('Z', '+00:00')).astimezone(dt.timezone(dt.timedelta(hours=-5)))

def find_obj(s, start):
    depth = 0; ins = False; esc = False
    for i in range(start, len(s)):
        c = s[i]
        if ins:
            if esc: esc = False
            elif c == '\\': esc = True
            elif c == '"': ins = False
            continue
        if c == '"': ins = True
        elif c == '{': depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0: return i + 1
    raise ValueError('unbalanced')

# old data, to keep contract status / tag scope fields
sample = open(os.path.join(root, 'l/aq.html')).read()
i = sample.find('window.FPBBMD=') + len('window.FPBBMD=')
old = json.loads(sample[i:find_obj(sample, i)])
oldp = {norm(k): v for k, v in old.get('p', {}).items()}

seasonT = W['season_Total']['rows']; seasonP = {r['n']: r for r in W['season_PerGame']['rows']}
posrank = {}; cnt = {'G': 0, 'F': 0, 'C': 0}
for r in seasonT:
    f = (r['pos'] or 'SF').split()[0]
    g = 'C' if f == 'C' else 'G' if f in ('PG', 'SG') else 'F'
    cnt[g] += 1; posrank[r['n']] = f'{g} #{cnt[g]}'

P = {}
for r in seasonT:
    o = oldp.get(norm(r['n']), {})
    nn = notes.get(r['n'], {}).get('notes', {})
    last = max(nn) if nn else None
    note = re.sub(r'\s*\(\d+/\d+/\d+\)\s*$', '', nn[last]).strip() if last else None
    at = int(dt.datetime.fromisoformat(last).replace(hour=12, tzinfo=dt.timezone.utc).timestamp() * 1000) if last else None
    # keep the old tag only if it belongs to the same latest note date
    tag = None
    if o.get('tag') and o.get('at') and last:
        if dt.datetime.fromtimestamp(o["at"] / 1000, dt.timezone.utc).date().isoformat() == last: tag = o['tag']
    P[r['n']] = {"sc": o.get('sc', ''), "t": r['t'], "rk": r['rk'], "v": r['v'], "st": o.get('st'), "inj": None,
                 "g": r['g'], "mpg": r['m'], "cs": r['cs'], "pos": '/'.join((r['pos'] or '').split()), "pr": posrank[r['n']],
                 "rkpg": seasonP.get(r['n'], {}).get('rk'), "a": "Josh" if note else None, "at": at, "note": note,
                 "tag": tag, "tsc": o.get('tsc')}

ranges = {}
for k, lab in [('l1w', 'last week'), ('l2w', 'last 2 weeks'), ('l1m', 'last month')]:
    a, b = W[k + '_Total']['range']
    ranges[k] = {norm(r['n']): str(r['rk']) for r in W[k + '_PerGame']['rows']}
    ranges[k + '_tot'] = {norm(r['n']): str(r['rk']) for r in W[k + '_Total']['rows']}
    ranges[k + '_g'] = {norm(r['n']): str(r['g']) for r in W[k + '_Total']['rows']}
    ranges[k + '_label'] = f'{fmt(a)}–{fmt(b)}'
sa, sb = W['season_Total']['range']
BBMD = {"asof": f"{fmt(pulled.date().isoformat())} {pulled.strftime('%-I:%M %p')}", "range": f"Full season ({fmt(sa)}–{fmt(sb)})",
        "method": "BBM DURANT H2H, standard 9-cat, no punts", "p": P, "ranges": ranges}

ros = None
if src.get('ros') and len(src['ros'].get('tot', [])) > 300:
    rp = {r['n']: r['rk'] for r in src['ros']['pg']}
    K = ['PTS', '3PM', 'REB', 'AST', 'STL', 'BLK', 'FG%', 'FT%', 'TO']
    ros = {"asof": pulled.date().isoformat(), "method": "BBM Josh projections, DURANT H2H", "p": {
        r['n']: {**{k: r['cs'][j] for j, k in enumerate(K)}, "g": r['g'], "rk": rp.get(r['n']), "rkt": r['rk']} for r in src['ros']['tot']}}

blob = json.dumps(BBMD, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
changed = []
for p in sorted(glob.glob(os.path.join(root, '*.html')) + glob.glob(os.path.join(root, 'l', '*.html'))):
    s = open(p).read()
    if 'window.FPBBMD={' not in s: continue
    i = s.find('window.FPBBMD=') + len('window.FPBBMD=')
    s = s[:i] + blob + s[find_obj(s, i):]
    if ros and 'window.FPPROJ={' in s:
        j = s.find('window.FPPROJ=') + len('window.FPPROJ=')
        e = find_obj(s, j)
        proj = json.loads(s[j:e]); proj['ros'] = ros
        s = s[:j] + json.dumps(proj, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + s[e:]
    open(p, 'w').write(s); changed.append(os.path.relpath(p, root))
b = P.get('Christian Braun', {})
print('players', len(P), 'asof', BBMD['asof'], 'pages', len(changed), changed)
print('check Braun season', b.get('rk'), 'pg', b.get('rkpg'), 'l1w', ranges['l1w_tot'].get('christian braun'), 'ros', ros and ros['p'].get('Christian Braun', {}).get('rkt'))

# pool.json for the ESPN-style Team/Players pages (espnx.js): per-game rows per window + ESPN ids kept from the last pool.
try:
    import unicodedata, re as _re
    _src = json.load(open(sys.argv[1]))
    def _nm(s):
        s = unicodedata.normalize('NFD', s.lower()); s = _re.sub(r'[^a-z]', '', s); return _re.sub(r'(jr|sr|iii|ii|iv)$', '', s)
    _pp = os.path.join(root, 'pool.json')
    _ids = {}
    if os.path.exists(_pp):
        for _p in json.load(open(_pp)).get('p', []):
            if _p.get('id'): _ids[_nm(_p['n'])] = _p['id']
    _P = {}
    for _key, _lab in [('season_PerGame', 's'), ('l1w_PerGame', 'l7'), ('l2w_PerGame', 'l14'), ('l1m_PerGame', 'l30')]:
        for _r in _src['win'].get(_key, {}).get('rows', []):
            _e = _P.setdefault(_r['n'], {'n': _r['n'], 't': _r['t'], 'pos': _r['pos'], 'id': _ids.get(_nm(_r['n']))})
            _e[_lab] = [_r['rk'], _r['g'], _r['m']] + _r['cs']
    for _r in (_src.get('ros') or {}).get('pg', []):
        if _r['n'] in _P: _P[_r['n']]['ros'] = [_r['rk'], _r['g'], _r['m']] + _r['cs']
    json.dump({'asof': _src.get('pulled'), 'cols': ['rk','g','min','PTS','3PM','REB','AST','STL','BLK','FG%','FT%','TO'], 'p': list(_P.values())}, open(_pp, 'w'), separators=(',', ':'))
    print('pool.json', len(_P), 'with ids', sum(1 for v in _P.values() if v['id']))
except Exception as _e:
    print('pool.json skipped:', _e)

#!/usr/bin/env python3
"""Assert conservation of records across all analytical views."""
import json
from pathlib import Path
p=Path(__file__).resolve().parents[1]
d=json.loads((p/'data/aita.json').read_text())
v=['NTA','YTA','ESH','NAH']; total=lambda c:sum(c.get(k,0) for k in v)
assert total(d['counts'])==d['meta']['validPosts']
assert d['meta']['sourceRows']==d['meta']['validPosts']+sum(d['meta']['excluded'].values())
for key in v:
 assert sum(t['counts'].get(key,0) for t in d['topics'])==d['counts'][key], ('topic conservation',key)
 assert sum(d['scores'][key])==d['counts'][key], ('score conservation',key)
 assert sum(a['counts'].get(key,0) for a in d['ages'])==sum(c.get(key,0) for ages in d['ageTopics'].values() for c in ages.values()), ('age topic conservation',key)
assert sum(total(a['counts']) for a in d['ages'])==d['meta']['agePosts']
assert len(d['sample'])==d['meta']['sampleSize']
assert all(13<=a['age']<=85 for a in d['ages'])
assert all(w['n']==total(w['counts']) and abs(w['faultRate']-(w['counts']['YTA']+w['counts']['ESH'])/w['n'])<.0001 for w in d['words'])
assert len(set(c['id'] for c in d['cases']))==len(d['cases'])>=3
assert all(c['verdict'] in v and c['text'] for c in d['cases'])
print('PASS: record totals, verdicts, topics, scores, age subsets, word counts, and case records are internally consistent.')

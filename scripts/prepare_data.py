#!/usr/bin/env python3
"""Rebuild the small, anonymous browser dataset using only Python's standard library."""
import argparse, csv, hashlib, json, re, random, collections, datetime
from pathlib import Path
csv.field_size_limit(10_000_000)
ROOT = Path(__file__).resolve().parents[1]
VERDICTS = ['NTA', 'YTA', 'ESH', 'NAH']
TOPICS = {
 'In-laws': r'\b(?:in[ -]laws?|mother[ -]in[ -]law|father[ -]in[ -]law|mil|fil)\b',
 'Roommates': r'\b(?:roommates?|housemates?|flatmates?)\b',
 'Weddings': r'\b(?:weddings?|brides?|grooms?|bridesmaids?)\b',
 'Work': r'\b(?:coworkers?|co-workers?|boss|workplace|colleagues?)\b',
 'Money': r'\b(?:money|rent|loan|debt|paying|bills?)\b',
 'Parenting': r'\b(?:my (?:son|daughter|child|kids?)|parenting)\b',
 'Parents': r'\b(?:my (?:mom|dad|mother|father|parents))\b',
 'Partners': r'\b(?:boyfriend|girlfriend|husband|wife|partner)\b',
 'Siblings': r'\b(?:brother|sister|sibling)\b',
 'Friends': r'\b(?:friends?|friendship)\b',
 'Neighbors': r'\b(?:neighbors?|neighbours?)\b',
}
PATTERNS = [(k,re.compile(v,re.I)) for k,v in TOPICS.items()]
# First-person markers only. No arbitrary ages belonging to other people.
AGE = re.compile(r'\bi\s*(?:am\s*)?[\[(]\s*(\d{2})\s*[, /-]?\s*(?:[fm]|female|male)\s*[\])]|\bi\s*(?:am|\'m|’m)\s+(\d{2})\s*(?:years? old|[fm]\b)',re.I)
STOP = set('the and that this with have for was but not you are she her his him they them had just like about would what when from been were their your said some can all out one because really want there how did get more now dont didnt does its also then only even much time very could being think know still into than got has who which our after make other going told im ive hes shes aita wibta edit update deleted removed'.split())
def main():
 ap=argparse.ArgumentParser(); ap.add_argument('csv_path'); args=ap.parse_args()
 counts=collections.Counter(); topics={k:collections.Counter() for k in [*TOPICS,'Other']}; ages={}; scores={v:[0]*6 for v in VERDICTS}; words={v:collections.Counter() for v in VERDICTS}
 rows=0; valid=0; excluded=collections.Counter(); sample=[]; rng=random.Random(478); age_n=0; age_topics={}; cases=[]; seen=set(); target_ids={'8u5i48','9pmu6u','a0edyl','a4egj1','8m7rr9','9o81rm'}
 with open(args.csv_path,newline='',encoding='utf-8') as f:
  reader=csv.DictReader(f)
  for row in reader:
   rows+=1; v=row.get('verdict','').strip().upper(); ident=row.get('id','')
   if v not in VERDICTS: excluded['invalid_verdict']+=1; continue
   if ident in seen: excluded['duplicate_id']+=1; continue
   seen.add(ident)
   title=row.get('title','').strip(); body=row.get('text','').strip()
   if not body or body.lower() in ('[removed]','[deleted]'): excluded['missing_text']+=1; continue
   valid+=1; counts[v]+=1; text=(title+' '+body).lower()
   # Exactly one category: most distinct keyword hits; ties use declared priority.
   matches=[(len(set(p.findall(text))),-i,k) for i,(k,p) in enumerate(PATTERNS)]
   best=max(matches); topic=best[2] if best[0] else 'Other'; topics[topic][v]+=1
   try: score=max(0,int(float(row.get('score',0))))
   except ValueError: score=0
   bucket=next((i for i,b in enumerate([10,100,1000,10000,50000]) if score<b),5); scores[v][bucket]+=1
   tokens=set(re.findall(r'\b[a-z]{4,}\b',text))-STOP
   words[v].update(tokens)
   match=AGE.search(body[:1400]); age=int(next(g for g in match.groups() if g)) if match else None
   if age and 13<=age<=85:
    ages.setdefault(age,collections.Counter())[v]+=1; age_n+=1
    age_topics.setdefault(topic,{}).setdefault(age,collections.Counter())[v]+=1
    dot={'age':age,'verdict':v,'topic':topic}
    if len(sample)<1600: sample.append(dot)
    else:
     j=rng.randrange(age_n)
     if j<1600: sample[j]=dot
   if ident in target_ids:
    cases.append({'id':ident,'title':title,'text':body,'verdict':v,'topic':topic,'score':score})
   if rows%50000==0: print(f'Processed {rows:,} rows',flush=True)
 total_words=collections.Counter()
 for c in words.values(): total_words.update(c)
 candidates=[w for w,c in total_words.items() if c>=250 and w not in {'asshole','assholes','wouldnt','should','someone','something','people','reddit','throwaway','anyone','anything','everyone','myself','myself','things','thing','years','year','since','before','always','never','first','back','over','same','both','most','these','those','them','they','will','went','through','while','where','here','such','well','right','left','sure','need','feel','felt','take','took','said','says','saying','told','asked','asking','tells','told','able','away','each','every','ever','else','last','next','made','many','more','less','very','good','doesnt','isnt','arent','cant','wont','havent','wasnt','werent','isn','don','didn','doesn','couldnt','shouldnt','wanted','wants','getting','having','doing','making'}]
 word_data=[]
 for w in candidates:
  n=total_words[w]; fault=words['YTA'][w]+words['ESH'][w]
  word_data.append({'word':w,'n':n,'faultRate':round(fault/n,4),'counts':{v:words[v][w] for v in VERDICTS}})
 word_data.sort(key=lambda x:(-x['faultRate'],-x['n'],x['word']))
 digest=hashlib.sha256()
 with open(args.csv_path,'rb') as source:
  for chunk in iter(lambda:source.read(1024*1024),b''): digest.update(chunk)
 data={'meta':{'source':'OsamaBsher/AITA-Reddit-Dataset','url':'https://huggingface.co/datasets/OsamaBsher/AITA-Reddit-Dataset','sourceFile':'cleaned_dataset.csv','downloaded':'2026-11-14','sha256':digest.hexdigest(),'sourceRows':rows,'validPosts':valid,'agePosts':age_n,'excluded':dict(excluded),'sampleSize':len(sample),'seed':478},'counts':dict(counts),'topics':[{ 'name':k,'counts':dict(c)} for k,c in topics.items()],'ages':[{'age':a,'counts':dict(c)} for a,c in sorted(ages.items())],'ageTopics':age_topics,'sample':sample,'scores':scores,'scoreBins':['0–9','10–99','100–999','1k–9.9k','10k–49.9k','50k+'],'words':word_data,'cases':cases}
 (ROOT/'data'/'aita.json').write_text(json.dumps(data,separators=(',',':')),encoding='utf-8')
 print(json.dumps(data['meta'],indent=2));print('Verdicts:',counts);print('Cases:',[(c['id'],len(c['text'])) for c in cases])
if __name__=='__main__': main()

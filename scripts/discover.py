"""Discover Crossref candidates. Never overwrite curated summaries."""
import json, pathlib, urllib.request, urllib.parse, datetime, hashlib, time
ROOT=pathlib.Path(__file__).resolve().parents[1]/'dist'
def publication_date(work):
    for key in ['published-online','published','published-print']:
        parts=work.get(key,{}).get('date-parts',[[]])[0]
        try:
            if parts:return datetime.date(parts[0],parts[1] if len(parts)>1 else 1,parts[2] if len(parts)>2 else 1)
        except (ValueError,TypeError):continue
    return None

QUERIES = {
    '资源纽带':'water energy food nexus',
    '粮食与气候':'climate change food security',
    '灌溉与地下水':'irrigation groundwater agricultural water',
    '能源与农业':'renewable energy agriculture irrigation',
    '足迹与贸易':'virtual water trade footprint input output',
    '政策评估':'agricultural policy difference in differences water',
    '模型与优化':'water energy food multi objective optimization',
    '气候与产量':'climate adaptation crop yield panel',
}
ROWS=60

def relevant_title(title):
    t=title.casefold()
    if 'nexus' in t and any(w in t for w in ['water','energy','food','climate','carbon','ecosystem','biodiversity','resource','land']):return True
    if any(w in t for w in ['climate','warming','drought']) and any(w in t for w in ['crop','agri','food','water']):return True
    if any(w in t for w in ['irrigation','groundwater','water footprint','virtual water','water scarcity','water pricing','water use efficiency']) and any(w in t for w in ['crop','agri','farm','trade','energy','food','policy','irrigation','yield','carbon']):return True
    if any(w in t for w in ['renewable energy','solar','electricity','energy transition']) and any(w in t for w in ['agri','irrigation','food','water']):return True
    return 'food security' in t or 'agrifood' in t or 'agri-food' in t

def screen(curated, candidates):
    """Filter exact identifiers, flag possible title collisions for review."""
    def key(x):
        return x['url'].casefold().rstrip('/').split('doi.org/')[-1]
    def title(x):
        return ''.join(c for c in x['title'].casefold() if c.isalnum())
    known = {key(x) for x in curated}
    titles = {title(x) for x in curated}
    kept = []
    for x in candidates:
        if key(x) in known:
            continue
        known.add(key(x))
        label = title(x)
        x['reviewQueue'] = ('题名重复需复核' if label in titles else
                            '优先核验' if x.get('journalPriority') or
                            ('nexus' in label and 'water' in label) else '常规核验')
        titles.add(label)
        kept.append(x)
    return kept

def run():
    import os,sys
    if sys.platform=='darwin' and pathlib.Path('/etc/ssl/cert.pem').exists():
        os.environ.setdefault('SSL_CERT_FILE','/etc/ssl/cert.pem')
    curated=json.loads((ROOT/'catalog.json').read_text())
    candidates=json.loads((ROOT/'candidates.json').read_text())
    known={x['url'].lower().rstrip('/') for x in curated+candidates}
    today=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).date()
    since_date=today-datetime.timedelta(days=45)
    errors=[]
    journal_config=json.loads((ROOT.parent/'config/journals.json').read_text())
    priority={name.casefold() for name in journal_config['priority']}
    fetched=0
    previous={x['url'].casefold() for x in candidates}
    # Supplement recent results with one rotating historical search each day.
    day=(today-datetime.date(2026,12,22)).days
    year=2025-day%26  # Balanced retrospective cycle covering 2000-2025
    history=list(QUERIES.values())[(day+day//26)%len(QUERIES)]
    batches=[(topic,q,since_date,today) for topic,q in QUERIES.items()]
    batches.append(('历年回溯',history,datetime.date(year,1,1),datetime.date(year,12,31)))
    for topic,query,start,end in batches:
        params=urllib.parse.urlencode({'query.title':query,'filter':'from-pub-date:'+start.isoformat()+',until-pub-date:'+end.isoformat()+',type:journal-article','sort':'relevance','rows':ROWS,'select':'DOI,title,container-title,published,published-print,published-online'})
        try:
            req=urllib.request.Request('https://api.crossref.org/works?'+params,headers={'User-Agent':'FrankNexusLibrary/1.0 (research catalog discovery)'})
            with urllib.request.urlopen(req, timeout=25) as r: works=json.load(r)['message']['items']
            fetched+=len(works)
            print(topic,len(works),flush=True)
            for w in works:
                doi=w.get('DOI'); title=' '.join(w.get('title',[]))
                published=publication_date(w)
                if not doi or not title or not relevant_title(title) or published is None or not start<=published<=end: continue
                url='https://doi.org/'+doi
                if url.lower().rstrip('/') in known: continue
                known.add(url.lower().rstrip('/'))
                candidates.append({'batch':topic,'journalPriority':any(t.casefold() in priority for t in w.get('container-title',[])),'id':'A'+hashlib.sha256(doi.encode()).hexdigest()[:12],'title':title,'url':url,'journal':'; '.join(w.get('container-title',[])),'year':published.year,'publishedDate':published.isoformat(),'discovered':today.isoformat(),'status':'Crossref检索候选·待相关性与官网核验'})
            time.sleep(1)
        except Exception as exc:
            print(topic,exc,flush=True)
            errors.append(topic+': '+type(exc).__name__)
    candidates.sort(key=lambda x:(x.get('discovered',''),x.get('journalPriority',False)),reverse=True)
    candidates=screen(curated,candidates)
    (ROOT/'candidates.json').write_text(json.dumps(candidates,ensure_ascii=False,indent=2)+'\n')
    (ROOT/'discovery-status.json').write_text(json.dumps({'lastAttempt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'errors':errors,'candidateCount':len(candidates),'fetched':fetched,'added':sum(x['url'].casefold() not in previous for x in candidates),'historyYear':year,'batches':len(batches)},ensure_ascii=False,indent=2)+'\n')
    if not fetched and errors: raise SystemExit('\n'.join(errors))
if __name__=='__main__':run()

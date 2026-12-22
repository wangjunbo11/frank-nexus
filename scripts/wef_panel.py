"""Build a local WDI pilot. Run with --refresh to refresh cached API responses."""
import csv, json, pathlib, subprocess, sys, itertools
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parents[1] / '.local' / 'wef-pilot'
CODES = {'ER.H2O.FWAG.ZS':'agricultural_withdrawal_pct',
         'EG.ELC.RNEW.ZS':'renewable_electricity_pct',
         'AG.YLD.CREL.KG':'cereal_kg_per_ha'}
COUNTRIES = ('CHN','IND','USA')
YEARS = range(2010,2024)

def download(code):
    path = ROOT / (code+'.json')
    url = f'https://api.worldbank.org/v2/country/all/indicator/{code}?format=json&per_page=20000'
    raw = subprocess.check_output(['curl','-fsSL','--retry','2','--max-time','25',url]) if '--refresh' in sys.argv or not path.exists() else path.read_bytes()
    meta, rows = json.loads(raw)
    if meta['pages'] != 1: raise ValueError('Truncated indicator')
    path.write_bytes(raw)
    return code,(meta,rows,url)

def series(pair,source):
    country,code=pair
    meta,rows,url=source
    values = {}
    for row in rows:
        year = int(row['date'])
        if row['countryiso3code'] != country or year not in YEARS: continue
        v = row['value']
        if row['countryiso3code'] != country or row['indicator']['id'] != code or year in values:
            raise ValueError(pair)
        if v is not None and (v < 0 or (code.endswith('ZS') and v > 100)):
            raise ValueError((pair,year,v))
        values[year] = v
    if set(values) != set(YEARS): raise ValueError(('Incomplete response',pair))
    return pair, (values,meta['lastupdated'],url,rows[0]['indicator']['value'])

if __name__ == '__main__':
    ROOT.mkdir(parents=True,exist_ok=True)
    with ThreadPoolExecutor(3) as pool:
        sources = dict(pool.map(download,CODES))
    data = dict(series(pair,sources[pair[1]]) for pair in itertools.product(COUNTRIES,CODES))
    rows = [[c,y]+[data[c,k][0][y] for k in CODES] for c in COUNTRIES for y in YEARS]
    with (ROOT/'panel.csv').open('w',newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['iso3','year',*CODES.values()])
        writer.writerows(rows)
    with (ROOT/'sources.csv').open('w',newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['iso3','code','variable','last_updated','url','indicator'])
        for (c,k),v in data.items(): writer.writerow([c,k,CODES[k],*v[1:]])
    print(len(rows),'rows,',sum(None not in r for r in rows),'complete, missing by column:',[col.count(None) for col in zip(*rows)])

import json, urllib.request, urllib.parse, time, pathlib, sys
ROOT=pathlib.Path(__file__).resolve().parents[1]; target=ROOT/'public'/'seed.json'
areas={'la':'34.015,-118.19,34.15,-117.98','ny':'40.735,-73.85,40.79,-73.80'}
endpoints=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter']
result={}
for city,bbox in areas.items():
 q=f'[out:json][timeout:45];nwr[amenity~"^(restaurant|fast_food|cafe)$"][cuisine~"chinese|japanese|korean|thai|vietnamese|bubble_tea|asian|taiwanese|malaysian|filipino|indonesian|singaporean|ramen|sushi|dim_sum|sichuan|cantonese",i]({bbox});out center;'
 for endpoint in endpoints:
  try:
   url=endpoint+'?'+urllib.parse.urlencode({'data':q})
   req=urllib.request.Request(url,headers={'User-Agent':'AsianDish/0.1 restaurant discovery open data seed importer','Accept':'application/json'})
   with urllib.request.urlopen(req,timeout=60) as f: raw=json.load(f)
   rows=[]
   for x in raw['elements']:
    t=x.get('tags',{}); p=x.get('center',x)
    if not t.get('name') or 'lat' not in p or 'lon' not in p: continue
    rows.append({'id':x['type']+'/'+str(x['id']),'name':t['name'],'cuisine':t.get('cuisine','asian'),'lat':p['lat'],'lon':p['lon'],'address':' '.join(filter(None,[t.get('addr:housenumber'),t.get('addr:street')])),'city':city})
   rows.sort(key=lambda x:x['name'].casefold())
   if len(rows)<50: raise ValueError(f'Only {len(rows)} named entries')
   result[city]=rows; print(city,len(rows),endpoint,flush=True);break
  except Exception as e: print(city,endpoint,type(e).__name__,str(e)[:180],flush=True)
 else: print('FAIL '+city,flush=True); sys.exit(1)
target.write_text(json.dumps({'source':'OpenStreetMap contributors, ODbL','retrieved':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'cities':result},ensure_ascii=False),encoding='utf-8')
print('WROTE',target, target.stat().st_size,flush=True)

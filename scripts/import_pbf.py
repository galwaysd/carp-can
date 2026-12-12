import osmium, pathlib, json, re, math, datetime
root=pathlib.Path(__file__).resolve().parents[1]
areas={'la':('LosAngeles',(34.015,-118.19,34.15,-117.98)),'ny':('NewYork',(40.735,-73.85,40.79,-73.80))}
groups={'chinese':'chinese|taiwanese|sichuan|cantonese|dim_sum|hong_kong|hotpot','japanese':'japanese|sushi|ramen|udon|yakitori','korean':'korean','southeast':'thai|vietnamese|malaysian|filipino|indonesian|singaporean|burmese|cambodian|laotian','dessert':'bubble_tea|boba|taiyaki','asian':'asian|asian_fusion'}
def categories(c):
 return [k for k,v in groups.items() if re.search(r'(^|[;,_ -])(?:'+v+r')($|[;,_ -])',c,re.I)]
class Import(osmium.SimpleHandler):
 def __init__(self, city, bbox):
  super().__init__();self.city=city;self.bbox=bbox;self.rows=[]
 def add(self,o,lat,lon,kind):
  s,w,n,e=self.bbox
  if not s<=lat<=n or not w<=lon<=e:return
  t=o.tags;c=t.get('cuisine','');g=categories(c)
  if not g or t.get('amenity') not in ('restaurant','fast_food','cafe','food_court') or not t.get('name'):return
  self.rows.append(dict(id=f'{kind}/{o.id}',name=t['name'],cuisine=c,groups=g,lat=round(lat,6),lon=round(lon,6),address=' '.join(filter(None,[t.get('addr:housenumber'),t.get('addr:street')])),city=self.city))
 def node(self,o):
  if o.location.valid():self.add(o,o.location.lat,o.location.lon,'node')
 def way(self,o):
  if not o.tags.get('cuisine') or not o.tags.get('name'):return
  pts=[(n.location.lat,n.location.lon) for n in o.nodes if n.location.valid()]
  if pts:self.add(o,sum(p[0] for p in pts)/len(pts),sum(p[1] for p in pts)/len(pts),'way')
result={}
for city,(name,bbox) in areas.items():
 h=Import(city,bbox);h.apply_file(str(root/'.cache'/f'{name}.osm.pbf'),locations=True,idx='flex_mem')
 rows=[]
 for r in sorted(h.rows,key=lambda r:(r['name'].casefold(),r['id'])):
  if not any(r['name'].casefold()==x['name'].casefold() and abs(r['lat']-x['lat'])<0.0003 and abs(r['lon']-x['lon'])<0.0004 for x in rows):rows.append(r)
 assert len(rows)>=50,(city,len(rows))
 result[city]=rows;print(city,len(rows),flush=True)
(root/'public'/'seed.json').write_text(json.dumps({'source':'OpenStreetMap contributors / BBBike city extracts','license':'ODbL 1.0','extract_date':'2026-12-05','cities':result},ensure_ascii=False),encoding='utf-8')

import json, pathlib, re, collections, math, osmium
root=pathlib.Path(__file__).resolve().parents[1];p=root/'public/seed.json';d=json.loads(p.read_text())
fix={'Ducks Resturant':'Ducks Restaurant','Eagle Rock Noode & Grill':'Eagle Rock Noodle & Grill','T&T Restaurannt':'T&T Restaurant','Bristo Mon Cheri':'Bistro Mon Cheri'}
dessert=r'85°?c|meet fresh|heytea|gong cha|auntea|happy lemon|chicha san chen|sunright|wushiland|ding tea|kung fu tea|coco fresh tea|sharetea|xing fu tang|yi fang|molly tea|7 leaves|boba|bubble tea|bakery|dessert|tea studio|tea bar|tea house|tea express|tea shop|tea cafe|tea &|pancakes|cake|donuts'
priority=r'din tai fung|haidilao|nan xiang|heytea|meet fresh|85°?c|gong cha|panda express|kura sushi|chengdu taste|lunasia|sichuan impression|happy lamb|jongro|mountain house|white bear|xi.an famous|maxi.s noodle|spring shabu|bonchon|gyu-kaku|tai er|gen korean|bb.q chicken|kung fu tea|chubby cattle|little pepper|bistro na|sea harbour|golden deli|savoy|mama lu|boiling point|ramen nagi|tsujita|sugarfish|shanghai you garden|lake pavilion|mapo bbq|paper rice|pho|noodle'
class Meta(osmium.SimpleHandler):
 def __init__(self,rows):
  super().__init__();self.ids={r['id']:r for r in rows};self.addresses=[];self.places=[]
  self.b=(min(r['lat'] for r in rows)-.03,min(r['lon'] for r in rows)-.03,max(r['lat'] for r in rows)+.03,max(r['lon'] for r in rows)+.03)
 def take(self,o,k):
  r=self.ids.get(k+'/'+str(o.id));t=o.tags
  if r is None:return
  for field,keys in {'hours':['opening_hours'],'phone':['contact:phone','phone'],'website':['contact:website','website'],'locality':['addr:city'],'street':['addr:street'],'amenity':['amenity'],'takeaway':['takeaway']}.items():
   v=next((t.get(x) for x in keys if t.get(x)),None)
   if v:r[field]=v
 def node(self,o):
  self.take(o,'node')
  if not o.location.valid():return
  lat,lon=o.location.lat,o.location.lon;s,w,n,e=self.b
  if not(s<=lat<=n and w<=lon<=e):return
  t=o.tags
  if t.get('addr:housenumber') and t.get('addr:street'):self.addresses.append((lat,lon,t['addr:housenumber']+' '+t['addr:street'],t.get('addr:city','')))
  if t.get('place') in ('city','town','village','suburb','neighbourhood','quarter') and t.get('name'):self.places.append((lat,lon,t['name'],t['place']))
 def way(self,o):self.take(o,'way')
def norm(s):return re.sub(r'[^\w]','',s.casefold())
def dist(a,b):return math.hypot((a[0]-b[0])*111000,(a[1]-b[1])*85000)
for city,rows in d['cities'].items():
 h=Meta(rows);h.apply_file(str(root/'.cache'/({'la':'LosAngeles','ny':'NewYork'}[city]+'.osm.pbf')))
 out=[]
 for r in rows:
  r['name']=fix.get(r['name'],r['name']);n=r['name'].casefold();xy=(r['lat'],r['lon'])
  if 'bonchon' in n or 'bb.q chicken' in n:r['groups']=['korean']
  elif re.search(dessert,n,re.I):r['groups']=['dessert']
  else:r['groups']=[next((x for x in r['groups'] if x!='asian'),r['groups'][0])]
  if not r.get('street') and r.get('address'):r['street']=re.sub(r'^\S+\s+','',r['address'])
  if not r.get('address') and h.addresses:
   a=min(h.addresses,key=lambda a:dist(a,xy))
   if dist(a,xy)<8:r['address']=a[2];r['address_approx']=True;r['locality']=a[3] or r.get('locality','')
  places=sorted(h.places,key=lambda a:dist(a,xy))
  if places:r['neighborhood']=places[0][2]
  if r.get('address'):
   r['address']+=', '+(r.get('locality') or ('San Gabriel Valley area' if city=='la' else 'Flushing area'))+(', CA' if city=='la' else ', NY')
  if r.get('website') and not r['website'].startswith(('https://','http://')):r.pop('website')
  r['seed_tags']=[]
  if any(norm(x['name'])==norm(r['name']) and ((r.get('address') and norm(r['address'])==norm(x.get('address',''))) or dist(xy,(x['lat'],x['lon']))<65) for x in out):continue
  out.append(r)
 selected=sorted(out,key=lambda r:(not bool(re.search(priority,r['name'],re.I)),not bool(r.get('address')),r['name'].casefold()))[:90]
 for r in selected:
  n=r['name'].casefold()+' '+r['cuisine'].casefold();g=r['groups'][0]
  if re.search(r'hot\s*pot|shabu|seafood|dim sum|bbq|barbeque|buffet|haidilao|jongro|chubby cattle|nan xiang|din tai fung',n):ts=['热闹','聚餐','要排队']
  elif g=='dessert':ts=['独食','约会','不用等']
  elif re.search(r'sushi|bistro|izakaya',n):ts=['安静','约会','独食']
  elif re.search(r'noodle|ramen|pho|rice|sandwich|express|dumpling|bun|fast_food',n+' '+r.get('amenity','')):ts=['独食','不用等']
  else:ts=['聚餐','独食']
  r.update(seed_tags=ts,seed_source='seed',seed_basis='venue-type estimate; not observed customer experience')
 if not any('安静' in r['seed_tags'] for r in selected):
  r=next((r for r in out if r['groups'][0]=='japanese' and 'sushi' in r['name'].lower()),None)
  if r:r.update(seed_tags=['安静','独食','约会'],seed_source='seed',seed_basis='venue-type estimate; not observed customer experience')
 out.sort(key=lambda r:(not bool(r.get('address')),r['name'].casefold()));d['cities'][city]=out
 print(city,len(out),'tagged',sum(bool(r['seed_tags']) for r in out),'missing address',sum(not r.get('address') for r in out),dict(collections.Counter(t for r in out for t in r['seed_tags'])),flush=True)
p.write_text(json.dumps(d,ensure_ascii=False),encoding='utf8')
(root/'functions/api/seed-places.json').write_text(json.dumps([dict(id=r['id'],name=r['name'],address=r['address'],city=c,lat=r['lat'],lon=r['lon']) for c,rs in d['cities'].items() for r in rs],ensure_ascii=False))
(root/'functions/api/restaurant-ids.json').write_text(json.dumps([r['id'] for rs in d['cities'].values() for r in rs]))

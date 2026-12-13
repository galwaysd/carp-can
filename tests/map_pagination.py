"""Map regression: pagination must not touch the map; invalid points stay list-only."""
import os, re
from playwright.sync_api import sync_playwright, expect

URL = os.environ.get('AD_URL', 'http://127.0.0.1:8794/').rstrip('/') + '/'
LOCAL = URL.startswith('http://127.0.0.1:')
def capture_map(route):
    response = route.fetch()
    route.fulfill(response=response, body=response.text() + """
;L.Map.addInitHook(function(){if(this._container.id==='map')window.__qaMap=this;});
""")

def seed_fixture(route):
    response = route.fetch()
    data = response.json()
    for i, (lat, lon) in enumerate([(0,0),(None,None),(40.76,-73.83),('34.08',-118.10)]):
        data['cities']['la'].append(dict(id='node/qa-'+str(i),name='QA missing point '+str(i),
            address='',city='la',groups=['chinese'],seed_tags=['独食'],lat=lat,lon=lon))
    route.fulfill(response=response,json=data)

def view(page):
    return page.evaluate("""()=>{const m=window.__qaMap,c=m.getCenter();let n=0;
      m.eachLayer(l=>{if(l instanceof L.LayerGroup)l.eachLayer(p=>{
        if(p instanceof L.Marker)n+=Number(p.options.icon.options.html)||1;
        else if(p instanceof L.CircleMarker)n+=1;
      });});
      return {lat:c.lat,lon:c.lng,zoom:m.getZoom(),markers:n};
    }""")
def assert_city(v):
    assert 33.9<v['lat']<34.3 and -118.4<v['lon']<-117.7 and v['zoom']>=10,v

with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True)
    for width,height in [(1600,960),(1180,820),(390,844)]:
        ctx=b.new_context(viewport={'width':width,'height':height},locale='zh-CN')
        page=ctx.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/vendor/leaflet.js',capture_map)
        if LOCAL:page.route('**/seed.json',seed_fixture)
        page.goto(URL,wait_until='domcontentloaded')
        expect(page.locator('#status')).to_contain_text('共享标签在线',timeout=30000)
        page.locator('#tag').select_option('独食')
        page.wait_for_timeout(400)
        total=int(re.search(r'显示\s*(\d+)',page.locator('#status').inner_text()).group(1))
        first=page.locator('#list article').count()
        assert first==50
        before=view(page)
        assert_city(before)
        assert before['markers']==total-(4 if LOCAL else 0),(total,before)
        # Simulate the user's manually adjusted map view before loading more.
        page.evaluate("()=>window.__qaMap.setZoom(Math.min(16,window.__qaMap.getZoom()+1),{animate:false})")
        page.wait_for_timeout(300)
        before=view(page)
        page.locator('#list > button').click()
        page.wait_for_timeout(500)
        after=view(page)
        assert after==before,(before,after)
        assert page.locator('#list article').count()==total
        assert '地址暂无数据' in page.locator('#list').inner_text()
        if LOCAL:
            assert page.locator('#list article strong').filter(has_text='QA missing point').count()==4
            page.locator('#list article').filter(has_text='QA missing point 0').click()
            assert view(page)==after
            page.locator('#close').click()
        page.locator('#tag').select_option('安静')
        page.wait_for_timeout(300)
        quiet=view(page)
        assert_city(quiet)
        assert quiet['markers']<after['markers']
        page.locator('#city').select_option('ny')
        page.wait_for_timeout(300)
        ny=view(page)
        assert 40.70<ny['lat']<40.85 and -73.95<ny['lon']<-73.7 and ny['zoom']>=10,ny
        assert not errors,errors
        print(f'PASS {width}x{height}: {first}→{total} cards; unchanged map center/zoom/markers {after}; filter and city switch; missing-address cards retained',flush=True)
        ctx.close()
    b.close()

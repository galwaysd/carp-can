import json,os
from playwright.sync_api import sync_playwright,expect
url=os.environ.get('AD_URL','https://asian-dish.pages.dev/').rstrip('/')+'/'
origin=url.rstrip('/')
seed=json.load(open('public/seed.json'))['cities']['la']
r=next(r for r in seed if len(r['address'])>=5 and any(c.isdigit() for c in r['address']))
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True)
 ctx=b.new_context(**p.devices['iPhone 13'],locale='zh-CN');page=ctx.new_page()
 page.goto(url,wait_until='domcontentloaded')
 expect(page.locator('#status')).to_contain_text('共享标签在线',timeout=30000)
 resp=ctx.request.get(url+'api/restaurants');assert resp.ok,resp.text()
 assert 'restaurants' in resp.json()
 page.locator('#add-restaurant').click()
 expect(page.locator('.community-form')).to_be_visible()
 expect(page.locator('.community-map .leaflet-container, .community-map.leaflet-container')).to_be_visible()
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 page.locator('.community-map').click(position={'x':110,'y':100})
 expect(page.locator('#community-coords')).to_contain_text('已选坐标')
 page.get_by_role('button',name='关闭',exact=True).click()
 v=dict(name=r['name'],address=r['address'],city='la',cuisine=r['groups'][0],lat=r['lat'],lon=r['lon'])
 def post(data):return ctx.request.post(url+'api/restaurants',headers={'Origin':origin},data=data)
 x=post(v);assert x.status==409,(x.status,x.text())
 x=post(dict(v,lat=0));assert x.status==400,(x.status,x.text())
 x=post(dict(v,address='abc'));assert x.status==400,(x.status,x.text())
 x=post(dict(action='report',restaurant='not-a-restaurant'));assert x.status==400,(x.status,x.text())
 page.locator('#language').select_option('ja');expect(page.locator('#add-restaurant')).to_have_text('店舗を追加')
 print('PASS: mobile form, map coordinate selection, shared GET, duplicate, invalid coordinates/address, invalid report, Japanese locale',flush=True)
 b.close()

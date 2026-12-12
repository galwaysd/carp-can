import os,json,uuid,re
from playwright.sync_api import sync_playwright,expect
url=os.environ.get('AD_URL','http://127.0.0.1:8794/').rstrip('/')+'/'
origin=url.rstrip('/')
tags=['安静','热闹','独食','聚餐','约会','不用等','要排队']
seed=json.load(open('public/seed.json'))['cities']
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True)
 ctx=b.new_context(**p.devices['iPhone 13'],locale='zh-CN',geolocation={'latitude':34.08,'longitude':-118.10},permissions=['geolocation'])
 page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(e.stack or str(e)))
 page.goto(url,wait_until='domcontentloaded')
 expect(page.locator('#status')).to_contain_text('共享标签在线',timeout=30000)
 assert page.locator('#list article').count()==50
 assert page.locator('.cluster-pin').count()>0
 assert page.locator('.legend-dot').count()==6
 before=page.locator('.cluster-pin').count()
 page.locator('.cluster-pin').first.click(force=True);page.wait_for_timeout(500)
 page.locator('#reset-city').click()
 for city in seed:
  page.locator('#city').select_option(city)
  for tag in tags:
   page.locator('#tag').select_option(tag)
   assert page.locator('#list article').count()>0,(city,tag)
  page.locator('#tag').select_option('')
  print('PASS P0 seven filters',city,flush=True)
 page.locator('#city').select_option('la')
 page.locator('#search').fill('Din Tai')
 expect(page.locator('#list article strong').first).to_contain_text('Din Tai')
 page.locator('#list article').first.click()
 expect(page.locator('dialog a[href*="google.com/maps"]')).to_be_visible()
 page.locator('#close').click()
 page.locator('#search').fill('')
 page.locator('#reset-city').click()
 page.locator('#locate').click()
 expect(page.locator('#list article').first).to_contain_text('km')
 page.locator('#stats').click()
 expect(page.locator('.density-preview')).to_be_visible()
 assert page.locator('.statsrow').count()==6
 total=sum(int(x.rsplit('·',1)[1]) for x in page.locator('.statsrow').all_inner_texts())
 assert total==len(seed['la']),total
 page.wait_for_timeout(200);page.locator('#close').click()
 page.locator('#add-restaurant').click()
 expect(page.locator('.community-map')).to_be_visible()
 page.locator('#close').click()
 page.locator('#language').select_option('en')
 expect(page.locator('#search')).to_have_attribute('placeholder','Search')
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 assert not errors,errors
 print('PASS P0 cluster click, search, reset, geolocation; P1 details/density; P2 50 cards and mobile',flush=True)
 r=seed['la'][0];dev=str(uuid.uuid4())
 def post(path,v):
  return ctx.request.post(url+'api/'+path,headers={'Origin':origin},data=v)
 assert post('tags',{'restaurant':r['id'],'tags':['安静'],'device':dev}).status==403
 assert post('tags',{'restaurant':r['id'],'tags':['bogus'],'device':dev}).status==400
 assert post('tags',{'restaurant':r['id'],'tags':['安静'],'device':dev,'extra':1}).status==400
 assert post('tags',{'restaurant':'fake','tags':['安静'],'device':dev}).status==400
 assert post('restaurants',{'name':'QA candidate not a real restaurant','address':'999 Test Avenue','city':'la','cuisine':'chinese','lat':34.08,'lon':-118.10,'device':dev}).status==403
 print('PASS unauthenticated writes rejected, strict tags and restaurant IDs',flush=True)
 ctx.close();b.close()

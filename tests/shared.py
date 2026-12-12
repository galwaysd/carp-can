import json
from playwright.sync_api import sync_playwright,expect
url='https://asian-dish.pages.dev/'
restaurant=json.load(open('public/seed.json'))['cities']['ny'][0]
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True)
 a=b.new_context(locale='zh-CN',**p.devices['iPhone 13'])
 c=b.new_context(locale='ja-JP',**p.devices['Pixel 7'])
 pa=a.new_page();pc=c.new_page()
 def open_rest(page):
  page.goto(url,wait_until='domcontentloaded')
  expect(page.locator('#status')).to_contain_text('107',timeout=30000) if page.locator('#city').input_value()=='ny' else None
  page.locator('#city').select_option('ny')
  page.locator('#search').fill(restaurant['name'])
  expect(page.locator('#list article strong').first).to_have_text(restaurant['name'])
 def read(ctx): 
  r=ctx.request.get(url+'api/tags');assert r.ok;return r.json()
 def vote(ctx,tags):
  r=ctx.request.post(url+'api/tags',headers={'Origin':url.rstrip('/')},data={'restaurant':restaurant['id'],'tags':tags});assert r.ok,r.text();return r.json()
 def count(ctx):return read(ctx)['counts'].get(restaurant['id'],{}).get('安静',0)
 open_rest(pa);open_rest(pc)
 expect(pa.locator('#status')).to_contain_text('共享标签在线',timeout=30000)
 expect(pc.locator('#status')).to_contain_text('共有タグ接続中',timeout=30000)
 base=count(c)
 try:
  pa.locator('#list article').first.click()
  pa.locator('dialog input[value="安静"]').check()
  pa.get_by_role('button',name='保存标签').click()
  expect(pa.locator('dialog')).not_to_be_visible()
  assert count(c)==base+1
  pc.reload();expect(pc.locator('#status')).to_contain_text('共有タグ接続中',timeout=30000)
  pc.locator('#city').select_option('ny');pc.locator('#search').fill(restaurant['name'])
  expect(pc.locator('#list article small').first).to_contain_text('静か')
  vote(a,['安静']);assert count(c)==base+1
  vote(c,['安静']);assert count(a)==base+2
  vote(a,[]);assert count(c)==base+1
  vote(c,[]);assert count(a)==base
  print('PASS shared: real UI submission, cross-browser multilingual visibility, idempotent revision, second contributor, withdrawal',flush=True)
 finally:
  vote(a,[]);vote(c,[])
 a.close();c.close();b.close()

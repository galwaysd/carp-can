"""Read-only browser and invalid-write regression tests; does not solve Turnstile."""
import os,json,uuid,re
from playwright.sync_api import sync_playwright,expect
url=os.environ.get('AD_URL','http://127.0.0.1:8794/').rstrip('/')+'/'
origin=url.rstrip('/')
seed=json.load(open('public/seed.json'))['cities']
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True)
 for device in ['iPhone 13','Pixel 7']:
  ctx=b.new_context(**p.devices[device],locale='zh-CN');page=ctx.new_page();errors=[]
  page.on('pageerror',lambda e:errors.append(e.stack or str(e)))
  page.goto(url,wait_until='domcontentloaded')
  expect(page.locator('#status')).to_contain_text('共享标签在线',timeout=30000)
  for city in ['la','ny','la']:
   page.locator('#city').select_option(city)
   page.locator('#stats').click()
   dm=page.locator('.density-preview')
   expect(dm).to_be_visible()
   names=page.locator('.density-rank').evaluate_all('(els)=>els.slice(0,5).map(e=>e.dataset.street)')
   assert len(names)==5 and all(re.search(r'\b(street|road|avenue|boulevard|place|drive|lane|way)\b',n,re.I) for n in names),names
   dm.scroll_into_view_if_needed()
   def grid_ok():
    return dm.evaluate("""e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>=230&&[...e.querySelectorAll('svg path[fill="#a44e33"]')].some(p=>{const q=p.getBoundingClientRect();return q.width>0&&q.height>0&&q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top&&getComputedStyle(p).visibility==='visible'})}""")
   page.wait_for_timeout(400);assert grid_ok(),(city,'initial')
   for _ in range(2):
    page.locator('#detail').evaluate('e=>e.scrollTop=e.scrollHeight')
    page.wait_for_timeout(150)
    dm.scroll_into_view_if_needed()
    page.wait_for_timeout(200);assert grid_ok(),(city,'scroll')
   dm.locator('.leaflet-control-zoom-in').click();page.wait_for_timeout(400);assert grid_ok(),(city,'zoom')
   dm.locator('.leaflet-control-zoom-out').click();page.wait_for_timeout(400);assert grid_ok(),(city,'zoom out')
   print('PASS',device,city,'top 5:',', '.join(names),'scroll/zoom grids',flush=True)
   page.locator('#close').click()
  def assert_widget(action):
   box=page.locator('.verification-box[data-action='+action+']')
   box.scroll_into_view_if_needed()
   expect(box).to_be_visible()
   if url.startswith('https://'):
    # The provider encapsulates its iframe in a closed shadow root.
    # Check the attached provider frame and its visible host, never its token.
    for _ in range(60):
     frames=[f for f in page.frames if f.url.startswith('https://challenges.cloudflare.com/') and '/turnstile/' in f.url]
     if frames and box.evaluate('e=>e.clientWidth>0&&e.clientHeight>=60'):
      return
     page.wait_for_timeout(500)
    raise AssertionError(action+' provider frame not attached')
  page.locator('#add-restaurant').click()
  expect(page.locator('.review-notice')).to_have_text('提交后经审核才会显示。')
  assert_widget('restaurant')
  page.locator('#close').click()
  page.locator('#list article').first.click()
  assert_widget('tags')
  page.locator('#close').click()
  assert not errors,errors
  print('PASS',device,'review notice and verification widget',flush=True)
  ctx.close()
 ctx=b.new_context()
 device=str(uuid.uuid4());r=seed['la'][0]
 for path,payload in [('tags',{'restaurant':r['id'],'tags':['安静'],'device':device}),('restaurants',{'name':'QA invalid request only','address':'99999 QA Test Avenue','city':'la','cuisine':'chinese','lat':34.08,'lon':-118.10,'device':device})]:
  res=ctx.request.post(url+'api/'+path,headers={'Origin':origin},data=payload)
  assert res.status==403,(path,res.status,res.text())
  print('PASS no-token request rejected',path,res.status,flush=True)
 ctx.close();b.close()

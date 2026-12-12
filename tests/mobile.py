import os
from playwright.sync_api import sync_playwright,expect
url=os.environ.get('AD_URL','https://asian-dish.pages.dev/')
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True)
 for device in ['iPhone 13','Pixel 7']:
  ctx=b.new_context(**p.devices[device],locale='zh-CN');page=ctx.new_page();errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url,wait_until='domcontentloaded');expect(page.locator('#status')).to_contain_text('共享标签在线',timeout=30000)
  expect(page.locator('#status')).to_contain_text('543')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  page.locator('#city').select_option('ny');expect(page.locator('#status')).to_contain_text('107')
  page.locator('#cuisine').select_option('chinese');assert page.locator('#list article').count()>0
  name=page.locator('#list article strong').first.inner_text()
  page.locator('#search').fill(name);expect(page.locator('#list article strong').first).to_have_text(name)
  page.locator('#list article').first.click();expect(page.locator('dialog')).to_be_visible()
  expect(page.locator('dialog')).to_contain_text('共享用餐体验')
  expect(page.get_by_role('button',name='保存标签')).to_be_enabled()
  page.get_by_role('button',name='关闭',exact=True).click()
  page.get_by_role('button',name='选址参考',exact=True).click();expect(page.locator('dialog')).to_contain_text('区域密度')
  page.get_by_role('button',name='关闭',exact=True).click()
  page.locator('#language').select_option('en');expect(page.locator('#search')).to_have_attribute('placeholder','Search restaurants')
  page.reload();expect(page.locator('#search')).to_have_attribute('placeholder','Search restaurants')
  page.locator('#language').select_option('auto');expect(page.locator('#search')).to_have_attribute('placeholder','搜索店名')
  assert not errors,errors
  print('PASS',device,'layout, city, cuisine, search, detail, shared tag controls, stats, language persistence',flush=True)
  ctx.close()
 for locale,expected in [('en-US','en'),('zh-CN','zh-Hans'),('zh-TW','zh-Hant'),('ja-JP','ja'),('ko-KR','ko'),('es-MX','es'),('vi-VN','vi'),('th-TH','th'),('fr-FR','en')]:
  ctx=b.new_context(locale=locale,viewport={'width':390,'height':844},is_mobile=True,has_touch=True);page=ctx.new_page()
  page.goto(url,wait_until='domcontentloaded');expect(page.locator('html')).to_have_attribute('lang',expected)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  print('PASS locale',locale,expected,flush=True);ctx.close()
 b.close()

<p align="center"><img src="public/assets/koi.svg" width="88" alt="Cān koi logo"></p>

<h1 align="center">Cān · 餐</h1>
<p align="center"><strong>按氛围找餐厅：安静还是热闹，独食还是聚餐，要不要排队。</strong></p>
<p align="center">Google Maps 告诉你哪有餐厅，cān 告诉你哪家适合你现在的状态。</p>
<p align="center"><a href="https://can-dish.pages.dev/"><strong>在线使用</strong></a> · <a href="README.en.md">English</a> · <a href="https://github.com/galwaysd/carp-can/issues/new">提出意见</a></p>

![cān 餐厅氛围地图](public/assets/screenshot.png)

免费、免注册、免安装，打开浏览器就能用。圣盖博谷 543 家 + 法拉盛 107 家亚洲餐厅，七种氛围标签：安静、热闹、独食、聚餐、约会、不用等、要排队。食客按氛围找店，老板看选址密度，同一份数据两边用。

## 产品功能

### 食客端 · 发现下一家好餐厅

| 功能 | 说明 |
|---|---|
| 互动地图 | 六种菜系颜色标记、地图聚合、地图与餐厅列表联动；点击聚合标记放大，支持回到全城视角。 |
| 搜索与筛选 | 按店名搜索，筛选中餐、日料、韩餐、东南亚餐、奶茶甜品及其他亚洲美食；筛选后地图自动调整视角。 |
| 用餐体验 | 七种标签：安静、热闹、独食、聚餐、约会、不用等、要排队；网友投票和参考推断分别显示；筛选仅展示匹配的餐厅，每张卡片标明匹配依据，无标签餐厅不混入。 |
| 附近餐厅 | 经浏览器授权获取定位，按距离排序并显示约略直线距离。 |
| 餐厅详情 | 查看已有地址、OSM 营业时间、电话及餐厅网站资料，支持跳转 Google Maps 或 OpenStreetMap。 |
| 多端浏览 | 支持手机、平板与桌面浏览器；列表每批加载 50 家，桌面浏览时地图保持可见。 |

### 经营者端 · 选址参考

- **菜系分布**：比较已收录餐厅各菜系的数量与比例。
- **密度地图**：以约 1 km² 网格显示餐饮供给，颜色越深代表该网格收录的餐厅越多。
- **街道级排名**：依据网格内 OpenStreetMap 餐厅街道资料命名密集区域，点击排名可定位对应网格。
- **体验统计**：分别汇总网友投票与参考标签。
- 分析随当前筛选条件变化，仅反映已收录的餐饮供给，不代表实际需求、客流、租金、营业额或投资回报。

### 社区端 · 共同完善餐厅地图

- **补充餐厅**：免注册提交店名、街道地址、菜系与地图位置；校验通过后进入待审核队列，批准后才公开。
- **共享体验**：同一匿名设备对同一家店的标签覆盖更新，可撤回自己的贡献，不重复计票。
- **纠错举报**：30 天内三个不同 IP 哈希举报同一位置后，显示位置受到质疑，不自动删除餐厅。
- **人机验证**：提交餐厅及保存标签前显示 Cloudflare Turnstile；服务端校验 token、有效餐厅 ID、七种预定义标签及允许字段。
- **防滥用与审核**：设备和 IP 限流，每设备及每 IP 哈希每天最多提交五家餐厅，待审核条目 14 天后过期；授权维护者可批准、拒绝、撤下餐厅，并按设备回滚投票。

## 数据覆盖与语言

| 初始 OSM 快照 | 餐厅数量 | 体验参考标签覆盖 |
|---|---:|---:|
| 洛杉矶 · 圣盖博谷及周边 | 543 | 90 |
| 纽约 · 法拉盛及周边 | 107 | 90 |
| 合计 | 650 | 180 |

批准后的社区餐厅补充不计入上述初始数量。快照包含 332 家营业时间资料、379 家电话资料、358 家网站资料，另有 42 家缺少地址。资料不是实时营业信息；体验参考标签依据餐厅类型推断，不是食客评价，也不是实时等位时间。

支持八种界面语言：English、简体中文、繁體中文、日本語、한국어、Español、Tiếng Việt、ไทย。Auto（自动）识别浏览器语言，其他语言回退英文，原始店名和地址保持不变。

## 技术架构

- 前端：HTML、CSS、JavaScript、Leaflet，无需前端框架构建。
- 地图与初始餐厅数据：OpenStreetMap、BBBike 城市快照。
- 共享标签、社区餐厅及举报：Cloudflare Pages Functions + D1。
- 人机验证：Cloudflare Turnstile。
- 正式站点：https://can-dish.pages.dev/

## 本地运行

仅浏览静态地图与种子数据：

```sh
git clone https://github.com/galwaysd/carp-can.git
cd carp-can
python3 -m http.server 8000 --directory public
```

访问 http://localhost:8000。静态模式不提供共享写入。

完整本地开发需安装 Node.js，使用 Wrangler：

```sh
npx wrangler d1 execute asian-dish-tags --local --file schema.sql
npx wrangler d1 execute asian-dish-tags --local --file migrations/002_community.sql
npx wrangler d1 execute asian-dish-tags --local --file migrations/003_reports.sql
npx wrangler d1 execute asian-dish-tags --local --file migrations/004_limits.sql
npx wrangler d1 execute asian-dish-tags --local --file migrations/005_abuse.sql
npx wrangler pages dev public --port 8794
```

自行部署时，请在自己的 Cloudflare 账户创建 Pages 项目及 D1 数据库，更新 `wrangler.jsonc` 的资源绑定、应用数据库结构，并配置 `public/verification.js` 中的自有 Turnstile site key 及 Pages 环境中的 Secret。不要提交 Secret 或使用生产数据库做开发测试。

## 审核管理

仅限具备 Wrangler 授权的维护者。须预先安装 Wrangler 4.173.1，或设置 CAN_WRANGLER 指向该版本的可执行文件；脚本不会自动下载：

```sh
python3 scripts/moderate.py list
python3 scripts/moderate.py approve <community-id>
python3 scripts/moderate.py reject <community-id>
python3 scripts/moderate.py withdraw <community-id>
python3 scripts/moderate.py rollback-device <device-uuid>
```

加 `--local` 操作本地开发数据库。withdraw 撤下已批准餐厅，rollback-device 清除指定设备的投票。

## 测试与验收边界

```sh
python3 -m pip install playwright
python3 tests/review.py
python3 tests/final_review.py
node tests/moderation.mjs  # Node.js 22+
```

浏览器测试使用 Chrome，默认连接本地 8794 端口，支持 AD_URL 指定目标。正式站已通过 iPhone 13 和 Pixel 7 Chromium 模拟环境的地图导航、街道密度排名、滚动缩放、城市切换、Turnstile 组件加载、无 token 请求拦截测试。审核与标签覆盖通过隔离数据库及模拟验证响应测试。真人通过正式 Turnstile 后的生产正向写入仍待验收。旧版 shared/community 脚本仅保留作历史测试。

## 数据、隐私与权利

- 地图及初始餐厅数据：© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，ODbL 1.0；快照来自 [BBBike](https://download.bbbike.org/osm/bbbike/)。
- Leaflet 保留原有许可，见 `public/vendor/LEAFLET-LICENSE`。
- 无需注册。localStorage UUID 用于识别匿名设备贡献；清除本地存储可能重置标识，写入仍受人机验证与服务端限流保护。服务端以密钥生成 IP HMAC，用于贡献去重及频率限制，不在贡献记录存储原始 IP；历史空哈希保留，不能作为有效举报网络计数。
- 餐厅资料基于快照，并非完整实时商业数据库，出发前请向店家确认。
- 仓库公开可查看，自有源码尚未声明独立开源许可证；第三方数据与组件仍遵守各自许可。

## 开发者与反馈

开发者：[galwaysd](https://github.com/galwaysd)。错误地址可在餐厅详情中举报，产品建议请提交 [GitHub Issues](https://github.com/galwaysd/carp-can/issues)。

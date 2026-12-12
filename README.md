<p align="center"><img src="public/assets/koi.svg" width="88" alt="Cān koi logo"></p>

<h1 align="center">Cān · 餐 | carp-can</h1>
<p align="center">亚洲美食地图 · 发现下一家好餐厅<br>Asian food map · Discover your next great restaurant</p>
<p align="center"><a href="https://can-dish.pages.dev/"><strong>在线使用 · Open Cān</strong></a> · <a href="https://github.com/galwaysd/carp-can/issues/new">提出意见 · Feedback</a></p>

**目标：让食客按菜系和真实用餐体验发现亚洲餐厅，让餐厅经营者了解区域内已收录的餐饮分布。**

Cān 是已公开上线的 Web App，无需安装或注册即可浏览。当前为初期公开版本，覆盖洛杉矶圣盖博谷及周边、纽约法拉盛及周边；不是完整的商业选址数据库。

## 真实可运行的部分

| 模块 | 实际功能 | 使用边界 |
|---|---|---|
| 餐厅地图 | 菜系颜色标记、地图聚合与列表联动、店名及菜系搜索 | 初始数据来自 OSM 快照，非实时营业信息 |
| 用餐体验 | 安静、热闹、独食、聚餐、约会、排队等共享标签 | 匿名真实投票与参考推断分开显示，不代表官方认证 |
| 社区补充 | 提交店名、地址、菜系并在地图选点 | 校验格式、区域和重复项，通过格式检查后进入待审核队列；批准后公开 |
| 地址举报 | 每个匿名设备可举报错误位置，累计三次不同浏览器举报后提示位置受到质疑 | 浏览器身份不等于独立真人，举报不会自动删除餐厅 |
| 选址参考 | 菜系分布、约 1 km² 网格密度排行、共享标签统计 | 反映已收录供给，不代表实际需求、客流、租金或投资回报 |
| 多语言 | 自动识别浏览器语言、手动切换并记住设置 | 支持八种语言；原始店名和地址保留 |
| 移动端 | 手机、平板和桌面浏览器可访问 | 已通过 iPhone 13、Pixel 7 的 Chromium 模拟测试，非实体设备验收 |

## 数据覆盖

| 地区 | 初始 OSM 数据 |
|---|---:|
| 洛杉矶 · 圣盖博谷及周边 | 543 |
| 纽约 · 法拉盛及周边 | 107 |
| 合计 | 650 |

社区新增餐厅通过共享数据库补充，不计入上述初始快照数字。支持 English、简体中文、繁體中文、日本語、한국어、Español、Tiếng Việt、ไทย；其他语言回退英文。

## 技术架构

- 前端：HTML、CSS、JavaScript、Leaflet，无需框架构建。
- 地图与种子数据：OpenStreetMap、BBBike 城市快照。
- 共享标签、社区餐厅及举报：Cloudflare Pages Functions + D1。
- 部署：Cloudflare Pages；正式站点 https://can-dish.pages.dev/ 。

## 本地运行

仅查看静态地图和种子数据：

```sh
git clone https://github.com/galwaysd/carp-can.git
cd carp-can
python3 -m http.server 8000 --directory public
```

访问 http://localhost:8000 。静态模式不提供共享写入。完整本地开发需 Node.js 和 Wrangler：

```sh
npx wrangler d1 execute asian-dish-tags --local --file schema.sql
npx wrangler d1 execute asian-dish-tags --local --file migrations/002_community.sql
npx wrangler d1 execute asian-dish-tags --local --file migrations/003_reports.sql
npx wrangler d1 execute asian-dish-tags --local --file migrations/004_limits.sql
npx wrangler pages dev public
```

如需自行部署，请先在自己的 Cloudflare 账户创建 Pages 项目和 D1 数据库，将 wrangler.jsonc 中的数据库绑定改为自己的资源，再应用相同数据库结构。不要使用生产数据库做开发测试。

## 运行测试

```sh
python3 -m pip install playwright
python3 tests/review.py
node tests/moderation.mjs  # Node.js 22+
```

测试脚本使用 Chrome；review.py 默认连接本地 8794 端口，可用 AD_URL 指定目标。旧版 shared.py/community.py 保留为历史测试，不适用于新版正式人机验证。moderation.mjs 使用隔离 SQLite 数据库及模拟验证响应，验证真实服务端处理逻辑与审核状态转换；不写入生产数据库。真实通过 Turnstile 的生产写入仍需真人验证。

## 数据、隐私与权利

- 地图及初始餐厅数据：© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，ODbL 1.0；数据快照来自 [BBBike](https://download.bbbike.org/osm/bbbike/)。
- Leaflet 采用其原有许可，见 public/vendor/LEAFLET-LICENSE。
- 无需注册。localStorage UUID 用于识别匿名设备贡献，用户可修改或撤回自己的体验标签；清除本地存储可重置设备标识，写入还须经过 Turnstile 与 IP/设备限流。
- 每个匿名设备每日最多提交五家餐厅；餐厅待人工批准后公开。体验参考推断与真实投票分开统计。
- 仓库公开可查看，但尚未为项目自有源码声明独立开源许可证；第三方组件和数据仍遵守各自许可。

## 开发者与反馈

开发者：[galwaysd](https://github.com/galwaysd)  
发现错误地址可直接在餐厅详情举报；产品问题、功能建议请提交 [GitHub Issues](https://github.com/galwaysd/carp-can/issues)。


## 审核与验证

生产环境使用 Cloudflare Turnstile，密钥仅在 Pages Secret 中配置。审核操作由已授权的 Wrangler 操作者运行 scripts/moderate.py 的 list、approve、reject、withdraw、rollback-device。浏览无需登录。

审核命令（仅限已授权的项目维护者）：

```sh
python3 scripts/moderate.py list
python3 scripts/moderate.py approve <community-id>
python3 scripts/moderate.py reject <community-id>
python3 scripts/moderate.py withdraw <community-id>
python3 scripts/moderate.py rollback-device <device-uuid>
```

withdraw 仅撤下已批准餐厅；rollback-device 清除指定设备的体验投票。加 --local 可针对本地开发数据库执行。

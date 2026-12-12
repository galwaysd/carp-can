# carp-cān餐 · Cān / 餐

Live: https://can-dish.pages.dev/ (Cān); legacy: https://can-449.pages.dev/ and https://asian-dish.pages.dev/

Asian cuisine restaurant discovery and mapped supply insights for San Gabriel Valley and Flushing. 650 OSM restaurant records (543 + 107), with Leaflet maps, search, cuisine and experience filters.

## Development
Install Node.js and authenticate Wrangler for Pages and D1. Apply schema locally with `npx wrangler d1 execute asian-dish-tags --local --file schema.sql`, then `npx wrangler pages dev public`. Production deployment: `npx wrangler pages deploy public --project-name asian-dish --branch main`.

## Languages and shared tags
Automatic browser locale detection, manual persistent preference: English, Simplified Chinese, Traditional Chinese, Japanese, Korean, Spanish, Vietnamese and Thai. Unsupported locales fall back to English. Original restaurant names and addresses are preserved.
Cloudflare Pages Functions + D1 store anonymous browser contributions. Each browser may revise or withdraw its own tags; aggregate counts are shared. Cookies identify browser contributions, not verified people. No accounts. Cookie deletion can bypass per-browser deduplication; stronger abuse controls are a future improvement.

## Data
OpenStreetMap contributors, ODbL 1.0, BBBike extracts. Coverage is incomplete and not a measure of demand. Restaurant tags are user contributions, not verified reviews. See scripts for import.
## Tests
`pip install playwright` and install Chrome. Run `python tests/mobile.py` and `python tests/shared.py` against the live site. Shared test writes and withdraws its own temporary votes. Mobile tests use real Chromium with emulated devices, not physical phones.

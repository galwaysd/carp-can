<p align="center"><img src="public/assets/koi.svg" width="88" alt="Cān koi logo"></p>

<h1 align="center">Cān · 餐</h1>
<p align="center"><strong>Find Asian restaurants by vibe: quiet or lively, solo or group, queue or no queue.</strong></p>
<p align="center">Google Maps tells you where restaurants are. cān tells you which one fits your mood.</p>
<p align="center"><a href="https://can-dish.pages.dev/"><strong>Try it live</strong></a> · <a href="README.md">简体中文</a> · <a href="https://github.com/galwaysd/carp-can/issues/new">Feedback</a></p>

![cān restaurant vibe map](public/assets/screenshot.png)

Free, no sign-up, no install. 650 Asian restaurants across San Gabriel Valley and Flushing, tagged with seven vibes: quiet, lively, solo-friendly, group, date, no queue, expect a queue. Diners find the right spot; owners see site-selection density. One dataset, both sides.

## Features

### For diners — discover restaurants

| Feature | What you can do |
|---|---|
| Interactive map | Browse color-coded cuisine markers, marker clusters and synchronized restaurant listings. Zoom into clusters and reset the map to the selected region. |
| Search and filters | Search by restaurant name; filter by Chinese, Japanese, Korean, Southeast Asian, bubble tea/desserts or other Asian cuisine. Filtered results automatically adjust the map view. |
| Dining experience | Filter by seven tags: quiet, lively, solo dining, group dining, date night, no wait, and queue. Community votes and estimated reference tags are displayed separately. Filters show only matching restaurants, each with a match explanation; untagged restaurants are excluded. |
| Nearby restaurants | Allow browser geolocation to sort restaurants by distance and display approximate straight-line distances. |
| Restaurant details | View available addresses, OSM opening hours, phone numbers and website information; open the location in Google Maps or OpenStreetMap. |
| Responsive browsing | Use on phones, tablets or desktops. Listings load in batches of 50; the desktop map remains visible while browsing. |

### For restaurant operators — location research

- Cuisine distribution: compare the number and proportion of listed restaurants by category.
- Density map: visualize restaurant supply in approximately 1 km² grid cells, with darker cells indicating more listed restaurants.
- Street-level rankings: identify the densest areas using street names from the underlying OpenStreetMap restaurant records. Select a ranked area to focus the main map on that grid.
- Experience statistics: review community tag totals and estimated reference-tag counts separately.
- The analysis reflects the selected filters and recorded restaurant supply, not measured consumer demand, foot traffic, rent, sales or investment returns.

### For the community — contribute and correct

- Submit a restaurant name, street address, cuisine and map location without registering. Valid submissions enter a pending review queue; only approved entries appear publicly.
- Share or revise dining-experience tags. Each anonymous device has one current set of tags per restaurant and can withdraw its own contribution.
- Report incorrect locations. Three distinct IP hashes reporting a location within 30 days trigger a disputed-location notice, not automatic deletion.
- Cloudflare Turnstile appears before restaurant submission and tag saving. The server requires a valid token, recognized restaurant IDs for voting, and the seven allowed tags; unexpected fields are rejected.
- Device and IP rate limits protect writes. Each device and each IP hash can submit up to five restaurants per day. Pending submissions expire after 14 days. Authorized maintainers can approve, reject or withdraw restaurant entries and roll back a device's votes.

## Coverage and languages

| Initial OpenStreetMap snapshot | Restaurants | Estimated experience tags |
|---|---:|---:|
| Los Angeles · San Gabriel Valley area | 543 | 90 |
| New York · Flushing area | 107 | 90 |
| Total | 650 | 180 |

Approved community submissions supplement these initial counts. The snapshot contains opening-hours information for 332 restaurants, phone information for 379, and website information for 358; 42 records lack an address. These fields are not guaranteed to be current. Estimated experience tags are venue-type inferences, not customer reviews or live waiting-time measurements.

Eight interface languages: English, 简体中文, 繁體中文, 日本語, 한국어, Español, Tiếng Việt, ไทย. The Auto option detects browser language, with English as fallback. Original restaurant names and addresses are preserved.

## Technology

- Frontend: HTML, CSS, JavaScript and Leaflet; no frontend framework build required.
- Maps and initial restaurant data: OpenStreetMap and BBBike extracts.
- Shared tags, submissions and reports: Cloudflare Pages Functions and D1.
- Human verification: Cloudflare Turnstile.
- Official deployment: https://can-dish.pages.dev/

## Local development

For the static map and snapshot:

```sh
git clone https://github.com/galwaysd/carp-can.git
cd carp-can
python3 -m http.server 8000 --directory public
```

Open http://localhost:8000. Static mode does not support shared writes.

For the local backend, install Node.js and use Wrangler:

```sh
npx wrangler d1 execute asian-dish-tags --local --file schema.sql
npx wrangler d1 execute asian-dish-tags --local --file migrations/002_community.sql
npx wrangler d1 execute asian-dish-tags --local --file migrations/003_reports.sql
npx wrangler d1 execute asian-dish-tags --local --file migrations/004_limits.sql
npx wrangler d1 execute asian-dish-tags --local --file migrations/005_abuse.sql
npx wrangler pages dev public --port 8794
```

For your own deployment, create a Pages project and D1 database in your own Cloudflare account, update the resource binding in `wrangler.jsonc`, apply the schema, and configure your own Turnstile site key in `public/verification.js` and secret in the Pages environment. Never commit the secret or use the production database for development tests.

## Moderation

For authorized maintainers: install Wrangler 4.173.1 explicitly or set CAN_WRANGLER to that version’s executable. The script does not download tools automatically.

```sh
python3 scripts/moderate.py list
python3 scripts/moderate.py approve <community-id>
python3 scripts/moderate.py reject <community-id>
python3 scripts/moderate.py withdraw <community-id>
python3 scripts/moderate.py rollback-device <device-uuid>
```

Add `--local` to operate on the local development database. Withdrawal removes an approved restaurant from public listings; device rollback removes that device's votes.

## Tests and limitations

```sh
python3 -m pip install playwright
python3 tests/review.py
python3 tests/final_review.py
node tests/moderation.mjs  # Node.js 22+
```

Browser tests use Chrome and default to local port 8794; set AD_URL to select the target. The official deployment passed iPhone 13 and Pixel 7 Chromium emulation tests for map navigation, street-level density rankings, scrolling, zooming, city switching, visible Turnstile widgets and rejection of requests without tokens. Moderation and vote replacement passed isolated database tests with simulated verification responses. A real-user successful production write through Turnstile remains to be verified. Older shared/community scripts are historical tests, not current positive-write acceptance tests.

## Data, privacy and rights

- Map and initial restaurant data: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0; extracts from [BBBike](https://download.bbbike.org/osm/bbbike/).
- Leaflet retains its original license; see `public/vendor/LEAFLET-LICENSE`.
- No registration is required. A localStorage UUID identifies anonymous device contributions; clearing local storage can reset that identifier. Verification and server-side rate limits also apply. The server uses keyed IP hashes for contribution deduplication and rate limits, not raw IP addresses in contribution records. Legacy null hashes are retained and do not count toward distinct-network report thresholds.
- Restaurant information is snapshot-based, not a comprehensive live business database. Check details with the restaurant before visiting.
- This repository is publicly viewable. No separate open-source license has been declared for original project code; third-party data and components retain their respective licenses.

## Developer and feedback

Developer: [galwaysd](https://github.com/galwaysd). Report an incorrect location from its restaurant detail panel, or submit product suggestions through [GitHub Issues](https://github.com/galwaysd/carp-can/issues).

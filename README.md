# Asian Dish · 华人饭
A static Asian-cuisine restaurant map and restaurant location reference. Run `python3 -m http.server 8000 --directory public`. Deploy `public` via Cloudflare Pages.
Restaurant data: OpenStreetMap contributors, ODbL 1.0, BBBike city extracts. Local-only experience tags, not shared reviews. No invented experience data; grid counts are descriptive only.
Import: put LosAngeles.osm.pbf and NewYork.osm.pbf in .cache; install osmium in a virtualenv; run scripts/import_pbf.py. See public/seed.json for source details.

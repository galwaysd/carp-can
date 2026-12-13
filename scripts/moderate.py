"""Operator-only D1 moderation using authorized Wrangler CLI."""
import argparse,re,subprocess,os,shutil
p=argparse.ArgumentParser();p.add_argument('action',choices=['list','approve','reject','withdraw','rollback-device']);p.add_argument('id',nargs='?');p.add_argument('--local',action='store_true');a=p.parse_args()
uuid=r'[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}'
if a.action=='list':sql="SELECT id,name,address,city,cuisine,lat,lon,datetime(created_at,'unixepoch') AS submitted_utc FROM community_restaurants WHERE status='pending' AND created_at>unixepoch()-1209600 ORDER BY created_at"
elif a.action=='rollback-device':
 if not a.id or not re.fullmatch(uuid,a.id):p.error('invalid device UUID')
 sql="DELETE FROM votes WHERE browser='"+a.id+"'"
else:
 if not a.id or not re.fullmatch('community/'+uuid,a.id):p.error('invalid restaurant ID')
 sql="UPDATE community_restaurants SET status='"+('approved' if a.action=='approve' else 'rejected')+"' WHERE id='"+a.id+"' AND status='"+('approved' if a.action=='withdraw' else 'pending')+"'"
if a.action in ('approve','reject'):sql+=" AND created_at>unixepoch()-1209600"
wrangler=os.environ.get('CAN_WRANGLER') or shutil.which('wrangler') or ('node_modules/.bin/wrangler' if os.path.isfile('node_modules/.bin/wrangler') else None)
if not wrangler:p.error('Install Wrangler 4.173.1 explicitly or set CAN_WRANGLER to an existing binary')
version=subprocess.check_output([wrangler,'--version'],text=True).strip()
if not re.search(r'(?<![0-9.])4\.173\.1(?![0-9.])',version):p.error('Wrangler 4.173.1 is required')
subprocess.run([wrangler,'d1','execute','asian-dish-tags','--local' if a.local else '--remote','--command',sql],check=True)

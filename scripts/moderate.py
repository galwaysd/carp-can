"""Operator-only D1 moderation using authorized Wrangler CLI."""
import argparse,re,subprocess
p=argparse.ArgumentParser();p.add_argument('action',choices=['list','approve','reject','withdraw','rollback-device']);p.add_argument('id',nargs='?');p.add_argument('--local',action='store_true');a=p.parse_args()
uuid=r'[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}'
if a.action=='list':sql="SELECT id,name,address,city,created_at FROM community_restaurants WHERE status='pending' ORDER BY created_at"
elif a.action=='rollback-device':
 if not a.id or not re.fullmatch(uuid,a.id):p.error('invalid device UUID')
 sql="DELETE FROM votes WHERE browser='"+a.id+"'"
else:
 if not a.id or not re.fullmatch('community/'+uuid,a.id):p.error('invalid restaurant ID')
 sql="UPDATE community_restaurants SET status='"+('approved' if a.action=='approve' else 'rejected')+"' WHERE id='"+a.id+"' AND status='"+('approved' if a.action=='withdraw' else 'pending')+"'"
subprocess.run(['npx','--yes','wrangler','d1','execute','asian-dish-tags','--local' if a.local else '--remote','--command',sql],check=True)

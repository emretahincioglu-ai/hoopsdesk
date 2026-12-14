"""Build totw_N.json for the HoopsDesk app.
usage: python3 tools/totw_build.py BBM_JSON ESPN_IDS_JSON WEEK_N GAMES OUT
BBM_JSON: list of {rk,v,n,tm,pos,g,min,pts,tp,reb,ast,stl,blk,fgp,fga,ftp,fta,to,z[9]} from BBM Player Rankings
          (LastWeek, ValueDisplayType=Total, StatDisplayType=Total, AllPlayers), in BBM rank order.
ESPN_IDS_JSON: {fullName: espnId} for all active NBA players (ESPN players_wl view)."""
import json,sys,time,unicodedata,re
b=json.load(open(sys.argv[1])); ids=json.load(open(sys.argv[2])); n=int(sys.argv[3]); games=int(sys.argv[4])
def nm(s): s=unicodedata.normalize('NFD',s.lower()); s=re.sub(r'[^a-z]','',s); return re.sub(r'(jr|sr|iii|ii)$','',s)
IX={nm(k):v for k,v in ids.items()}
M={'NOR':'NO','SAS':'SA','GSW':'GS','NYK':'NY','UTA':'UTAH','WAS':'WSH','PHO':'PHX','CHO':'CHA','BRK':'BKN'}
C=['PTS','3PM','REB','AST','STL','BLK','FG%','FT%','TO']
P=[];miss=[]
for p in b:
  if len(P)>=70: break
  i=IX.get(nm(p['n']))
  if i is None: miss.append(p['n']); continue
  ps=p['pos'].split()[0]; pos='C' if ps=='C' else 'F' if ps in('SF','PF') else 'G'
  P.append(dict(id=i,n=p['n'],pos=pos,tm=M.get(p['tm'],p['tm']),gp=p['g'],MIN=round(p['min']),PTS=p['pts'],REB=p['reb'],AST=p['ast'],STL=p['stl'],BLK=p['blk'],TO=p['to'],**{'3PM':p['tp']},FGM=round(p['fgp']*p['fga']),FGA=p['fga'],FTM=round(p['ftp']*p['fta']),FTA=p['fta'],z=dict(zip(C,p['z'])),bbm=p['v'],v=round(p['v']*9,1),ok=True,hs=f"https://a.espncdn.com/i/headshots/nba/players/full/{i}.png",rk=len(P)+1))
json.dump(dict(P=P,games=games,n=n,at=int(time.time()*1000),src='BBM total'),open(sys.argv[5],'w'))
print('players',len(P),'top',P[0]['n'],'missing ids',miss)

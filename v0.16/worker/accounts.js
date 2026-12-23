// Sites authenticates top-level sign-in and supplies a stable ID on this origin.
// Store a per-game pseudonym only. A client-supplied profile is a stale-tab guard.
async function accountId(request){
  const id=request.headers.get('oai-authenticated-user-id');
  if(!id)return null;
  const bytes=new TextEncoder().encode('a-maze-thing/v1/'+id);
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}

function checkHotSeat(s){
  const cfg=params(s);
  check(['handoffBuild','build','handoffPlay','play','moveResult','end'].includes(s.phase));
  check(['start','goal','moveStart','moveGoal','walls','monsters','traps','review'].includes(s.buildStep));
  check(int(s.buildPlayer,1)&&int(s.active,1)&&int(s.turns,Number.MAX_SAFE_INTEGER));
  check(s.phase!=='end'||int(s.winner,1));
  const point=c=>check(c&&int(c.x,cfg.width-1)&&int(c.y,cfg.height-1));
  const pair=a=>Array.isArray(a)&&a.length===2;
  check(pair(s.names)&&pair(s.mazes)&&pair(s.playerStates)&&pair(s.monstersLive));
  check(Array.isArray(s.log)&&s.log.length<=30&&s.log.every(x=>typeof x==='string'));
  for(const i of [0,1]){
    label(s.names[i]);
    readMaze(cfg,s.mazes[i],!['build','handoffBuild'].includes(s.phase));
    const ps=s.playerStates[i];
    check(ps&&ps.revealed&&int(ps.collisions,s.turns)&&int(ps.eaten,s.turns));
    point(ps.pos);
    for(const group of [ps.path,ps.revealedMonsters,ps.revealedTraps,s.monstersLive[i]]){
      check(Array.isArray(group));group.forEach(point);
    }
  }
  const lm=s.lastMove;
  if(s.phase==='moveResult')check(lm);
  if(lm){
    check(['ok','wall','border','monster','trap'].includes(lm.kind)&&['N','S','E','W'].includes(lm.dir)&&int(lm.player,1));
    if(lm.kind==='monster')point(lm.cell);
    if(lm.via==='trap'){point(lm.trapCell);point(lm.trapDest)}
    if(lm.monsterMoves){
      check(Array.isArray(lm.monsterMoves));
      for(const m of lm.monsterMoves){point(m.from);point(m.to)}
    }
  }
}
async function accountSaves(db,b,owner,now){
  if(b.action==='solo'){
    const {level,steps,stamp}=b;
    check(int(level,Campaign.levels.length-1)&&int(stamp,Number.MAX_SAFE_INTEGER));
    const l=Campaign.levels[level],s=Campaign.replay(l,steps);
    check(s&&!s.lost,'Parcours incorrect.');
    if(l.previous!==null){
      const prev=await db.prepare('SELECT stars FROM solo_progress WHERE owner=? AND level=?').bind(owner,l.previous).first();
      check(prev?.stars,'Termine le niveau précédent.',409);
    }
    // Replay the input instead of accepting a score supplied by the device.
    // Older runs can improve a record but cannot overwrite a newer checkpoint.
    const stars=Campaign.stars(l,s).filter(Boolean).length;
    const row=await db.prepare(`INSERT INTO solo_progress(owner,level,stars,record,attempt,stamp)
      VALUES(?,?,?,?,?,?) ON CONFLICT(owner,level) DO UPDATE SET
      stars=max(stars,excluded.stars),
      record=CASE WHEN record IS NULL OR excluded.record<record THEN excluded.record ELSE record END,
      attempt=CASE WHEN excluded.stamp>=stamp THEN excluded.attempt ELSE attempt END,
      stamp=max(stamp,excluded.stamp) RETURNING level,stars,record,attempt,stamp`)
      .bind(owner,level,stars,s.won?s.turn:null,s.won?'':steps,Math.min(now,stamp)).first();
    return {now,row};
  }
  if(b.action==='list'){
    const local=await db.prepare('SELECT id,rev,updated,state FROM hot_seat_saves WHERE owner=?').bind(owner).all();
    const online=await db.prepare('SELECT code,rev,host,state,expiry FROM duels WHERE (host=? OR guest=?) AND expiry>?').bind(owner,owner,now).all();
    const saves=local.results.map(row=>({...row,state:JSON.parse(row.state)}));
    for(const row of online.results){
      const room=JSON.parse(row.state);
      const seat=row.host===owner?0:1;
      // Normal duel polling commits timeouts via the same revision check as moves.
      timeout(room,now);
      saves.push({id:row.code,updated:row.expiry-RETAIN,view:view(room,seat,row.code,row.rev,now)});
    }
    const campaign=await db.prepare('SELECT level,stars,record,attempt,stamp FROM solo_progress WHERE owner=? ORDER BY level').bind(owner).all();
    return {saves,now,campaign:campaign.results};
  }
  const {id,rev}=b;
  check(typeof id==='string');
  if(b.action==='remove'&&/^[A-Z2-9]{6}$/.test(id)){
    const result=await db.prepare('UPDATE duels SET host=CASE WHEN host=? THEN NULL ELSE host END, guest=CASE WHEN guest=? THEN NULL ELSE guest END, rev=rev+1 WHERE code=? AND (host=? OR guest=?)').bind(owner,owner,id,owner,owner).run();
    check(result.meta.changes,'Partie introuvable.',404);
    return {removed:true,now};
  }
  check(/^local-[a-f0-9]{20}$/.test(id)&&int(rev,Number.MAX_SAFE_INTEGER));
  if(b.action==='remove'){
    const result=await db.prepare('DELETE FROM hot_seat_saves WHERE owner=? AND id=? AND rev=?').bind(owner,id,rev).run();
    check(result.meta.changes,'Partie modifiée. Actualise la liste.',409);
    return {removed:true,now};
  }
  check(b.action==='save');
  checkHotSeat(b.state);
  const data=JSON.stringify(b.state);
  const result=rev===0?
    await db.prepare('INSERT OR IGNORE INTO hot_seat_saves(owner,id,rev,updated,state) VALUES (?,?,1,?,?)').bind(owner,id,now,data).run():
    await db.prepare('UPDATE hot_seat_saves SET state=?,updated=?,rev=rev+1 WHERE owner=? AND id=? AND rev=?').bind(data,now,owner,id,rev).run();
  if(!result.meta.changes){
    // Retrying an acknowledged write after losing its response is safe.
    const current=await db.prepare('SELECT rev,state,updated FROM hot_seat_saves WHERE owner=? AND id=?').bind(owner,id).first();
    check(current&&current.state===data,'Cette partie a changé sur un autre appareil.',409);
    return {rev:current.rev,updated:current.updated,now};
  }
  return {rev:rev+1,updated:now,now};
}

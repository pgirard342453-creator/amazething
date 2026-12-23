// game.js is prepended by scripts/build.mjs so all rules are shared with Hot Seat.
const HOUR=3600000, RETAIN=720*HOUR, SETUP=24*HOUR, TURN=48*HOUR;
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>alphabet[n%32]).join('');
const check=(condition,message='Requête incorrecte.',status=400)=>{
  if(!condition) throw Object.assign(new Error(message),{status});
};
const int=(n,max,min=0)=>Number.isInteger(n)&&n>=min&&n<=max;
function label(name){
  check(typeof name==='string'&&name.trim().length>0&&name.length<=18&&!/[\u0000-\u001f]/.test(name),'Choisis un pseudo de 1 à 18 caractères.');
  return name.trim();
}
function params(c){
  const {width:w,height:h,wallTarget,monsterTarget,trapTarget,movingMonsters}=c||{};
  check(int(w,20,4)&&int(h,20,4)&&int(wallTarget,2*w*h-w-h-1)&&[0,2].includes(trapTarget)&&int(monsterTarget,w*h-2-trapTarget)&&typeof movingMonsters==='boolean','Paramètres de partie invalides.');
  return {width:w,height:h,wallTarget,monsterTarget,trapTarget,movingMonsters:movingMonsters&&monsterTarget>0};
}
// Only accept legal cells, distinct objects and interior wall segments.
function readMaze(c,data,finished){
  const occupied=new Set();
  const point=pt=>{
    check(pt&&int(pt.x,c.width-1)&&int(pt.y,c.height-1)&&!occupied.has(cellKey(pt)),'Cases incorrectes ou superposées.');
    occupied.add(cellKey(pt));return {x:pt.x,y:pt.y};
  };
  check(data&&Array.isArray(data.traps)&&Array.isArray(data.monsters)&&data.walls&&typeof data.walls==='object');
  const m={start:data.start?point(data.start):null,goal:data.goal?point(data.goal):null,
    traps:data.traps.map(point),monsters:data.monsters.map(point),walls:{}};
  for(const key of Object.keys(data.walls)){
    const [sx,sy,d]=key.split(','), x=Number(sx), y=Number(sy);
    check((d==='H'||d==='V')&&key===edgeKey(x,y,d)&&int(x,c.width-1-(d==='V'))&&int(y,c.height-1-(d==='H')),'Mur hors grille.');
    m.walls[key]=true;
  }
  if(finished) check(m.start&&m.goal&&m.monsters.length===c.monsterTarget&&m.traps.length===c.trapTarget&&
    Object.keys(m.walls).length===c.wallTarget&&mazeSolvable(c.width,c.height,m)&&
    m.traps.every(t=>trapHasOpenEdge(c.width,c.height,m,t)&&trapEscapable(c.width,c.height,m,t)),
    'Ce labyrinthe est incomplet ou bloqué.');
  return m;
}
function setup(room,now){
  room.game={...startGame(room.config),phase:'build'};
  room.ready=[false,false];room.edits=[0,0];room.logs=[[],[]];room.result=null;
  room.setupStartedAt=now;room.deadline=now+SETUP;room.reason=null;room.offer=null;
}
function launch(room,now){
  const first=crypto.getRandomValues(new Uint8Array(1))[0]%2;
  room.game={...replay(room.game),active:first,phase:'play',log:[]};
  room.logs=[[room.config.names[first]+' commence.'],[room.config.names[first]+' commence.']];
  room.deadline=now+TURN;room.result=null;room.reason=null;room.offer=null;
}
function timeout(room,now){
  if(!room.deadline||now<room.deadline)return false;
  const g=room.game;
  if(g.phase==='play'){
    g.phase='end';g.winner=1-g.active;room.reason='timeout';room.result=null;
  }else if(g.phase==='build'||g.phase==='lobby'){
    room.reason=g.phase;g.phase='expired';
  }else return false;
  room.deadline=null;return true;
}
function act(r,p,b,now){
  const g=r.game;
  const stale='La partie a changé. Synchronisation en cours.';
  check(b.round===r.round,stale,409);
  if(['draft','ready','undo'].includes(b.action)){
    check(g.phase==='build'&&r.edits[p]===b.edit,stale,409);
    if(b.action==='undo'){
      check(r.ready[p],stale,409);
      r.ready[p]=false;
    }else{
      check(!r.ready[p],stale,409);
      g.mazes[p]=readMaze(r.config,b.maze,b.action==='ready');
      r.ready[p]=b.action==='ready';
    }
    r.edits[p]++;
    if(r.ready.every(Boolean))launch(r,now);
    return;
  }
  if(b.action==='move'){
    check(g.phase==='play'&&p===g.active&&b.turn===g.turns,stale,409);
    check(['N','S','E','W'].includes(b.dir));
    const next=applyMove(g,b.dir);
    r.logs[p]=[next.log[0],...r.logs[p]].slice(0,30);
    r.result=next.lastMove;
    r.game={...next,log:[],lastMove:null,phase:next.lastMove.won?'end':'play',active:1-p};
    r.deadline=next.lastMove.won?null:now+TURN;
    return;
  }
  check(g.phase==='end'&&r.offer?.id===b.offerId,stale,409);
  if(b.action==='offer'){
    check(!r.offer&&['same','fresh'].includes(b.kind),stale,409);
    r.offer={id:crypto.randomUUID(),by:p,kind:b.kind};
  }else if(b.action==='accept'){
    check(r.offer&&r.offer.by!==p,stale,409);r.round++;
    if(r.offer.kind==='same')launch(r,now);else setup(r,now);
  }else if(b.action==='decline'){
    check(r.offer,stale,409);r.offer=null;
  }else check(false);
}
// Shape replies explicitly. Never send the opponent's hidden map, log or access key.
function view(r,p,code,version,now){
  const g=r.game, me=g.playerStates[p],them=1-p;
  const v={code,version,now,seat:p,round:r.round,deadline:r.deadline,reason:r.reason,
    config:r.config,phase:g.phase,ready:r.ready,edit:r.edits[p],turns:g.turns,
    active:g.active,offer:r.offer,log:r.logs[p]};
  if(g.phase==='build')v.own=g.mazes[p];
  if(g.phase==='play'){
    const {start,goal}=g.mazes[them];
    v.explored={start,goal};v.player=me;
    v.mobile=g.movingMonsters?g.monstersLive[them]:[];
    // The observer designed this maze. Only the other pawn's current cell is shared.
    const own=g.mazes[p];
    v.watch={map:{...own,monsters:g.movingMonsters?g.monstersLive[p]:own.monsters},
      pos:g.playerStates[them].pos};
    if(r.result?.player===p)v.result=r.result;
  }
  if(g.phase==='end'){
    v.mazes=g.mazes;v.players=g.playerStates;v.winner=g.winner;
  }
  return v;
}
async function handle(db,b,now,owner=null){
  const link=b.action==='link';
  if(link)check(owner,'Connexion requise.',401);
  if(!owner||link)check(typeof b.key==='string'&&/^[a-f0-9]{48}$/.test(b.key));
  if(b.action==='create'){
    const cfg={...params(b.config),names:[label(b.name),'Joueur 2']};
    const r={keys:[owner?null:b.key],config:cfg,round:1};setup(r,now);
    r.game.phase='lobby';r.deadline=now+24*HOUR;
    for(let i=0;i<5;i++){
      const code=randomCode();
      const res=await db.prepare('INSERT OR IGNORE INTO duels(code,rev,state,expiry,host) VALUES (?,1,?,?,?)').bind(code,JSON.stringify(r),now+RETAIN,owner).run();
      if(res.meta.changes)return view(r,0,code,1,now);
    }
    check(false,'Création indisponible. Réessaie.',503);
  }
  check(typeof b.code==='string'&&/^[A-Z2-9]{6}$/.test(b.code),'Code incorrect.');
  const code=b.code;
  // Optimistic, atomic compare-and-swap allows simultaneous independent drafts.
  for(let i=0;i<5;i++){
    const row=await db.prepare('SELECT state,rev,host,guest FROM duels WHERE code=? AND expiry>?').bind(code,now).first();
    check(row,'Partie introuvable ou expirée.',404);
    const r=JSON.parse(row.state),owners=[row.host,row.guest];
    const p=owner&&!link?owners.indexOf(owner):r.keys.indexOf(b.key);
    let seat=p;
    const expired=timeout(r,now);
    // Preserve the time already spent building in a still-active v0.12 room.
    const upgrading=r.game.phase==='build'&&r.setupStartedAt==null;
    if(upgrading){
      r.setupStartedAt=r.deadline-10*60000;
      r.deadline=r.setupStartedAt+SETUP;
    }
    if(b.action==='join'&&p<0){
      check(r.game.phase==='lobby','Invitation expirée ou partie déjà complète.',409);
      r.config.names[1]=label(b.name);r.keys.push(owner?null:b.key);seat=1;owners[1]=owner;setup(r,now);
    }else if(link){
      check(p>=0,'Sauvegarde locale incorrecte.',403);
      check(owners[1-p]!==owner&&(!owners[p]||owners[p]===owner),'Cette partie est déjà associée à un compte.',409);
      owners[p]=owner;
    }else{
      check(p>=0,'Cette place est réservée au compte ou au navigateur d’origine.',403);
      if(!expired){
        if(b.action==='read'||b.action==='join'){
          if(!upgrading){
            if(b.version===row.rev)return {same:true,now,version:row.rev};
            return view(r,p,code,row.rev,now);
          }
        }else act(r,p,b,now);
      }
    }
    const result=await db.prepare('UPDATE duels SET state=?, rev=rev+1, expiry=?,host=?,guest=? WHERE code=? AND rev=?')
      .bind(JSON.stringify(r),now+RETAIN,...owners,code,row.rev).run();
    if(result.meta.changes)return view(r,seat,code,row.rev+1,now);
  }
  check(false,'La partie évolue. Réessaie.',409);
}
async function api(request,env,path){
  const json=(obj,status=200)=>Response.json(obj,{status,headers:{'cache-control':'private, no-store','vary':'Cookie'}});
  try{
    const origin=request.headers.get('origin');
    check(!origin||origin===new URL(request.url).origin,'Origine non autorisée.',403);
    check([null,'same-origin','none'].includes(request.headers.get('sec-fetch-site')),'Origine non autorisée.',403);
    if(path==='/api/account'){
      check(request.method==='GET');
      return json({profile:await accountId(request)});
    }
    check(request.method==='POST'&&request.headers.get('content-type')?.startsWith('application/json'),'Format incorrect.',400);
    const limit=path==='/api/saves'?524288:65536;
    check(Number(request.headers.get('content-length')||0)<limit,'Requête trop grande.',413);
    const input=await request.text();check(input.length<limit,'Requête trop grande.',413);
    let b;try{b=JSON.parse(input)}catch{check(false)}
    check(b&&typeof b==='object');
    let owner=null;
    if(path==='/api/saves'||b.profile!==undefined){
      owner=await accountId(request);
      check(owner&&owner===b.profile,'Session expirée ou compte modifié. Reconnecte-toi.',401);
      if(path==='/api/saves')return json(await accountSaves(env.DB,b,owner,Date.now()));
    }
    const now=Date.now();
    if(b?.action==='create'||Math.random()<0.005){
      await env.DB.prepare('DELETE FROM duels WHERE code IN (SELECT code FROM duels WHERE expiry<=? LIMIT 100)').bind(now).run();
    }
    return json(await handle(env.DB,b,now,owner));
  }catch(err){
    if(!err.status)console.error('Storage:',err.message);
    return json({error:err.status?err.message:'Serveur momentanément indisponible.'},err.status||503);
  }
}

"use strict";
const homeURL='https://a-maze-thing.nicetoucan32.chatgpt.site/';
const offlineBuild=location.protocol==='file:' || window.AMAZE_OFFLINE===true;
const prefix='amaze:012:', ttl=30*86400000;
let current=null, hostMode=false, pending=false, joinCode='', offset=0, syncError=false;
let toastTimer,audioCtx,sweepAt=0,sweepIndex=0;
const guests=new Map();
let sessions=guests;
try{
  for(const key of Object.keys(localStorage)){
    if(!key.startsWith(prefix))continue;
    try{
      const data=JSON.parse(localStorage.getItem(key));
      if(data.updated+ttl<Date.now())localStorage.removeItem(key);
      else if(data.id&&prefix+data.id===key)sessions.set(data.id,data);
    }catch{}
  }
}catch{}
const online=()=>!!current?.view;
const remote=()=>current?.view;
const myTurn=()=>!online()||remote().active===remote().seat;
const ordered=()=>[...sessions.values()].sort((a,b)=>b.updated-a.updated);
const secret=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
function notify(message){
  let box=document.getElementById('toast');
  if(!box){box=document.createElement('div');box.id='toast';box.setAttribute('role','status');document.body.appendChild(box)}
  box.textContent=message;box.hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.hidden=true,4000);
}
function storeGame(slot,touch=true){
  if(touch)slot.updated=Date.now();
  sessions.set(slot.id,slot);
  if(profile){
    if(slot.view)journalDraft(slot);
    else queueHotSeat(slot);
    return;
  }
  try{localStorage.setItem(prefix+slot.id,JSON.stringify(slot))}
  catch{notify('Stockage local indisponible. Garde cet onglet ouvert.')}
}
function persist(){
  if(!current)return;
  if(!online()){
    current.state=S;storeGame(current);return;
  }
  if(S.phase!=='build')return;
  const maze=S.mazes[S.buildPlayer];
  if(JSON.stringify(maze)!==JSON.stringify(current.draft)){
    current.draft=maze;current.dirty=true;
    current.due=Date.now()+320;
  }
  current.step=S.buildStep;storeGame(current,false);
}
function localStart(state){
  current={id:'local-'+secret().slice(0,20)};S=state;render();
}
function awaken(){
  if(music.muted)return;
  try{
    audioCtx??=new AudioContext();
    if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
  }catch{}
}
function chime(message){
  notify(message);
  if(music.muted||!audioCtx||document.hidden)return;
  [523,659,784].forEach((freq,i)=>{
    const tone=audioCtx.createOscillator(),gain=audioCtx.createGain(),t=audioCtx.currentTime+.09*i;
    tone.type='triangle';tone.frequency.value=freq;gain.gain.setValueAtTime(.095,t);gain.gain.exponentialRampToValueAtTime(.001,t+.28);
    tone.connect(gain);gain.connect(audioCtx.destination);tone.start(t);tone.stop(t+.3);
  });
}
function timer(deadline){
  if(!deadline)return '';
  const n=Math.max(0,Math.ceil((deadline-Date.now()-offset)/1000));
  return (n>=3600?Math.floor(n/3600)+' h ':'')+String(Math.floor(n/60)%60).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
}
function clockTag(v){return `<time data-until="${v.deadline}">${timer(v.deadline)}</time>`}
function onlineBar(){
  if(!online())return '';
  const v=remote(),opp=playerName(1-v.seat);
  const title=v.phase==='build'?(v.ready[1-v.seat]?opp+' a validé':'Construction · '+opp):myTurn()?'À toi de jouer':'Tour de '+opp;
  return `<div class="turnline ${myTurn()&&v.phase==='play'?'go':''}"><span>${title}</span>${clockTag(v)}</div>`;
}
function tick(){
  document.querySelectorAll('time[data-until]').forEach(t=>{
    const stamp=Number(t.dataset.until);t.textContent=timer(stamp);
    t.classList.toggle('urgent',stamp-Date.now()-offset<=60000);
  });
}
async function requestGame(body,path='/api/duel'){
  const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),body?12000:4500);
  try{
    const dataBody=body&&JSON.stringify(profile?{...body,profile}:body);
    const r=await fetch(path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json'},body:dataBody,
      credentials:'same-origin',keepalive:!!dataBody&&dataBody.length<24000,cache:'no-store',signal:ctrl.signal});
    if(!r.headers.get('content-type')?.includes('application/json'))throw Error();
    const data=await r.json();
    if(!r.ok)throw Object.assign(new Error(data.error||'Erreur de synchronisation.'),{status:r.status});
    if(data.now)offset=data.now-Date.now();
    return data;
  }catch(err){
    if(err.status===401&&profile)accountExpired();
    if(err.status)throw err;
    throw Error('Connexion interrompue. Vérifie ton réseau puis réessaie.');
  }finally{clearTimeout(timeout)}
}
function hydrate(slot,force=false){
  const v=slot.view,p=v.seat;
  const g={...startGame(v.config),phase:v.phase,active:p,buildPlayer:p,log:v.log,turns:v.turns};
  if(v.phase==='build'){
    if(v.ready[p])g.phase='waiting';
    g.mazes[p]=slot.draft||v.own;
    const m=g.mazes[p];
    g.buildStep=!m.start?'start':!m.goal?'goal':slot.step&& !['start','goal'].includes(slot.step)?slot.step:
      g.wallTarget?'walls':g.monsterTarget?'monsters':g.trapTarget?'traps':'review';
  }
  if(v.phase==='play'){
    g.mazes[1-p]={...emptyMaze(),...v.explored};
    g.playerStates[p]=v.player;
    g.monstersLive[1-p]=v.mobile;
    g.lastMove=v.result||null;
    if(force)lastOrigin=null;
  }
  if(v.phase==='end'){
    g.mazes=v.mazes;g.playerStates=v.players;g.winner=v.winner;
  }
  S=g;render();tick();
}
function receive(slot,v,action,sent){
  const old=slot.view;
  if(v.same||old&&v.version<old.version)return;
  if(v.round!==old?.round||v.phase!=='build'){
    delete slot.draft;delete slot.step;slot.dirty=false;
  }
  if(v.phase==='build'){
    if(action==='draft' && sent!==JSON.stringify(slot.draft))slot.dirty=true;
    else if(!slot.dirty||['draft','ready','undo'].includes(action)||v.ready[v.seat]){
      slot.draft=v.own;slot.dirty=false;
    }
  }
  slot.view=v;storeGame(slot);
  const alert=old&&v.phase==='play'&&v.active===v.seat&&(old.phase!=='play'||old.active!==v.seat||old.round!==v.round);
  if(slot===current){
    if(action==='draft'&&v.phase==='build'&&old.ready[1-v.seat]===v.ready[1-v.seat])return;
    if(old&&dialog.open&&(old.phase!==v.phase||old.round!==v.round))dialog.close();
    hydrate(slot);
  }else if(S.phase==='list')render();
  if(alert)chime('À toi de jouer contre '+v.config.names[1-v.seat]+' !');
  if(old&&v.offer&&!old.offer&&v.offer.by!==v.seat)chime('Revanche proposée par '+v.config.names[1-v.seat]);
}
const inFlight=new Map();
function connection(lost){
  syncError=lost;
  document.body.classList.toggle('disconnected',lost);
  let banner=document.getElementById('connection');
  if(!banner){banner=document.createElement('div');banner.id='connection';banner.textContent='Reconnexion en cours…';document.body.append(banner)}
  banner.hidden=!lost;
}
async function sync(slot,action='read',extra={}){
  if(!slot?.view)return;
  const old=slot.view,code=slot.id;
  const body={action,code,key:slot.key,round:old.round,edit:old.edit,turn:old.turns,offerId:old.offer?.id,...extra};
  // A v0.12 save needs the new spectator data even when no move has been made.
  if(action==='read'&&(old.phase!=='play'||old.watch))body.version=old.version;
  const sent=JSON.stringify(body.maze);
  const task=requestGame(body);
  inFlight.set(code,task);
  try{
    const v=await task;
    if(sessions.get(code)!==slot)return;
    if(slot===current)connection(false);
    receive(slot,v,action,sent);
  }catch(err){
    if(sessions.get(code)!==slot)return;
    if([403,404].includes(err.status)){
      forget(code);
      if(slot===current){current=null;goHome();notify(err.message)}
      else if(S.phase==='list')render();
    }else if(slot===current){
      if(!err.status||err.status>=500)connection(true);
      if(!['draft','read'].includes(action))notify(err.message);
    }
    if(action==='draft'){
      slot.due=Date.now()+3000;
      if(err.status===409){
        slot.dirty=false;
        if(profile)clearJournal(slot.id);
        if(slot===current)notify('Le plan a été modifié ailleurs. Récupération du dernier plan validé.');
      }
    }
    slot.nextCheck=Date.now()+(err.status===409?0:2500);
  }finally{if(inFlight.get(code)===task)inFlight.delete(code)}
}
function busy(value){
  pending=value;
  app.setAttribute('aria-busy',String(value));
}
async function command(action,extra={}){
  if(pending||!online())return;
  const slot=current,round=slot.view.round,turn=slot.view.turns;
  busy(true);
  try{
    await inFlight.get(slot.id)?.catch(()=>{});
    if(slot!==current||round!==slot.view.round||turn!==slot.view.turns)return;
    await sync(slot,action,extra);
  }finally{busy(false)}
}
let pendingJoin;
async function enter(create){
  if(pending)return;
  const name=(create?config.names[0]:document.getElementById('guestName').value).trim()||(create?'Joueur 1':'Joueur 2');
  const code=create?'':document.getElementById('joinCode').value.toUpperCase().replace(/[\s-]/g,'');
  if(!create&&!/^[A-Z2-9]{6}$/.test(code)){notify('Le code comporte six lettres ou chiffres.');return}
  if(!create&&sessions.has(code)){
    if(location.search)history.replaceState(null,'',location.pathname);
    return resume(code);
  }
  if(!pendingJoin||pendingJoin.code!==code)pendingJoin={code,key:secret()};
  const key=pendingJoin.key;busy(true);
  try{
    const v=await requestGame({action:create?'create':'join',key,code,name,config:create?{...config,movingMonsters:!!config.monsterTarget&&config.movingMonsters}:undefined});
    pendingJoin=null;hostMode=false;current=profile?{id:v.code}:{id:v.code,key};receive(current,v,'enter');
    if(location.search)history.replaceState(null,'',location.pathname);
  }catch(err){notify(err.message)}finally{busy(false)}
}
function pulse(){
  if(document.hidden)return;
  tick();
  if(pending)return;
  const now=Date.now();
  if(profile)retrySaves(now);
  if(online()&&remote().deadline&&now+offset>=remote().deadline&&!syncError)current.nextCheck=0;
  if(online()&&!inFlight.has(current.id)){
    const slot=current,v=slot.view;
    if(slot.dirty&&slot.due<=now&&v.phase==='build'&&!v.ready[v.seat]){
      sync(slot,'draft',{maze:slot.draft});slot.nextCheck=now+1200;
    }else if(!slot.nextCheck||slot.nextCheck<=now){
      const ended=v.phase==='end'||v.phase==='expired';
      slot.nextCheck=now+(syncError?4500:ended&&!v.offer?6000:v.phase==='play'&&myTurn()?5000:2000);
      sync(slot);
    }
  }
  if(sweepAt<=now){
    const others=ordered().filter(x=>x.view&&x!==current&&x.view.phase!=='expired'&&!inFlight.has(x.id));
    if(others.length){
      const slot=others[(sweepIndex++)%others.length];
      sync(slot);
    }
    sweepAt=now+Math.max(1500,Math.floor(12000/Math.max(1,others.length)));
  }
}
function resume(id){
  const slot=sessions.get(id);if(!slot)return;
  current=slot;
  if(slot.view){hydrate(slot,true);slot.nextCheck=0;pulse()}
  else{
    S=slot.state;lastOrigin=null;render();
  }
}
function forget(id){
  sessions.delete(id);
  if(profile){clearJournal(id);return}
  try{localStorage.removeItem(prefix+id)}catch{}
}
function returnHome(){
  if(current){
    persist();
    if(current.dirty&&!inFlight.has(current.id))sync(current,'draft',{maze:current.draft});
  }
  if(dialog.open)dialog.close();
  current=null;hostMode=false;joinCode='';lastOrigin=null;connection(false);
  if(location.search&&!offlineBuild)history.replaceState(null,'',location.pathname);
  S=newGameState();render();
}
function startSessionWatch(){
  const url=new URL(location.href);
  if(!offlineBuild){
    if(url.searchParams.has('join')){S.phase='join';joinCode=url.searchParams.get('join').slice(0,6).toUpperCase()}
    if(url.searchParams.has('create')){hostMode=true;S.phase='config'}
  }
  setInterval(pulse,500);
  function refresh(){
    if(document.hidden)return;
    if(online())current.nextCheck=0;
    if(profile&&!current&&!pending)refreshAccount();
    pulse();
  }
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('online',refresh);
  window.addEventListener('pagehide',()=>{
    persist();
    if(current?.dirty&&!inFlight.has(current.id))sync(current,'draft',{maze:current.draft});
  });
}

function lobby(){
  const v=remote(),url=location.origin+location.pathname+'?join='+v.code;
  const qr=qrcode(0,'M');qr.addData(url);qr.make();
  return `<section class="panel invite stack">
    <h1 class="ornament">Inviter un joueur</h1>
    <p>Transmets ce code ou fais scanner le QR code.</p>
    <div class="code">${v.code}</div>
    <div class="qr">${qr.createSvgTag({cellSize:4,margin:16,scalable:true})}</div>
    <div class="invite-buttons">${btn('copy','Copier le code','secondary') }${btn('share','Partager le lien')}</div>
    <div class="small">Invitation valable encore ${clockTag(v)}</div>
    <p class="waiting-label">En attente du deuxième joueur…</p>
    <p class="small">Dès son arrivée, vous aurez 24 h pour valider vos deux plans.</p>
    <button class="link" id="home">Retour à l’accueil</button>
  </section>`;
}
async function shareGame(share){
  const code=remote().code,link=location.origin+location.pathname+'?join='+code;
  if(share&&navigator.share){
    try{await navigator.share({title:'A Maze Thing',text:'Rejoins mon duel avec le code '+code,url:link});return}
    catch(e){if(e.name==='AbortError')return}
  }
  try{await navigator.clipboard.writeText(share?link:code);notify(share?'Lien copié !':'Code copié !')}
  catch{modal('Copie manuelle',`<input class="manual" readonly value="${esc(share?link:code)}">`);dialog.querySelector('input').select()}
}
function joinScreen(){
  return `<section class="panel stack">
    <h1 class="ornament">Rejoindre un duel</h1>
    ${face(1)}
    <label class="field">Ton pseudo<input id="guestName" maxlength="18" placeholder="Joueur 2" autocomplete="nickname"></label>
    <label class="field">Code de la partie<input id="joinCode" class="code" maxlength="8" autocapitalize="characters" spellcheck="false" placeholder="K7M4XP" autocomplete="off" value="${esc(joinCode)}"></label>
    <p>Une fois le duo réuni, vous aurez 24 h pour construire vos labyrinthes.</p>
    ${profile?'<p class="small">Cette partie sera liée à ton compte.</p>':'<button class="link" id="loginJoin">'+icon('cloud')+' Se connecter avant de rejoindre</button>'}
    ${btn('joinNow','Rejoindre la partie')}
  </section>`;
}
function waiting(){
  return `<section class="panel stack">
    ${face(remote().seat)}
    <h1>Plan validé !</h1>
    <p>${playerName(1-remote().seat)} prépare son labyrinthe.</p>
    <div class="code">${clockTag(remote())}</div>
    <p class="small">Tu peux encore modifier ton plan jusqu’à la validation adverse. Le chrono continue.</p>
    ${btn('undo','Modifier mon plan','secondary')}
    <button id="home" class="link">Retour à l’accueil</button>
  </section>`;
}
function expired(){
  return `<section class="panel stack"><h1>Temps écoulé</h1>
    <p>${remote().reason==='lobby'?'Cette invitation a expiré après 24 h.':'Les deux plans devaient être validés en 24 h. Le duel est annulé.'}</p>
    ${btn('create','Créer un autre duel') }${btn('home','Retour à l’accueil','secondary')}</section>`;
}
function sessionTitle(slot){
  const v=slot.view;
  return v?esc(v.config.names[1-v.seat])+' · '+v.code:slot.state.names.map(esc).join(' / ');
}
function statusText(slot){
  const v=slot.view;
  if(!v)return {build:'Construction',handoffBuild:'Construction',end:'Terminée',moveResult:'Résultat du tour'}[slot.state.phase]||'Tour '+(slot.state.turns+1);
  return {lobby:'Invitation envoyée',expired:'Expirée',build:v.ready[v.seat]?'Plan validé':'Construction',
    play:v.active===v.seat?'À toi de jouer':'Tour adverse',end:v.offer?'Revanche proposée':'Terminée'}[v.phase];
}
function listGames(){
  return `<section class="panel stack saves"><h1 class="ornament">Mes parties</h1>
    ${profile?cloudSummary():''}
    ${ordered().map(slot=>{
      const v=slot.view;
      return `<div class="save"><button data-open="${esc(slot.id)}">
        <small>${v?'En ligne':'Hot Seat'} · ${v?v.config.width:slot.state.width} × ${v?v.config.height:slot.state.height}</small>
        <strong>${sessionTitle(slot)}</strong><span>${statusText(slot)} ${v?.deadline?'· '+clockTag(v):''}</span>
      </button><button class="forget" data-forget="${esc(slot.id)}" aria-label="${profile?'Retirer du compte':'Retirer de cet appareil'}">${icon('close')}</button></div>`
    }).join('')||'<p>Aucune partie enregistrée.</p>'}
    <p class="small">${profile?'Les duels en ligne expirent après 30 jours d’inactivité. Les parties Hot Seat restent sur ton compte.':'Les sauvegardes restent liées à ce navigateur. Elles expirent après 30 jours d’inactivité.'}</p>
    ${!offlineBuild?'<button class="link" id="account">'+icon('cloud')+(profile?' Mon compte':' Sauvegarder sur un compte')+'</button>':''}
    <button class="link" id="home">Retour à l’accueil</button></section>`;
}
function showMaps(i=0){
  const previous=S.buildPlayer,step=S.buildStep;
  S.buildPlayer=i;S.buildStep='review';
  const map=board(true);
  S.buildPlayer=previous;S.buildStep=step;
  modal('Les deux labyrinthes',`<div class="map-tabs">${[0,1].map(n=>`<button data-map="${n}" aria-pressed="${i===n}">${playerName(n)}</button>`).join('')}</div>
  <div class="reveal-map">${map}</div><p class="small">Plan de départ de ${playerName(i)}, exploré par ${playerName(1-i)}.</p>`);
}
function rematches(){
  const offer=remote()?.offer;
  if(!offer)return `${btn('replay','Revanche · mêmes grilles')}${btn('fresh','Revanche · nouvelles grilles','secondary')}`;
  const mine=offer.by===remote().seat;
  return `<p>${mine?'Demande envoyée':playerName(offer.by)+' propose une revanche'} · ${offer.kind==='same'?'mêmes grilles':'nouvelles grilles'}</p>
    ${mine?'':btn('accept','Accepter la revanche')}
    ${btn('decline',mine?'Annuler ma demande':'Décliner','secondary')}`;
}
function onlineClick(b){
  if(pending)return true;
  if(accountClick(b))return true;
  if(b.dataset.open){resume(b.dataset.open);return true}
  if(b.dataset.map!==undefined){showMaps(Number(b.dataset.map));return true}
  if(b.dataset.forget){
    const id=b.dataset.forget;
    modal('Retirer la sauvegarde ?',`<p>Tu ne pourras plus reprendre cette partie sur cet appareil.</p>
      ${btn('dismiss','Conserver')}<button class="link" data-remove="${esc(id)}">Retirer de cet appareil</button>`);return true;
  }
  if(b.dataset.remove){
    forget(b.dataset.remove);dialog.close();render();return true;
  }
  switch(b.id){
    case 'create':case 'join':
      if(offlineBuild){window.open(homeURL+(b.id==='create'?'?create':'?join='),'_blank','noopener');return true}
      current=null;hostMode=b.id==='create';S={...newGameState(),phase:hostMode?'config':'join'};render();return true;
    case 'joinNow':enter(false);return true;
    case 'copy':case 'share':shareGame(b.id==='share');return true;
    case 'list':current=null;S={...newGameState(),phase:'list'};render();if(profile)refreshAccount();pulse();return true;
    case 'maps':showMaps();return true;
    case 'undo':case 'accept':case 'decline':command(b.id);return true;
    case 'validate':if(online()){command('ready',{maze:S.mazes[S.buildPlayer]});return true}break;
    case 'startBtn':if(hostMode){enter(true);return true}break;
    case 'replay':case 'fresh':
      if(online())command('offer',{kind:b.id==='fresh'?'fresh':'same'});
      else localStart(b.id==='fresh'?startGame(S):replay(S));
      return true;
  }
  return false;
}

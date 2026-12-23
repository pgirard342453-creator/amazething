"use strict";
const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const music = new Audio('crypt.mp3');
music.loop = true;
music.volume = .35;
let S = newGameState();
const config = {names:['Joueur 1','Joueur 2'], width:8, height:8, wallTarget:16, monsterTarget:1, trapTarget:0, movingMonsters:false};
let manualWalls = false;
let lastOrigin = null;
let zoom = false;
let watching = false;
const watchedMaze = () => watching && online() && S.phase==='play' ? remote().watch : null;
const colors = ['#52f8ff','#ff868e'];
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const playerName = n => esc(S.names[n]);

// Pixel icons drawn on a 20-unit grid.
const paths = {
  cloud:'M6 3h7v2h2v3h3v2h2v5h-2v2H2v-2H0V9h2V7h2V5h2zm1 2v2H6v2H3v2H2v3h2v1h12v-1h2v-3h-2v-1h-3V7h-2V5z',
  zoom:'M4 1h8v2h2v2h2v7h-2v2h2v2h2v2h-3v-2h-2v-2H4v-2H2V4h2zm1 3v7h8V4zM8 5h2v2h2v1h-2v2H8V8H6V7h2z',
  globe:'M6 1h8v2h3v3h2v8h-2v3h-3v2H6v-2H3v-3H1V6h2V3h3zM4 6v3h2V5H5v1zm5-2v5h2V4zm5 1v4h2V6h-1V5zM4 11v3h1v1h1v-4zm5 0v5h2v-5zm5 0v4h1v-1h1v-3z',
  sound:'M1 7h4V5h2V3h3v14H7v-2H5v-2H1z M12 7h2v6h-2z M15 4h2v2h2v8h-2v2h-2v-3h2V7h-2z',
  silent:'M1 7h4V5h2V3h3v14H7v-2H5v-2H1z M12 7h2v2h2V7h2v2h-2v2h2v2h-2v-2h-2v2h-2v-2h2V9h-2z',
  menu:'M2 3h16v3H2zM2 9h16v3H2zM2 15h16v3H2z',
  close:'M3 3h3v2h2v2h4V5h2V3h3v3h-2v2h-2v4h2v2h2v3h-3v-2h-2v-2H8v2H6v2H3v-3h2v-2h2V8H5V6H3z',
  back:'M2 9h2V7h2V5h2V3h3v3H9v2H8v1h10v3H8v1h1v2h2v3H8v-2H6v-2H4v-2H2z',
  book:'M1 3h6v1h2v13H7v-1H1z M11 4h2V3h6v13h-6v1h-2z',
  play:'M4 2h3v2h3v2h3v2h3v4h-3v2h-3v2H7v2H4z',
  people:'M4 3h5v6H4zM1 12h2v-2h7v2h2v5H1zM12 5h4v5h-4zM13 11h4v2h2v4h-5v-5h-1z',
  crown:'M1 4h2v2h2v2h2V6h1V4h1V2h2v2h1v2h1v2h2V6h2V4h2v5h-1v5H2V9H1z M2 15h16v2H2z',
  check:'M2 10h3v2h2v2h1v-2h2v-2h2V8h2V6h2V4h3v4h-2v2h-2v2h-2v2h-2v2H9v2H6v-2H4v-2H2z',
  wall:'M1 3h8v4H1z M10 3h9v4h-9z M1 8h4v4H1z M6 8h8v4H6z M15 8h4v4h-4z M1 13h8v4H1z M10 13h9v4h-9z',
  width:'M0 9h2V7h2V5h2v4h8V5h2v2h2v2h2v2h-2v2h-2v2h-2v-4H6v4H4v-2H2v-2H0z',
  height:'M9 0h2v2h2v2h2v2h-4v8h4v2h-2v2h-2v2H9v-2H7v-2H5v-2h4V6H5V4h2V2h2z',
  reset:'M2 2h2v3h2V3h9v2h2v2h2v7h-2v2h-2v2H5v-2H3v-3h3v2h8v-2h2V8h-2V6H8v2h2v2H2z',
  scroll:'M4 2h13v2h2v4h-3V5h-1v11h-2v2H2v-2H1v-4h3zm2 3v2h7V5zm0 4v2h7V9zm-3 5v2h9v-2z',
  move:'M2 4h3v2h2v2h2v4H7v2H5v2H2v-3h2v-2h2V9H4V7H2z M10 4h3v2h2v2h2v4h-2v2h-2v2h-3v-3h2v-2h2V9h-2V7h-2z'
};
function icon(kind){
  return `<svg aria-hidden="true" class="icon" viewBox="0 0 20 20" fill="currentColor" fill-rule="evenodd"><path d="${paths[kind]}"/></svg>`;
}

// Atlas of original pixel art. Coordinates are in the 1024 × 1536 source.
const atlas = {
  monster:[221,457,86,87], trap:[723,657,81,81], goal:[814,350,97,103],
  start:[122,1051,78,62], clock:[647,211,55,72], crash:[822,217,72,65],
  rock:[411,443,107,21], pad:[320,1154,385,368],
  tile0:[216,356,92,91], tile1:[615,748,92,86], tile2:[315,552,92,90],
  tile3:[518,650,90,90], tile4:[214,945,95,89], tile5:[715,357,92,90],
  brick:[142,321,69,29], gem:[488,1304,47,51]
};
function texture(name) {
  const [x,y,w,h]=atlas[name];
  return `background-size:${102400/w}% ${153600/h}%;background-position:${100*x/(1024-w)}% ${100*y/(1536-h)}%;`;
}
function art(type) {
  return `<i class="art ${type}" aria-hidden="true" style="${texture(type)}"></i>`;
}
function hero(n) { return `<i class="hero hero${n}" aria-hidden="true"></i>`; }
function face(n) { return `<span class="portrait" style="--player:${colors[n]}">${hero(n)}</span>`; }
function btn(id,label,cls='primary',more=''){
  return `<button id="${id}" class="btn ${cls}" ${more}><span>${label}</span></button>`;
}
const square=(id,key,label)=>`<button id="${id}" class="square" title="${label}" aria-label="${label}">${icon(key)}</button>`;
function soundButton(){
  return square('music',music.muted?'silent':'sound',music.muted?'Activer la musique':'Couper la musique');
}
function logo(){return '<div class="brand" role="img" aria-label="A Maze Thing"></div>'}
function topbar(){
  return `<header>${['atlas','soloResult','account','config','list','join','lobby','expired','end'].includes(S.phase)?square('home','back','Retour au titre'):square('menu','menu','Menu du jeu')}${logo()}${soundButton()}</header>`;
}
function home(){
  return `<section class="home">
    <div class="landscape"></div><div class="embers"></div>
    ${offlineBuild?'':`<button class="account-access" id="account" aria-label="${profile?'Mon compte':'Se connecter'}">${icon('cloud')}<span>${profile?'Mon compte':'Connexion'}</span></button>`}
    ${soundButton()}
    <div class="title">${logo()}<h1 class="ornament">La Crypte des braises</h1></div>
    <div class="actions">
      ${btn('solo',SoloArt.sprite('echo')+' Aventure solo','primary')}
      ${btn('playBtn',icon('people')+' Hot Seat','secondary')}
      ${btn('create',icon('globe')+' Créer une partie en ligne','secondary')}
      ${btn('join',icon('play')+' Rejoindre une partie','secondary')}
    </div>
    <div class="home-links">
      ${sessions.size||profile?'<button id="list" class="link">'+icon('scroll')+' Reprendre une partie</button>':''}
      <button class="link" id="rules">${icon('book')} Règles du jeu</button>
    </div>
    <footer><span>v${GAME_VERSION}</span></footer>
  </section>`;
}
function setting(id,title,img,min,max){
  return `<div class="setting"><span>${img}${title}</span>
    <div class="step"><button data-step="${id}" data-d="-1" aria-label="${title} : diminuer" ${config[id]<=min?'disabled':''}>−</button>
    <output>${config[id]}</output>
    <button data-step="${id}" data-d="1" aria-label="${title} : augmenter" ${config[id]>=max?'disabled':''}>+</button></div></div>`;
}
function monsterHelp(){
  return `<button type="button" id="monsterHelp" aria-label="Aide sur les monstres mobiles"
    aria-expanded="false" aria-describedby="monsterTip" aria-controls="monsterTip"><span aria-hidden="true">i</span></button>
    <span role="tooltip" id="monsterTip" hidden>
      <strong>Mobiles</strong> · Visibles sur la carte, ils se déplacent au hasard à chaque tour où tu avances.
      <br><strong>Immobiles</strong> · Cachés jusqu’à ce que tu les rencontres, ils restent sur leur case.
    </span>`;
}
function setMonsterHelp(open,pinned=false){
  const b=document.getElementById('monsterHelp');
  if(!b)return;
  b.setAttribute('aria-expanded',String(open));
  b.toggleAttribute('data-pinned',pinned);
  document.getElementById('monsterTip').hidden=!open;
}
function toggle(id,label,img,checked,disabled=false){
  return `<div class="setting"><span>${img}${label}${id==='mmToggle'?monsterHelp():''}</span>
  <button class="toggle" role="switch" aria-label="${label}" aria-checked="${checked}" id="${id}" ${disabled?'disabled':''}>${checked?'Oui':'Non'}</button></div>`;
}
const area=()=>config.width*config.height;
const maxWalls=()=>area()*2-config.width-config.height-1;
function settings(){
  return `<section class="panel setup">
   <h1 class="ornament">${hostMode?'Duel en ligne':'Hot Seat'}</h1>
   <div class="names">${(hostMode?[0]:[0,1]).map(n=>`<label class="name" style="--player:${colors[n]}">${face(n)}<input id="n${n+1}" maxlength="18" autocomplete="off" aria-label="${hostMode?'Ton pseudo':'Nom du joueur '+(n+1)}" placeholder="Joueur ${n+1}" value="${esc(config.names[n])}"></label>`).join('')}</div>
   <div class="settings">
    ${setting('width','Largeur',icon('width'),4,20)}
    ${setting('height','Hauteur',icon('height'),4,20)}
    ${setting('wallTarget','Murs',icon('wall'),0,maxWalls())}
    ${setting('monsterTarget','Monstres',art('monster'),0,area()-2-config.trapTarget)}
    ${toggle('mmToggle','Monstres mobiles',icon('move'),config.monsterTarget>0 && config.movingMonsters,!config.monsterTarget)}
    ${toggle('traps','Paire de trappes',art('trap'),config.trapTarget===2,config.monsterTarget>area()-4)}
   </div>
   <div class="row"><button id="resetWalls" class="link">${icon('reset')} Murs par défaut (${Math.round(area()/4)})</button>
   <button id="rules" class="link">${icon('book')} Règles</button></div>
   ${hostMode?'<p class="small">Après l’arrivée de ton adversaire, vous aurez 24 h pour construire, puis 48 h par tour.</p>':''}
   ${btn('startBtn',hostMode?'Créer un code':'Entrer dans le donjon')}
  </section>`;
}
function resizeConfig(id,d){
  config[id]+=d;
  if(id==='wallTarget') manualWalls=true;
  config.wallTarget=manualWalls?Math.min(maxWalls(),config.wallTarget):Math.round(area()/4);
  config.monsterTarget=Math.min(config.monsterTarget,area()-2-config.trapTarget);
  render();
}
function pass(){
  const build=S.phase==='handoffBuild', n=build?S.buildPlayer:S.active;
  return `<section class="handoff center" style="--player:${colors[n]}">
    <div class="effigy">${hero(n)}</div>
    <div class="ornament kicker">${build?'Construction secrète':'Exploration'}</div>
    <h1>À toi, <em>${playerName(n)}</em> !</h1>
    <p>${build?`Crée le labyrinthe de ${playerName(1-n)} à l’abri des regards.`:`Tu explores le labyrinthe de ${playerName(1-n)}.${S.movingMonsters?' Attention aux monstres mobiles !':''}`}</p>
    ${btn('ready',build?'Construire mon labyrinthe':'Voir ma carte')}
  </section>`;
}
function at(c){return `left:${c.x*100/S.width}%;top:${c.y*100/S.height}%;`}
function delta(from,to){return `--dx:${(from.x-to.x)*100}%;--dy:${(from.y-to.y)*100}%;`}
function trail(cells){
  if(!cells || cells.length<2) return '';
  const d=cells.map((c,i)=>{
    const prev=cells[i-1];
    const jump=!prev || Math.abs(c.x-prev.x)+Math.abs(c.y-prev.y)>1;
    return (jump?'M':'L')+(c.x+.5)+' '+(c.y+.5);
  }).join(' ');
  return `<svg class="trail" viewBox="0 0 ${S.width} ${S.height}" aria-hidden="true"><path d="${d}" stroke-width=".08" stroke-dasharray=".19 .08" fill="none" stroke="var(--player)"/></svg>`;
}
function burst(c,clr,delay=0){
  return `<div class="token burst" style="${at(c)}color:${clr};--delay:${delay}ms">${Array.from({length:10},(_,i)=>`<i style="--spin:${i*36}deg;--speed:${360+(i%3)*110}ms"></i>`).join('')}</div>`;
}
function masonry(w,h){
  const blocks=(n)=>('<i class="art" style="'+texture('brick')+'"></i>').repeat(n);
  return '<div class="trim top">'+blocks(w*2)+'</div><div class="trim bottom">'+blocks(w*2)+'</div>'+
    '<div class="trim left">'+blocks(h*2)+'</div><div class="trim right">'+blocks(h*2)+'</div>';
}
function board(build,watch=null){
  const {width:w,height:h}=S, index=build?S.buildPlayer:1-S.active;
  const maze=watch?.map||S.mazes[index], ps=S.playerStates[S.active], lm=watch?null:S.lastMove;
  const full=build||!!watch;
  const walls=full?maze.walls:ps.revealed;
  const monsters=full?maze.monsters:S.movingMonsters?S.monstersLive[index]:ps.revealedMonsters;
  const traps=full?maze.traps:ps.revealedTraps;
  const edges=build && S.buildStep==='walls';
  const touch=build && !edges && S.buildStep!=='review';
  const cells=[], fences=[], hits=[];
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const c={x,y}, key=cellKey(c), match=pt=>pt && cellKey(pt)===key;
    const type=match(maze.start)?'start':match(maze.goal)?'goal':traps.some(match)?'trap':'';
    const tile=[0,0,3,2,5,0,3,4,0,5,0,3,2,0,1,5,4][(x*7+y*13+x*y*3)%17];
    const tag=touch?'button':'div';
    cells.push(`<${tag} class="cell" style="${texture('tile'+tile)}" ${touch?`data-cell="${key}" aria-label="Colonne ${x+1}, ligne ${y+1}"`:''}>${type?art(type):''}</${tag}>`);
    for(const dir of ['H','V']){
      if(dir==='H'?y===h-1:x===w-1)continue;
      const k=edgeKey(x,y,dir);
      if(!walls[k]&&!edges) continue;
      const point=at({x:x+(dir==='V'?1:0),y:y+(dir==='H'?1:0)});
      if(walls[k]) fences.push(`<div class="fence ${dir}${lm?.edge===k?' reveal':''}" style="${point}"><i class="art" style="${texture('rock')}"></i></div>`);
      if(edges) hits.push(`<button data-edge="${k}" aria-label="Mur ${dir==='V'?'à droite':'en bas'}, colonne ${x+1}, ligne ${y+1}" aria-pressed="${!!walls[k]}" class="edge ${dir}" style="${point}"></button>`);
    }
  }
  let pieces=monsters.map(c=>{
    const move=lm?.monsterMoves?.find(m=>cellKey(m.to)===cellKey(c));
    return `<div class="token enemy ${move?move.teleported?'warp':'slide':''}" style="${at(c)}${move?delta(move.from,c):''}">${art('monster')}</div>`;
  }).join('');
  if(!build){
    const c=watch?watch.pos:ps.pos;
    const mode=lm?({ok:'walk',monster:'warp',trap:'warp',wall:'shake',border:'shake'})[lm.kind]:'';
    pieces+=`<div class="token pawn ${mode}" style="${at(c)}${lm&&lastOrigin?delta(lastOrigin,c):''}">${hero(watch?1-S.active:S.active)}</div>`;
    if(lm){
      if(lm.via==='trap') pieces+=burst(lm.trapCell,'#e994ff')+burst(lm.trapDest,'#a2f6ff',300);
      if(lm.kind==='monster') pieces+=burst(lm.cell,'#ff553b',180);
      if(lm.kind==='wall') pieces+=burst(c,'#ffc460');
      if(lm.won) pieces+=burst(c,'#ffe452',250);
    }
  }
  return `<div class="viewport ${zoom?'zoomed':''}"><div class="frame" style="--w:${w};--h:${h};--ratio:${w/h}">
    ${masonry(w,h)}
    <div class="grid ${edges?'placing':''}">
      ${cells.join('')}${full?'':trail(ps.path)}${fences.join('')}${pieces}${hits.join('')}
    </div></div>
  </div>`;
}
function hud(build,watch=null){
  const n=build?S.buildPlayer:watch?1-S.active:S.active, ps=S.playerStates[n];
  return `<div class="hud">${face(n)}<div class="id">
    <h1>${build?'Plan de ':online()?'':'Tour de '}<em>${playerName(n)}</em></h1>
    <p>${build?'Construction secrète':watch?'Dans ton labyrinthe':'Labyrinthe de '+playerName(1-n)}</p></div>
    ${watch?`<span class="score">${art('clock')}${S.turns}</span>`:build?`<span class="score">${S.width} × ${S.height}</span>`:
    [['clock',S.turns,'Tours'],['crash',ps.collisions,'Collisions'],['monster',ps.eaten,'Captures']].map(([img,num,title])=>`<span class="score" title="${title}" aria-label="${title} : ${num}">${art(img)}${num}</span>`).join('')}
    ${Math.max(S.width,S.height)>10?'<button class="zoom" id="zoom" aria-label="Agrandir le plateau" aria-pressed="'+zoom+'">'+icon('zoom')+(zoom?'1×':'2×')+'</button>':''}
  </div>`;
}
function toolsFor(maze) {
  return [
    ['moveStart','Départ',art('start'),Number(!!maze.start),1],
    ['moveGoal','Sortie',art('goal'),Number(!!maze.goal),1],
    ['walls','Murs',icon('wall'),Object.keys(maze.walls).length,S.wallTarget],
    ['monsters','Monstres',art('monster'),maze.monsters.length,S.monsterTarget],
    ['traps','Trappes',art('trap'),maze.traps.length,S.trapTarget]
  ].filter(([, , , ,target])=>target>0);
}
function buildStatus(maze) {
  if(!maze.start || !maze.goal) return '';
  if(maze.traps.some(c=>!trapHasOpenEdge(S.width,S.height,maze,c)))return 'Libère au moins un côté de chaque trappe.';
  if(maze.traps.some(c=>!trapEscapable(S.width,S.height,maze,c)))return 'Chaque trappe doit permettre de rejoindre le départ.';
  if(!mazeSolvable(S.width,S.height,maze))return 'Sortie bloquée. Libère un passage.';
  return '';
}
function construction(){
  const m=S.mazes[S.buildPlayer], tools=toolsFor(m);
  const step=S.buildStep, started=!!m.goal, error=buildStatus(m);
  const current=({start:'moveStart',goal:'moveGoal'})[step]||step;
  const next=tools.find(([, , ,count,total])=>count!==total);
  const hint={
    review:'Vérifie ton plan, puis valide le labyrinthe.',
    start:'Choisis la case de départ.', goal:'Choisis une autre case pour la sortie.',
    moveStart:'Choisis le nouveau départ.', moveGoal:'Choisis la nouvelle sortie.',
    walls:'Touche la ligne entre deux cases pour ajouter ou retirer un mur.',
    monsters:'Touche une case libre pour y placer un monstre. Retouche-le pour le retirer.',
    traps:m.traps.length===2?'Touche une trappe pour retirer la paire.':'Pose les deux trappes sur des cases libres.'
  }[step];
  return `<section class="arena build" style="--player:${colors[S.buildPlayer]}">
    ${hud(true)}${onlineBar()}
    <div class="hint" role="status">${hint}</div>
    ${board(true)}
    <div class="toolbelt">${tools.map(([id,label,img,n,max])=>`<button data-tool="${id}" class="${current===id?'active':''} ${n===max?'done':''}" ${started?'':'disabled'} aria-pressed="${id===current}" title="${label}">
    <span>${img} ${max===1&&id.startsWith('move')?n?icon('check'):'':n+'/'+max}</span>${label}</button>`).join('')}</div>
    ${started?`<div class="status ${error?'warn':''}">${error||icon('check')+' Passage possible'}</div>
      <div class="row submit">${square('restart','reset','Recommencer ce labyrinthe')}
      ${next?btn('next',next[3]>next[4]?'Retire le surplus':'Placer les '+next[1].toLowerCase(),'primary',`data-next="${next[0]}" ${step===next[0]?'disabled':''}`):btn('validate','Valider le labyrinthe','primary',error?'disabled':'')}</div>`:''}
  </section>`;
}
function pad(){
  return `<div class="dpad"><div class="pad-art">${art('pad')}</div>
    ${Object.entries(DIRS).map(([dir,d])=>`<button data-dir="${dir}" ${myTurn()?"":"disabled"} aria-label="${d.label}" title="${d.label}"></button>`).join('')}</div>`;
}
function result(){
  const lm=S.lastMove;
  const text=lm.won?'Tu as atteint la sortie !':({
    ok:'Tu avances au '+DIRS[lm.dir].name+'.',
    wall:'Mur découvert ! Tu restes sur place.',
    border:'Bord du labyrinthe ! Tu restes sur place.',
    monster:'Un monstre t’a attrapé ! Retour au départ.',
    trap:'Téléportation ! Les deux trappes sont révélées.'
  })[lm.kind];
  const mark=lm.won?icon('crown'):({ok:icon('check'),wall:art('crash'),border:icon('wall'),monster:art('monster'),trap:art('trap')})[lm.kind];
  if(online())return `<span class="last" role="status">${mark} ${text}</span>`;
  return `<div class="result"><p role="status">${mark}${text}</p>
    ${btn('ack',lm.won?'Voir la victoire':'Passer la main à '+playerName(1-S.active))}</div>`;
}
function mapSwitch(watch){
  if(!remote()?.watch)return onlineBar();
  return `<div class="duel-bar">${onlineBar()}
    <div class="perspectives" role="group" aria-label="Parcours affiché">
      <button data-view="mine" aria-pressed="${!watch}" style="--tint:${colors[S.active]}">${hero(S.active)}Mon parcours</button>
      <button data-view="rival" aria-pressed="${!!watch}" style="--tint:${colors[1-S.active]}">${hero(1-S.active)}Adversaire</button>
    </div></div>`;
}
function playControls(watch){
  if(watch)return `<div class="observer">
    <p role="status">Colonne ${watch.pos.x+1} · Ligne ${watch.pos.y+1}</p>
    ${btn('backToMe',icon('back')+' Mon parcours',myTurn()?'primary':'secondary','data-view="mine"')}
  </div>`;
  if(S.phase==='moveResult')return result();
  if(online())return '<div class="netpad">'+pad()+(S.lastMove?result():'')+'</div>';
  return pad();
}
function play(){
  const watch=watchedMaze();
  return `<section class="arena" style="--player:${colors[watch?1-S.active:S.active]}">
    ${hud(false,watch)}${mapSwitch(watch)}${board(false,watch)}
    <div class="controls">${playControls(watch)}</div>
    <div class="row extras">
    <button class="link" id="rules">${icon('book')} Légende</button>
    <button class="link" id="journal">${icon('scroll')} ${watch?'Mon journal':'Journal'}</button></div>
  </section>`;
}
function end(){
  const n=S.winner;
  return `<section class="center victory">
    <div class="effigy" style="--player:${colors[n]}">${hero(n)}${icon('crown')}</div>
    <h1>Victoire de ${playerName(n)} !</h1>
    <p>${remote()?.reason==="timeout"?"Le délai de 48 heures est écoulé.":`La sortie du labyrinthe de ${playerName(1-n)} a été atteinte en ${S.turns} tour${S.turns>1?'s':''}.`}</p>
    <div class="panel recap"><table>
    <thead><tr><th>Explorateur</th><th>Collisions</th><th>Captures</th></tr></thead>
    <tbody>${S.playerStates.map((p,i)=>`<tr><th style="color:${colors[i]}">${playerName(i)}</th><td>${p.collisions}</td><td>${p.eaten}</td></tr>`).join('')}</tbody></table></div>
    <button id="maps" class="link">${icon('wall')} Voir les deux labyrinthes</button>
    ${rematches()}
    <button id="home" class="link">Retour à l’accueil</button>
  </section>`;
}
function modal(title,content) {
  dialog.innerHTML=`${square('close','close','Fermer')}<h2 id="modal-title">${title}</h2>${content}`;
  if(!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
}
function rules(){
  const playing=['play','moveResult'].includes(S.phase);
  modal(playing?'Légende':'Règles du jeu',`
    <div class="guide">
    <p>Chacun construit en secret un labyrinthe pour l’autre. Le premier qui atteint la sortie adverse gagne.</p>
    ${offlineBuild?'':'<h3>Sauvegardes</h3><p>Sans compte, retrouvez vos parties dans ce navigateur. « Connexion » permet de les synchroniser avec ChatGPT et d’importer celles de cet appareil. Sur un appareil partagé, déconnectez-vous dans « Mon compte » après la partie.</p>'}
    <h3>Aventure solo</h3><p>Explore les huit mondes des Échos de la crypte. Chaque victoire ouvre le niveau suivant. Reviens sur la carte solo pour continuer ou améliorer tes étoiles.</p>
    <h3>En ligne</h3><p>Partage le code, le lien ou le QR code. À partir de l’arrivée du second joueur, vous avez 24 h pour construire et valider vos deux plans en parallèle. Vous pouvez les modifier jusqu’à la seconde validation. Au-delà du délai, la partie est annulée.</p>
    <p>Le jeu tire au sort qui commence. Un coup passe automatiquement la main. Après 48 h sans jouer, le joueur dont c’est le tour perd.</p>
    <p>« Adversaire » affiche la position de l’autre joueur dans le labyrinthe que vous avez construit. Revenez sur « Mon parcours » pour jouer votre tour.</p>
    <h3>Construire</h3><p>Choisissez le départ et la sortie, puis placez vos obstacles. Gardez un chemin libre jusqu’à la sortie.</p>
    <h3>Explorer</h3><p>À chaque tour, avancez d’une case avec la croix ou les flèches du clavier. En Hot Seat, confirmez le résultat et passez l’appareil. Le tracé coloré indique votre parcours.</p>
    <dl>
      <dt>${art('start')}</dt><dd><strong>Départ</strong> · Vous y revenez après une capture.</dd>
      <dt>${art('goal')}</dt><dd><strong>Sortie</strong> · Atteignez cette porte pour gagner.</dd>
      <dt>${art('rock')}</dt><dd><strong>Mur caché</strong> · Une collision révèle le mur et coûte un tour.</dd>
      <dt>${art('monster')}</dt><dd><strong>Monstre</strong> · Il vous renvoie au départ. Mobile, il est visible et se déplace au hasard après chacun de vos déplacements. Immobile, il reste caché sur sa case jusqu’à la première rencontre.</dd>
      <dt>${art('trap')}</dt><dd><strong>Trappes</strong> · Elles vous transportent de l’une à l’autre. Les monstres mobiles peuvent aussi les emprunter.</dd>
    </dl>
    <h3>Compteurs</h3>
    <div class="counters">${art('clock')} Tours ${art('crash')} Collisions ${art('monster')} Captures</div>
    </div>${btn('dismiss','Compris')}`);
}
function menu(){
  modal('Menu du jeu',`${btn('dismiss','Reprendre')}${btn('rules',icon('book')+' Règles du jeu','secondary')}${btn('home','Retour à l’accueil','secondary')}<p class="small" data-sync>${profile?esc(saveStatus()):'Ta progression est enregistrée sur cet appareil.'}</p>`);
}
function move(dir){
  if(S.phase!=='play'||watchedMaze()||!myTurn()||pending)return;
  lastOrigin=S.playerStates[S.active].pos;
  if(online()){command('move',{dir});return;}
  S=applyMove(S,dir);
  render();
}
function render(){
  persist();
  const phase=S.phase;
  if(phase!=='play'||!remote()?.watch)watching=false;
  const oldPhase=document.body.dataset.phase;
  if(phase!==oldPhase && phase!=='moveResult') zoom=false;
  const previous=app.querySelector('.zoomed');
  const offsets=previous?[previous.scrollLeft,previous.scrollTop]:null;
  document.body.dataset.phase=phase;
  const view=({home,atlas:Solo.atlas,solo:Solo.play,soloResult:Solo.result,account:accountScreen,lobby,join:joinScreen,list:listGames,waiting,expired,config:settings,handoffBuild:pass,build:construction,handoffPlay:pass,play,moveResult:play,end})[phase];
  app.innerHTML=(phase==='home'?'':topbar())+view();
  if(phase==='atlas'||phase==='soloResult')Solo.paintStatus();
  const viewport=app.querySelector('.zoomed');
  if(viewport){
    if(offsets){[viewport.scrollLeft,viewport.scrollTop]=offsets}
    if(phase==='play'||phase==='moveResult'){
      const pawn=viewport.querySelector('.pawn');
      viewport.scrollLeft=pawn.offsetLeft+(pawn.offsetWidth-viewport.clientWidth)/2;
      viewport.scrollTop=pawn.offsetTop+(pawn.offsetHeight-viewport.clientHeight)/2;
    }
  }
  if(phase!==oldPhase && phase!=='moveResult'){
    window.scrollTo(0,0);
    app.lastElementChild.classList.add('appear');
  }
}
function goHome(){returnHome()}
function playMusic(){
  if(!music.muted && music.paused && !document.hidden)music.play().catch(()=>{});
}
function click(e){
  const b=e.target.closest('button');
  if(b?.id==='monsterHelp'){
    const show=!b.hasAttribute('data-pinned');
    setMonsterHelp(show,show);
    return;
  }
  if(!e.target.closest('#monsterTip'))setMonsterHelp(false);
  if(!b||b.disabled)return;
  const {step,d,cell,edge,tool,dir}=b.dataset;
  if(b.id==='music'){
    music.muted=!music.muted;
    b.outerHTML=soundButton();
    if(music.muted) music.pause(); else playMusic();
    return;
  }
  playMusic();
  awaken();
  if(!pending&&Solo.click(b))return;
  if(onlineClick(b))return;
  if(b.dataset.view&&remote()?.watch){
    watching=b.dataset.view==='rival';
    render();
    app.querySelector('.perspectives [aria-pressed=true]').focus({preventScroll:true});
    return;
  }
  if(dir)return move(dir);
  if(step)return resizeConfig(step,Number(d));
  if(cell){
    const [x,y]=cell.split(',').map(Number);
    S=tapBuildCell(S,{x,y});
    if(S.buildStep==='walls' && !S.wallTarget)
      S.buildStep=S.monsterTarget?'monsters':S.trapTarget?'traps':'review';
    render();return;
  }
  if(edge){S=toggleEdge(S,edge);render();return;}
  if(tool){if(tool!==S.buildStep) S=setBuildStep(S,tool);render();return;}
  switch(b.id){
    case 'zoom':zoom=!zoom;break;
    case 'menu':return menu();
    case 'home':return goHome();
    case 'rules':return rules();
    case 'journal':
      return modal(online()?'Mon journal':'Journal du duel',`<ol>${S.log.map(item=>'<li>'+esc(item)+'</li>').join('')}</ol>${btn('dismiss','Fermer')}`);
    case 'close':case 'dismiss':dialog.close();return;
    case 'playBtn':hostMode=false;current=null;S={...newGameState(),phase:'config'};break;
    case 'mmToggle':config.movingMonsters=!config.movingMonsters;break;
    case 'traps':config.trapTarget=config.trapTarget?0:2;break;
    case 'resetWalls':manualWalls=false;config.wallTarget=Math.round(area()/4);break;
    case 'startBtn':
      return localStart(startGame({...config,names:config.names.map((name,i)=>name.trim()||'Joueur '+(i+1)),movingMonsters:config.monsterTarget>0 && config.movingMonsters}));
    case 'ready': S.phase=S.phase==='handoffBuild'?'build':'play';break;
    case 'restart':return modal('Effacer ce plan ?',`<p>Tu devras replacer tous les éléments de ton labyrinthe.</p>${btn('dismiss','Garder mon plan')}${btn('clear','Effacer le plan','secondary')}`);
    case 'clear':
      dialog.close();S={...S,mazes:setMaze(S,emptyMaze()),buildStep:'start',buildSel:null};break;
    case 'next':S=setBuildStep(S,b.dataset.next);break;
    case 'validate':S=validateBuild(S);break;
    case 'ack':S=ackMove(S);break;

    default:return;
  }
  render();
}
dialog.addEventListener('close',()=>{if(!dialog.open)dialog.replaceChildren()});
document.addEventListener('click',click);
app.addEventListener('pointerover',e=>{
  if(e.pointerType==='mouse'&&e.target.id==='monsterHelp'&&!e.target.hasAttribute('data-pinned'))setMonsterHelp(true);
});
app.addEventListener('pointerout',e=>{
  if(e.pointerType==='mouse'&&e.target.id==='monsterHelp'&&!e.target.hasAttribute('data-pinned')&&!e.target.matches(':focus-visible'))setMonsterHelp(false);
});
app.addEventListener('focusin',e=>{
  if(e.target.id==='monsterHelp')setMonsterHelp(true);
});
app.addEventListener('focusout',e=>{if(e.target.id==='monsterHelp')setMonsterHelp(false)});
app.addEventListener('input',e=>{
  if(e.target.matches?.('#n1,#n2')) config.names[e.target.id==='n1'?0:1]=e.target.value;
});
app.addEventListener('focusin',e=>{if(e.target.matches?.('input'))e.target.select()});
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&app.querySelector('#monsterHelp[aria-expanded=true]')){
    e.preventDefault();setMonsterHelp(false);return;
  }
  if(S.phase==='join'&&!dialog.open&&e.key==='Enter'&&e.target.matches?.('input')){e.preventDefault();enter(false);return;}
  if(dialog.open || e.target.matches?.('input') || e.altKey || e.ctrlKey || e.metaKey)return;
  const dir=({ArrowUp:'N',ArrowDown:'S',ArrowLeft:'W',ArrowRight:'E'})[e.key];
  if(Solo.key(e,dir))return;
  if(dir&&S.phase==='play'){e.preventDefault();move(dir);return;}
  if(e.key==='Escape'&&S.phase!=='home'){
    if(['account','join','config','list','end','expired','lobby'].includes(S.phase))goHome();else menu();
  }
  if(!e.repeat && (e.key==='Enter'||e.key===' ')&&!e.target.matches?.('button')){
    const action=app.querySelector('#playBtn,#ack,#ready');
    if(action){e.preventDefault();action.click()}
  }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)music.pause();else playMusic()});
document.querySelector('.motes').innerHTML=Array.from({length:34},(_,n)=>`<i style="left:${(n*31)%100}%;bottom:${(n*23)%78}%;animation-delay:-${n%8}s;animation-duration:${4+n%7}s"></i>`).join('');
startSessionWatch();
render();
const accountReady=initAccount();

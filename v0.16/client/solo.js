"use strict";
const Solo=(()=>{
  const C=Campaign,{levels,worlds}=C,{sprite,vista}=SoloArt;
  const localKey='amaze:solo:v1';
  const empty=()=>({rows:{},outbox:[]});
  function read(guest){
    try{
      const data=JSON.parse(guest?localStorage.getItem(localKey):sessionStorage.getItem(localKey+':'+profile));
      if(data?.rows&&Array.isArray(data.outbox)){
        for(const l of levels){
          const r=data.rows[l.index];
          if(!r?.attempt)continue;
          const attempt=C.replay(l,r.attempt);
          if(!attempt||attempt.lost||attempt.won)r.attempt='';
        }
        return data;
      }
    }catch{}
    return empty();
  }
  const guest=read(true);
  let book=guest,owner=null,sending=false,due=0,error=false;
  let index=0,run=null,previous=null,previewUntil=0,previewTimer;
  const row=i=>book.rows[i]||{};
  const total=()=>levels.reduce((n,l,i)=>n+(row(i).stars||0),0);
  const completed=()=>levels.filter(l=>row(l.index).stars).length;
  const maxStars=levels.length*3;
  const routes=[levels.slice(0,C.challengeStart),levels.slice(C.challengeStart)];
  const unlocked=i=>levels[i].previous===null||!!row(levels[i].previous).stars;
  const currentLevel=()=>levels[index];
  const pendingLevel=group=>group.find(l=>!row(l.index).stars&&unlocked(l.index));
  const latest=group=>group.filter(l=>row(l.index).attempt||row(l.index).stars)
    .sort((a,b)=>row(b.index).stamp-row(a.index).stamp)[0];
  function destination(route){
    const recent=latest(route===undefined?levels:routes[route]);
    if(recent&&row(recent.index).attempt&&unlocked(recent.index))return recent.index;
    const group=routes[route??recent?.route??0];
    return (pendingLevel(group)??(route===undefined?pendingLevel(levels):null)??group.at(-1)).index;
  }
  const waiting=()=>!!profile&&!!book.outbox.length;
  function saveBook(){
    try{
      if(profile)sessionStorage.setItem(localKey+':'+profile,JSON.stringify(book));
      else localStorage.setItem(localKey,JSON.stringify(book));
    }catch{if(!profile)notify('Stockage local indisponible. Garde cet onglet ouvert.')}
  }
  function merge(r){
    const old=row(r.level);
    const attempt=(old.stamp||0)>r.stamp?old:r;
    book.rows[r.level]={...attempt,level:r.level,stars:Math.max(old.stars||0,r.stars||0),
      record:Math.min(old.record||Infinity,r.record||Infinity)===Infinity?null:Math.min(old.record||Infinity,r.record||Infinity)};
  }
  function receive(rows){
    if(!profile)return;
    if(owner!==profile){owner=profile;book=read(false)}
    rows.forEach(merge);
    saveBook();flush(Date.now());
  }
  function signOut(){
    owner=null;book=guest;run=null;error=false;clearInterval(previewTimer);
  }
  async function flush(now){
    if(sending||!waiting()||now<due)return;
    const pendingBook=book;
    sending=true;
    try{
      while(waiting()&&book===pendingBook){
        const item=book.outbox[0];
        const data=await accountRequest({action:'solo',...item});
        if(book!==pendingBook)return;
        book.outbox.shift();merge(data.row);error=false;saveBook();
      }
    }catch{
      if(book===pendingBook){
        if(!error)notify('Solo en attente de synchronisation. Garde cet onglet ouvert.');
        error=true;due=Date.now()+6500;
      }
    }finally{
      sending=false;displayStatus();
      if(['atlas','soloResult','account'].includes(S.phase)&&book===pendingBook)paintStatus();
    }
  }
  function enqueue(level,steps,stamp,win){
    const last=book.outbox.at(-1);
    if(last&&last.level===level&&!last.win&&(!sending||book.outbox.length>1))book.outbox.pop();
    book.outbox.push({level,steps,stamp,win});
  }
  function persistRun(){
    const l=currentLevel(),stamp=Date.now()+offset,steps=run.lost?'':run.steps;
    const stars=C.stars(l,run).filter(Boolean).length;
    const old=row(index);
    const r={level:index,stars,record:run.won?run.turn:null,attempt:run.won?'':steps,stamp};
    if(!profile){
      r.proof=run.won&&stars>=(old.stars||0)?steps:old.proof;
      r.fastest=run.won&&run.turn<(old.record||Infinity)?steps:old.fastest;
    }
    merge(r);
    if(profile){
      enqueue(index,steps,stamp,run.won);
      if(!error)due=run.won?0:Date.now()+300;
    }
    saveBook();if(run.won)flush(Date.now());
  }
  function accountInfo(){
    const available=levels.some(({index:i})=>guest.rows[i]?.stars>(row(i).stars||0)||guest.rows[i]?.record&&(guest.rows[i].record<(row(i).record||Infinity)));
    return `<div class="local-note"><strong>Les Échos de la crypte · ${total()}/${maxStars}</strong>
      <button class="link" id="solo">Carte solo · ${completed()}/${levels.length}</button>
      ${available?'<button class="import-save" id="importSolo">Étoiles du navigateur <b>Importer</b></button>':''}</div>`;
  }
  function importWins(){
    for(const l of levels){
      const g=guest.rows[l.index];
      if(!g?.proof||!unlocked(l.index))continue;
      for(const path of new Set([g.proof,g.fastest])){
        const s=C.replay(l,path);
        if(!s?.won)continue;
        const stars=C.stars(l,s).filter(Boolean).length;
        if(stars<=(row(l.index).stars||0)&&s.turn>=(row(l.index).record||Infinity))continue;
        merge({level:l.index,stars,record:s.turn,attempt:'',stamp:1});
        enqueue(l.index,path,1,true);
      }
    }
    saveBook();due=0;flush(Date.now());render();
  }
  function paintStatus(){
    const n=document.querySelector('[data-solo-status]');
    if(n)n.textContent=profile?(error?'Envoi en attente':waiting()?'Synchronisation…':'Sur ton compte'):'Dans ce navigateur';
  }
  function status(){
    return `<span class="solo-status">${icon(profile?'cloud':'book')}<span data-solo-status></span></span>`;
  }
  function tune(event){
    if(music.muted||!audioCtx)return;
    const scale=[196,220,246.94,174.61,293.66,164.81,146.83,261.63][currentLevel().world];
    const notes={echo:[2,1.5,1,2],win:[1,1.25,1.5,2,2.5,3],loot:[2,3],rune:[1.5,2,3],plate:[1,2],warp:[3,2,1.5],lost:[1,.8,.67,.5],caught:[.85,.67],fire:[1,.5],wall:[.65],gate:[.6],shutter:[.6],ice:[2,2.25],enter:[1,1.5,2]}[event];
    notes?.forEach((ratio,i)=>{
      const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime+i*.095;
      o.type=ratio<1?'triangle':'sine';o.frequency.value=ratio*scale;
      g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.085,t+.015);
      g.gain.exponentialRampToValueAtTime(.001,t+.31);
      o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+.32);
    });
  }
  const starRow=n=>`<span class="star-row" aria-label="${n} étoiles sur 3">${[0,1,2].map(k=>`<i class="${k<n?'earned':''}">${sprite('star')}</i>`).join('')}</span>`;
  const label=i=>String(i+1).padStart(2,'0');
  function goals(l){
    return ['Atteindre la sortie',l.par+' tours ou moins',C.challenge[l.bonus]];
  }
  function goMap(i){
    clearInterval(previewTimer);
    if(dialog.open)dialog.close();
    if(i===undefined)i=destination();
    index=i;current=null;run=null;S={...newGameState(),phase:'atlas'};
    render();if(profile){due=0;flush(Date.now())}
  }
  function atlas(){
    const l=currentLevel(),w=l.world,group=routes[l.route].filter(level=>level.world===w);
    const points=group.length===4?[[13,64],[38,43],[62,64],[87,43]]:group.length===3?[[18,66],[50,54],[82,66]]:[[28,65],[72,56]];
    const selected=row(index),can=unlocked(index);
    const path=group.length===4?'M13 64C24 64 27 43 38 43S51 64 62 64S76 43 87 43':group.length===3?'M18 66C32 65 34 54 50 54S69 64 82 66':'M28 65C48 70 53 53 72 56';
    const finished=group.filter(r=>row(r.index).stars).length;
    return `<section class="atlas" aria-label="Les Échos de la crypte" style="--accent:${worlds[w][1]}">
      <div class="chapter-count route-bar">
        <div class="route-picker" role="group" aria-label="Parcours solo">
          ${routes.map((r,i)=>`<button data-route="${i}" aria-pressed="${i===l.route}">${i?'Défis':'Aventure'} <span>${r[0].index+1}–${r.at(-1).index+1}</span></button>`).join('')}
        </div>
        <strong>${sprite('star')} ${total()} / ${maxStars}</strong>
      </div>
      <div class="world-title">
        <button data-world="${w-1}" aria-label="Monde précédent" ${w===0?'disabled':''}>${icon('back')}</button>
        <div><p>Monde ${w+1} / ${worlds.length} · ${finished}/${group.length} niveaux</p><h1>${worlds[w][0]}</h1></div>
        <button data-world="${w+1}" aria-label="Monde suivant" ${w===7?'disabled':''}>${icon('back')}</button>
      </div>
      <div class="land-map count-${group.length}">${vista(w)}
        <svg class="route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" stroke="#20132b" stroke-width="3"/><path d="${path}" stroke="#ffd483" stroke-dasharray="1 1.55" stroke-width="1.25"/></svg>
        ${group.map(({index:i,name},n)=>`<button class="stop ${unlocked(i)?'':'locked'}" data-level="${i}" style="left:${points[n][0]}%;top:${points[n][1]}%" aria-label="Niveau ${i+1} · ${name}${unlocked(i)?'':' · verrouillé'}" aria-pressed="${index===i}">
          <span>${unlocked(i)?label(i):sprite('lock')}</span>${starRow(row(i).stars||0)}</button>`).join('')}
      </div>
      <nav class="chapter-nav" aria-label="Les huit mondes">${worlds.map(([name],i)=>`<button aria-label="${name}" data-world="${i}" class="${routes[l.route].every(r=>r.world!==i||row(r.index).stars)?'cleared':''}" aria-pressed="${i===w}">${i+1}</button>`).join('')}</nav>
      <div class="panel quest">
        <div class="chapter-count"><span>Niveau ${label(index)} · ${l.type}</span>${!can?`<button id="followSolo">Aller au n° ${destination(l.route)+1}</button>`:selected.record?`<span>Record · ${selected.record}</span>`:''}</div>
        <h2>${l.name}</h2><p>${l.goal}</p>
        <div class="targets">${sprite('star')} ${l.par} tours max. <span>·</span> ${sprite('star')} ${C.challenge[l.bonus]}</div>
        ${btn('enterSolo',can?selected.attempt?'Reprendre · tour '+C.replay(l,selected.attempt).turn:selected.stars?'Rejouer le niveau':'Jouer le niveau '+(index+1):sprite('lock')+' Terminer le niveau '+index,'primary',can?'':'disabled')}
      </div>
      <div class="solo-tools">${status()}<button id="soloHelp" class="link">${icon('book')} Guide solo</button></div>
    </section>`;
  }

  const xy=(l,p)=>({x:p%l.w,y:Math.floor(p/l.w)});
  function grid(l,s){
    const showAll=previewUntil>Date.now();
    const seen=p=>C.lit(l,s,p)||s.seen.some(a=>C.manhattan(l,a,p)<=2);
    const ghost=C.shade(l,s),opened=C.open(l,s);
    const token=(p,cls,content,from)=>`<div class="token ${cls}" style="${at(xy(l,p))}${from>=0?delta(xy(l,from),xy(l,p)):''}">${content}</div>`;
    const goalOpen=s.taken.length===l.loot.length;
    const cells=[...l.tiles].map((t,p)=>{
      if(!seen(p))return '<div class="cell dark"></div>';
      const lit=C.lit(l,s,p),closed=t==='D'?!opened:C.shut(t,s.turn);
      let inner='',cls='',title='';
      if(t==='#')cls='solid';
      if(t==='S'){inner=art('start');title='Départ'}
      if(t==='F'){inner=sprite('dragon');cls=goalOpen?'beaten':'beast';title='Azhur'}
      if(t==='O'){inner=art('goal')+(goalOpen?'':sprite('lock'));title='Sortie'}
      if(t==='T'||t==='U'){
        title=t==='T'?'Vortex violet':'Vortex doré';
        inner=art('trap');
        if(l.pairs.length>1){
          cls=t==='T'?'violet-portal':'gold-portal';
          inner+=`<b class="portal-mark">${t==='T'?'I':'II'}</b>`;
        }
      }
      if(t==='G'&&!s.taken.includes(p)){
        inner=sprite('gem');title='Cristal';
        if(l.order.length){
          const number=l.order.indexOf(p)+1,active=C.nextCrystal(l,s)===p;
          cls=active?'lit-crystal':'unlit-crystal';
          inner+=`<b class="order-mark">${number}</b>`;
          title+=' '+number+(active?' · à prendre':' · en attente');
        }
      }
      if(t==='K'&&!s.taken.includes(p)){inner=sprite('key');title='Clé'}
      if(t==='P'){inner=sprite('plate');title='Dalle de l’écho';cls=opened?'pressed':''}
      if(t==='I'){cls='frost';title='Glace'}
      if(t==='R'&&!s.rune){inner=sprite('rune');title='Rune bonus'}
      if('DAB'.includes(t)){
        cls=(closed?'portcullis':'open-door')+(t==='D'?' blue':'');
        inner=closed?sprite('gate'):'';
        title=(t==='D'?'Grille de l’écho':'Herse')+(closed?' fermée':' ouverte');
      }
      if(C.hitByFire(l,s.beam,p))cls+=' flame-line';
      return `<div class="cell ${cls} ${lit?'':'dim-cell'}" title="${title}" style="${texture('tile'+(p*7+Math.floor(p/l.w)*3)%6)}">${inner}</div>`;
    });
    let overlay='';
    const route=[l.start,...s.route];
    if(!l.fog)overlay+=trail(route.slice(-90).map(p=>xy(l,p)));
    for(const [a,b] of l.walls){
      if(!showAll&&!s.revealed.includes(C.barrier(a,b)))continue;
      const v=Math.abs(a-b)===1;
      overlay+=`<div class="fence ${v?'V':'H'}" style="${at(xy(l,Math.max(a,b)))}"><i class="art" style="${texture('rock')}"></i></div>`;
    }
    l.patrols.forEach((r,i)=>{
      const p=r[s.guards[i]],next=r[(s.guards[i]+1)%r.length],sleep=C.asleep(l,s,p);
      if(!sleep&&p!==next&&C.lit(l,s,next))overlay+=token(next,'warning','<i></i>');
      if(C.lit(l,s,p))overlay+=token(p,'enemy '+(sleep?'sleeping':''),art('monster')+(sleep?'<b>zZ</b>':''));
    });
    if(ghost>=0)overlay+=token(ghost,'shade '+(ghost===s.pos?'overlap':''),hero(0));
    const effect=['caught','fire','warp','echo'].includes(s.event)?'warp':['gate','wall','stone','shutter'].includes(s.event)?'shake':previous!==null&&previous!==s.pos?'walk':'';
    overlay+=token(s.pos,'pawn '+effect,hero(0),previous);
    if(['loot','rune','plate'].includes(s.event))overlay+=burst(xy(l,s.pos),worlds[l.world][1]);
    return `<div class="viewport solo-board" style="--ratio:${l.w/l.h}"><div class="frame" style="--w:${l.w};--h:${l.h}">
      ${masonry(l.w,l.h)}
      <div class="grid">${cells.join('')}${overlay}</div>
    </div></div>`;
  }
  function message(l,s){
    if(previewUntil>Date.now())return 'Mémorise les murs · '+Math.ceil((previewUntil-Date.now())/1000)+' s';
    if(s.beam)return s.beam.row?'Souffle imminent ! Change de ligne.':'Souffle imminent ! Change de colonne.';
    const number=l.order.indexOf(C.nextCrystal(l,s))+1;
    if(number&&['order','loot'].includes(s.event))return 'Prochain cristal · n° '+number;
    const hints={locked:'Il te manque encore des objets.',plate:'Sur la dalle ! Crée un écho ici.',echo:'Ton écho rejoue tes pas à chaque tour.',
      caught:'Repéré ! Retour au départ.',fire:'Azhur te renvoie au départ !',ice:'Glissade · un seul tour écoulé.',wall:'Un mur caché ! Il restera visible.',
      shutter:'Herse rouge ! Attends le feu vert.',stone:'Passage bloqué.',gate:'Ton écho doit rester sur la dalle.',
      warp:'Tu as traversé le vortex.',rune:'Rune bonus obtenue !',loot:s.taken.length===l.loot.length?'La sortie est ouverte !':l.boss?'Azhur perd un cristal !':'Objet récupéré !'};
    if(hints[s.event])return hints[s.event];
    if(C.open(l,s))return 'Ton écho maintient la grille ouverte.';
    if(s.echoes&&s.age<s.ghost.length)return 'Écho · '+s.age+' / '+s.ghost.length+' pas';
    if(l.lure)return s.echoes?'Ton écho peut endormir le gardien.':'Crée un écho juste à côté du gardien.';
    if(l.echo&&!s.echoes)return 'Sur la dalle bleue, crée un écho.';
    if(l.clockwork)return 'Herse verte · passe. Rouge · attends.';
    if(l.patrols.length)return 'Cercle rouge · prochain pas du monstre.';
    if(number&&l.fog)return 'Dans la brume, cherche le cristal n° '+number+'.';
    if(l.fog)return 'La brume se dissipe autour de toi.';
    if(l.pairs.length>1)return 'Violet avec violet (I), doré avec doré (II).';
    if(number)return 'Rejoins le cristal illuminé · n° '+number;
    if(l.order.length)return 'Tous les cristaux sont allumés. Rejoins la sortie !';
    if(l.tiles.includes('I'))return 'La glace te fait glisser en ligne droite.';
    if(l.portals.length)return 'Les deux vortex violets sont reliés.';
    return index===0?'Glisse sur la carte ou utilise la croix.':'Les murs cachés se révèlent au contact.';
  }
  function play(){
    const l=currentLevel(),s=run;
    const timed=previewUntil>Date.now();
    const canWait=l.echo||l.clockwork||l.patrols.length;
    const counts=['G','K'].filter(t=>l.tiles.includes(t)).map(t=>{
      const have=s.taken.filter(p=>l.tiles[p]===t).length,need=l.loot.filter(p=>l.tiles[p]===t).length;
      return `<span>${sprite(t==='G'?'gem':'key')} ${have}/${need}</span>`;
    }).join('');
    return `<section class="solo-room" style="--player:#52f8ff;--accent:${worlds[l.world][1]}">
      <div class="hud solo-hud">${l.boss?sprite('dragon'):face(0)}<div class="id">
        <h1>${label(index)} · ${l.name}</h1>
        <p>${l.type} · ${l.w} × ${l.h}</p></div>
        <div class="solo-score">${counts}<span class="${l.limit&&l.limit-s.turn<=5?'urgent':''}">${art('clock')} ${l.limit?l.limit-s.turn+' restants':s.turn+' / '+l.par}</span></div>
      </div>
      <p class="mission">${l.goal}</p>
      ${grid(l,s)}
      <div class="clue" role="status">${message(l,s)}</div>
      <div class="solo-input">
        ${timed?btn('skipLook','Je suis prêt','secondary'):pad()+`<div class="powers">
          ${l.echo?`<button id="makeEcho" ${s.route.length?'':'disabled'}>${sprite('echo')}${s.echoes?'Nouvel écho':'Créer un écho'}</button>`:''}
          ${canWait?`<button id="waitTurn">${sprite('wait')}Attendre</button>`:''}
          <button id="soloHelp">${icon('book')}Indice</button>
        </div>`}
      </div>
      <div class="solo-tools">
        <button class="link" id="toMap">${icon('back')} Carte</button>
        <button class="link" id="retrySolo">${icon('reset')} Recommencer</button>
      </div>
    </section>`;
  }
  function result(){
    const l=currentLevel(),earned=C.stars(l,run),n=earned.filter(Boolean).length;
    const last=index===levels.length-1,routeEnd=routes[l.route].at(-1)===l;
    const complete=completed()===levels.length;
    const endText=total()===maxStars?`Les ${maxStars} étoiles brillent dans la crypte !`:complete?
      `Les ${levels.length} niveaux sont terminés ! Rejoue-les pour gagner les étoiles restantes.`:
      l.route?'Les défis des huit mondes sont terminés !':'Les huit mondes sont libérés. Retrouve-les dans les défis !';
    const nextLabel=routeEnd?(latest(routes[1])?'Continuer les défis':'Découvrir les défis'):levels[index+1].world!==l.world?'Monde suivant':'Niveau suivant';
    return `<section class="center finish" style="--player:${worlds[l.world][1]}">
      <p class="ornament kicker">${l.name}</p>
      <div class="effigy">${run.won?hero(0)+icon('crown'):sprite('wait')}</div>
      <h1>${run.won?routeEnd?'Azhur est vaincu !':'Niveau terminé !':'Le sol s’effondre !'}</h1>
      ${starRow(n)}
      <p>${run.turn} tours · ${run.echoes} écho${run.echoes>1?'s':''} · ${total()} / ${maxStars} étoiles</p>
      <div class="panel checklist">${goals(l).map((g,i)=>`<p class="${earned[i]?'met':''}">${sprite('star')}${g}</p>`).join('')}</div>
      ${run.won&&routeEnd?`<p>${endText}</p>`:''}
      ${run.won?last||routeEnd&&complete?btn('toMap','Carte des mondes'):btn('nextSolo',nextLabel):''}
      ${btn('againSolo',run.won?'Rejouer':'Réessayer',run.won?'secondary':'primary')}
      <div class="solo-tools">${status()}<button class="link" id="${routeEnd&&run.won?'home':'toMap'}">${icon('back')} ${routeEnd&&run.won?'Accueil':'Carte'}</button></div>
    </section>`;
  }
  function help(){
    const l=currentLevel();
    const lines=[
      S.phase==='atlas'&&[icon('book'),'Aventure et Défis se jouent séparément dans les huit mondes. Une étoile suffit pour ouvrir le niveau suivant du même parcours.'],
      [art('goal'),'Ramasse les cristaux verts et les clés du niveau, puis entre dans la porte dorée. La rune violette est un bonus.'],
      l.order.length>0&&[sprite('gem'),'Prends les cristaux numérotés dans l’ordre en commençant par le 1. Le prochain brille. Tu peux traverser les autres sans les activer.'],
      [sprite('star'),goals(l).join(' · ')+'.'],
      [icon('move'),'Glisse sur le plateau ou utilise la croix et les flèches du clavier. Un choc coûte un tour.'],
      l.echo&&[sprite('echo'),'Crée un écho (E) pour revenir au départ. Le double rejoue tes pas, puis reste en place. Tu gardes tes objets. Un nouvel écho remplace le précédent.'],
      l.plate>=0&&[sprite('plate'),'Seul ton écho peut maintenir la dalle bleue. Attendre (espace) le fait avancer.'],
      l.portals.length>0&&[art('trap'),l.pairs.length>1?'Chaque vortex mène à son jumeau en un tour. Suis les repères I pour les violets et II pour les dorés.':'Un vortex te téléporte vers l’autre en un seul tour.'],
      l.patrols.length>0&&[art('monster'),'Évite le monstre et son prochain pas, marqué en rouge. Un écho adjacent l’endort. Une capture te ramène au départ.'],
      l.clockwork&&[sprite('gate'),'Les herses changent à chaque tour. Entre quand elles sont vertes, ou attends sur place.'],
      l.boss&&[sprite('dragon'),'Chaque cristal brisé retire un point de vie à Azhur. Sur une ligne rouge, déplace-toi perpendiculairement pour éviter son souffle.']
    ];
    modal(l.name,`<div class="guide"><p><strong>${l.goal}</strong></p><p>${l.hint}</p><dl>${lines.filter(Boolean).map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>${btn('dismiss','Compris')}`);
  }

  function finishLook(){
    clearInterval(previewTimer);previewUntil=0;
    if(S.phase==='solo')render();
  }
  function start(retry=false){
    if(!unlocked(index))return;
    if(dialog.open)dialog.close();
    const l=currentLevel();
    const attempt=!retry&&row(index).attempt;
    run=(attempt&&C.replay(l,attempt))||C.begin(l);
    previous=null;
    S={...newGameState(),width:l.w,height:l.h,phase:'solo'};
    clearInterval(previewTimer);previewUntil=0;
    if(l.memory&&!run.turn){
      previewUntil=Date.now()+5000;
      previewTimer=setInterval(()=>{
        if(S.phase!=='solo'){clearInterval(previewTimer);return}
        if(previewUntil<=Date.now()){finishLook();return}
        app.querySelector('.clue').textContent=message(l,run);
      },200);
    }
    if(retry)persistRun();
    render();tune('enter');
  }
  function action(cmd){
    if(S.phase!=='solo'||dialog.open||pending||previewUntil>Date.now())return;
    const l=currentLevel();
    if(run.steps.length>=5000){notify('Limite de sauvegarde atteinte. Recommence ce niveau.');return}
    previous=run.pos;
    if(!C.tick(l,run,cmd))return;
    persistRun();tune(run.event);
    if(run.won||run.lost)S.phase='soloResult';
    render();
  }
  function menuSolo(){
    modal('Les Échos de la crypte',`${btn('dismiss','Reprendre')}${btn('soloHelp','Objectifs et indice','secondary')}
      ${btn('toMap','Carte des mondes','secondary')}${btn('home','Retour à l’accueil','secondary')}<p class="small">${status()}</p>`);
    paintStatus();
  }
  function click(b){
    if(b.id==='importSolo'&&profile){importWins();return true}
    if(b.id==='solo'){goMap();return true}
    if(!['atlas','solo','soloResult'].includes(S.phase))return false;
    if(b.id==='home'){clearInterval(previewTimer);due=0;flush(Date.now());return false}
    if(b.dataset.route!==undefined){
      const route=Number(b.dataset.route);
      if(route!==currentLevel().route)goMap(destination(route));
      return true;
    }
    if(b.id==='followSolo'){goMap(destination(currentLevel().route));return true}
    if(b.dataset.level!==undefined){goMap(Number(b.dataset.level));return true}
    if(b.dataset.world!==undefined){
      const group=routes[currentLevel().route].filter(l=>l.world===Number(b.dataset.world));
      const choice=group.find(l=>!row(l.index).stars)||group[0];
      if(choice)goMap(choice.index);return true;
    }
    if(b.dataset.dir){action(b.dataset.dir);return true}
    switch(b.id){
      case 'enterSolo':start();break;
      case 'nextSolo':
        if(index+1===C.challengeStart)goMap(destination(1));
        else if(levels[index+1].world!==currentLevel().world)goMap(index+1);
        else{index++;start()}
        break;
      case 'skipLook':finishLook();break;
      case 'againSolo':start(true);break;
      case 'retrySolo':modal('Recommencer ?',`<p>Tu repartiras du début de ce niveau. Tes étoiles restent acquises.</p>${btn('dismiss','Continuer')}${btn('againSolo','Recommencer','secondary')}`);break;
      case 'toMap':goMap(index);break;
      case 'soloHelp':help();break;
      case 'makeEcho':action('X');break;
      case 'waitTurn':action('.');break;
      case 'menu':menuSolo();break;
      default:return false;
    }
    return true;
  }
  function key(e,dir){
    if(!['atlas','solo','soloResult'].includes(S.phase))return false;
    if(e.key==='Escape'){
      e.preventDefault();
      if(S.phase==='solo')menuSolo();else if(S.phase==='atlas')goHome();else goMap(index);
    }else if(S.phase==='solo'){
      const cmd=dir||({e:'X',E:'X',' ':'.'})[e.key];
      if(cmd&&!e.repeat&&!(e.key===' '&&e.target.matches?.('button'))){e.preventDefault();action(cmd)}
      else if(dir)e.preventDefault();
    }else if(S.phase==='atlas'&&['E','W'].includes(dir)){
      e.preventDefault();goMap(Math.max(0,Math.min(levels.length-1,index+(dir==='E'?1:-1))));
    }
    return true;
  }
  let touch=null;
  document.addEventListener('pointerdown',e=>{
    if(S?.phase==='solo'&&e.isPrimary&&e.target.closest?.('.solo-board')){
      touch={x:e.clientX,y:e.clientY,id:e.pointerId};
    }
  });
  document.addEventListener('pointercancel',()=>touch=null);
  document.addEventListener('pointerup',e=>{
    if(!touch||touch.id!==e.pointerId)return;
    const dx=e.clientX-touch.x,dy=e.clientY-touch.y;
    touch=null;
    if(Math.max(Math.abs(dx),Math.abs(dy))>=20)action(Math.abs(dx)>Math.abs(dy)?dx>0?'E':'W':dy>0?'S':'N');
  });
  window.addEventListener('pagehide',()=>{due=0;flush(Date.now())});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){due=0;flush(Date.now())}});
  return {atlas,play,result,goMap,click,key,waiting,accountInfo,receive,signOut,flush,paintStatus};
})();

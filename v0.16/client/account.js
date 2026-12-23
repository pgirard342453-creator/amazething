"use strict";
// Guest records keep the v0.12 storage format. Account records are fetched
// afresh after sign-in. Only unconfirmed edits stay in this tab's journal.
let profile=null, cloudIssue='', refreshing=null, cloudEpoch=0;
const accountPath='/api/saves';
const accountRequest=body=>requestGame(body,accountPath);
const pendingKey=id=>'amaze:pending:'+profile+':'+id;
const unsent=slot=>slot.dirty||slot.saving||slot.queued;
const waitingForCloud=()=>Solo.waiting()||[...sessions.values()].some(unsent);
function clearJournal(id){
  try{sessionStorage.removeItem(pendingKey(id))}catch{}
}
function journal(id,value){
  try{sessionStorage.setItem(pendingKey(id),JSON.stringify(value))}catch{}
}
function journalDraft(slot){
  if(slot.dirty)journal(slot.id,{id:slot.id,draft:slot.draft,step:slot.step,round:slot.view.round,edit:slot.view.edit});
  else clearJournal(slot.id);
}
function restoreJournal(){
  const prefix=pendingKey('');
  try{
    for(const key of Object.keys(sessionStorage)){
      if(!key.startsWith(prefix))continue;
      const j=JSON.parse(sessionStorage.getItem(key)),slot=sessions.get(j.id);
      if(j.state){
        if(slot&&JSON.stringify(slot.state)===JSON.stringify(j.state)){clearJournal(j.id);continue}
        const restored={id:j.id,state:j.state,rev:j.rev,updated:Date.now()};
        sessions.set(j.id,restored);queueHotSeat(restored);
      }else if(j.draft&&slot?.view.phase==='build'&&slot.view.round===j.round&&slot.view.edit===j.edit){
        Object.assign(slot,{dirty:true,step:j.step,draft:j.draft,due:0});
      }else clearJournal(j.id);
    }
  }catch{}
}
function saveStatus(){
  if(!profile)return 'Sur ce navigateur';
  if(cloudIssue)return cloudIssue;
  if([...sessions.values()].some(slot=>slot.error))return 'Sauvegarde en attente. Nouvel essai automatique.';
  if(waitingForCloud())return 'Synchronisation…';
  return refreshing?'Actualisation…':'Sauvegardes synchronisées';
}
function displayStatus(){
  document.querySelectorAll('[data-sync]').forEach(n=>n.textContent=saveStatus());
}
function queueHotSeat(slot){
  const payload=JSON.stringify(slot.state);
  if(payload===slot.snapshot)return;
  slot.snapshot=payload;
  slot.queued=true;
  journal(slot.id,{id:slot.id,state:slot.state,rev:slot.rev||0});
  flushHotSeat(slot);
}
async function flushHotSeat(slot){
  if(slot.saving||!slot.queued||!profile)return;
  const {id}=slot;
  slot.saving=true;displayStatus();
  try{
    while(slot.queued&&sessions.get(id)===slot){
      slot.queued=false;
      const result=await accountRequest({action:'save',id,rev:slot.rev||0,state:slot.state});
      if(sessions.get(id)!==slot)return;
      slot.rev=result.rev;slot.updated=result.updated;cloudEpoch++;
      if(slot.queued)journal(id,{id,state:slot.state,rev:slot.rev});
      else clearJournal(id);
      slot.error='';slot.retryAt=0;
    }
  }catch(err){
    if(sessions.get(id)!==slot)return;
    if(err.status===409){
      // Another device advanced the original save. Keep both versions.
      sessions.delete(id);clearJournal(id);
      slot.id='local-'+secret().slice(0,20);slot.rev=0;slot.snapshot=null;
      sessions.set(slot.id,slot);slot.saving=false;queueHotSeat(slot);
      notify('Partie modifiée ailleurs. Ta progression est conservée dans une autre partie.');
      if(S.phase==='list')render();
      return;
    }
    slot.queued=true;slot.retryAt=Date.now()+7000;
    if(!slot.error)notify('Envoi en attente. Garde cet onglet ouvert pour synchroniser la partie.');
    slot.error=err.message;
  }finally{if(slot.id===id)slot.saving=false;displayStatus()}
}
function retrySaves(now){
  Solo.flush(now);
  for(const slot of sessions.values()){
    if(slot.queued&&!slot.saving&&slot.retryAt<=now)flushHotSeat(slot);
    if(slot!==current&&slot.dirty&&slot.due<=now&&!inFlight.has(slot.id))sync(slot,'draft',{maze:slot.draft});
  }
}
function accountExpired(){
  if(!profile)return;
  Solo.signOut();
  profile=null;current=null;cloudEpoch++;sessions=guests;cloudIssue='';
  returnHome();
  notify('Session terminée. Reconnecte-toi pour retrouver tes parties.');
}
async function refreshAccount(initial=false){
  if(!profile||current)return;
  if(refreshing)return refreshing;
  const epoch=cloudEpoch;
  refreshing=(async()=>{
    try{
      const data=await accountRequest({action:'list'});
      if(!profile||epoch!==cloudEpoch||current)return;
      Solo.receive(data.campaign||[]);
      const found=new Set();
      for(const row of data.saves){
        found.add(row.id);
        const slot=sessions.get(row.id);
        if(slot&&(unsent(slot)||inFlight.has(row.id)||slot.view?.version>row.view?.version||slot.rev>row.rev))continue;
        if(row.state)row.snapshot=JSON.stringify(row.state);
        if(row.view?.phase==='build')row.draft=row.view.own;
        sessions.set(row.id,row);
      }
      for(const [id,slot] of sessions)if(!found.has(id)&&!unsent(slot)&&!inFlight.has(id))sessions.delete(id);
      cloudIssue='';
      if(initial||recoverOnRefresh){recoverOnRefresh=false;restoreJournal()}
    }catch{
      if(initial)recoverOnRefresh=true;
      if(profile)cloudIssue='Actualisation impossible. Réessaie dans un instant.';
    }finally{
      refreshing=null;
      if(profile&&!current&&['home','list','account','atlas'].includes(S.phase))render();
    }
  })();
  displayStatus();return refreshing;
}
let recoverOnRefresh=false;
async function initAccount(){
  if(offlineBuild)return;
  busy(true);
  try{
    const reply=await requestGame(undefined,'/api/account');
    if(reply.profile){
      profile=reply.profile;sessions=new Map();Solo.receive([]);
      await refreshAccount(true);
    }
    if(new URL(location.href).searchParams.has('account')){
      S.phase='account';history.replaceState(null,'',location.pathname);
    }
  }catch{
    cloudIssue='Connexion indisponible. Tes parties restent dans ce navigateur.';
  }finally{busy(false);render()}
}
function accountLink(signout=false,code=''){
  const dest=signout?'/':code?'/?join='+encodeURIComponent(code):'/?account=1';
  const href=(signout?'/signout-with-chatgpt':'/signin-with-chatgpt')+'?return_to='+encodeURIComponent(dest);
  return `<a id="${signout?'logout':'signin'}" class="btn ${signout?'secondary':'primary'}" target="_top" href="${esc(href)}"><span>${icon(signout?'back':'cloud')}${signout?'Se déconnecter':'Continuer avec ChatGPT'}</span></a>`;
}
function cloudSummary(){
  return `<div class="sync-info">${icon('cloud')}<span role="status" data-sync>${esc(saveStatus())}</span>
    <button id="refreshCloud" aria-label="Actualiser les sauvegardes">${icon('reset')}</button></div>`;
}
function accountScreen(){
  const imports=[...guests.values()].filter(g=>!sessions.has(g.id));
  if(!profile)return `<section class="panel stack account">
    <h1 class="ornament">Mes sauvegardes</h1>
    <div class="cloud-emblem">${icon('cloud')}</div>
    <h2>Retrouve tes parties partout</h2>
    <p>Reprends tes duels en ligne et tes parties Hot Seat sur un autre appareil avec le même compte ChatGPT.</p>
    ${accountLink()}
    <p class="small">Tu peux choisir Google ou Apple sur l’écran de connexion de ChatGPT.</p>
    ${cloudIssue?'<p role="status">'+esc(cloudIssue)+'</p>':''}
    <div class="local-note"><strong>Sans compte</strong><p>Tu peux jouer directement. Tes sauvegardes restent dans ce navigateur. Tu pourras choisir celles à importer plus tard.</p></div>
    ${btn('home','Continuer sans compte','secondary')}
  </section>`;
  return `<section class="panel stack account">
    <h1 class="ornament">Mon compte</h1>
    ${cloudSummary()}
    <p>Connecté avec ChatGPT. Utilise ce même compte pour reprendre tes parties sur tous tes appareils.</p>
    ${btn('list','Mes parties ('+sessions.size+')')}
    ${Solo.accountInfo()}
    ${imports.length?`<div class="local-note"><strong>Importer depuis ce navigateur</strong>
      <p>Choisis les parties à ajouter. Les originaux restent accessibles en mode invité. Les duels en ligne gardent la même progression.</p>
      ${imports.map(g=>`<button class="import-save" data-import="${esc(g.id)}"><span>${g.view?'En ligne':'Hot Seat'} · ${sessionTitle(g)}</span><b>Importer</b></button>`).join('')}</div>`:''}
    ${accountLink(true)}
    <button class="link" id="home">Retour à l’accueil</button>
  </section>`;
}
async function importGuest(id){
  const guest=guests.get(id);
  if(!profile||!guest||sessions.has(id))return;
  busy(true);
  try{
    if(guest.view){
      const view=await requestGame({action:'link',code:id,key:guest.key});
      const slot={id,view,updated:Date.now()};
      if(view.phase==='build'&&guest.dirty&&guest.view.round===view.round&&guest.view.edit===view.edit&&!view.ready[view.seat]){
        Object.assign(slot,{dirty:true,draft:guest.draft,step:guest.step,due:0});
      }
      storeGame(slot);
    }else{
      const data=await accountRequest({action:'save',id,state:guest.state,rev:0});
      const snapshot=JSON.stringify(guest.state);
      sessions.set(id,{id,rev:data.rev,state:JSON.parse(snapshot),updated:data.updated,snapshot});
    }
    cloudEpoch++;render();notify('Partie ajoutée à ton compte.');
  }catch(err){notify(err.message)}finally{busy(false)}
}
async function removeCloudSave(id){
  const slot=sessions.get(id);
  if(!slot||unsent(slot)){notify('Attends la fin de la synchronisation.');return}
  busy(true);
  try{
    await accountRequest({action:'remove',id,rev:slot.rev});
    cloudEpoch++;forget(id);dialog.close();render();
  }catch(err){notify(err.message)}finally{busy(false)}
}
function accountClick(b){
  if(b.id==='account'){
    S.phase='account';render();if(profile)refreshAccount();return true;
  }
  if(b.id==='loginJoin'){
    const code=document.getElementById('joinCode').value.toUpperCase().replace(/[\s-]/g,'');
    modal('Connexion',`<p>Choisis Google ou Apple dans ChatGPT. Tu retrouveras le code de ce duel après la connexion.</p>
      ${accountLink(false,/^[A-Z2-9]{6}$/.test(code)?code:'')}${btn('dismiss','Continuer sans compte','secondary')}`);
    return true;
  }
  if(b.id==='refreshCloud'){refreshAccount();return true}
  if(!profile)return false;
  if(b.dataset.import){importGuest(b.dataset.import);return true}
  if(b.dataset.forget){
    const id=b.dataset.forget;
    modal('Retirer du compte ?',`<p>Cette partie disparaîtra de ton compte sur tous tes appareils. Les sauvegardes invité resteront dans leur navigateur.</p>
      ${btn('dismiss','Conserver')}<button class="link" data-remove="${esc(id)}">Retirer du compte</button>`);
    return true;
  }
  if(b.dataset.remove){removeCloudSave(b.dataset.remove);return true}
  return false;
}
document.addEventListener('click',e=>{
  if(!e.target.closest?.('#logout'))return;
  if(waitingForCloud()&&!window.confirm('Certaines modifications ne sont pas synchronisées. Te déconnecter quand même ?')){
    e.preventDefault();return;
  }
  try{localStorage.setItem('amaze:logout',String(Date.now()))}catch{}
});
window.addEventListener('storage',e=>{if(e.key==='amaze:logout'&&profile)accountExpired()});
window.addEventListener('pageshow',e=>{if(e.persisted&&!offlineBuild)location.reload()});

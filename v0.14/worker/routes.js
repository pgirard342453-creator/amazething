export default {
  async fetch(request,env){
    const path=new URL(request.url).pathname;
    if(['/api/duel','/api/account','/api/saves'].includes(path))return api(request,env,path);
    const file=files[path==='/'?'/index.html':path];
    if(!file)return new Response('Introuvable',{status:404});
    const [mime,content]=file;
    const bytes=Uint8Array.from(atob(content),s=>s.charCodeAt(0));
    return new Response(request.method==='HEAD'?null:bytes,{headers:{
      'content-type':mime,'cache-control':mime.startsWith('text/')?'no-cache':'public, max-age=86400',
      'referrer-policy':'no-referrer','x-content-type-options':'nosniff'
    }});
  }
};

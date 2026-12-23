import fs from 'node:fs';
const read=f=>fs.readFileSync(f,'utf8');
const types={webp:'image/webp',woff2:'font/woff2',mp3:'audio/mpeg',svg:'image/svg+xml',html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',txt:'text/plain'};
const files={};
for(const name of fs.readdirSync('client',{recursive:true})){
  const file='client/'+name;
  if(fs.statSync(file).isDirectory())continue;
  const type=types[name.split('.').pop()];
  if(!type)throw Error('Unknown asset '+name);
  files['/'+name]=[type,fs.readFileSync(file).toString('base64')];
}
const worker=read('client/game.js')+'\n'+read('client/campaign.js')+'\n'+read('worker/api.js')+'\n'+read('worker/accounts.js')+'\nconst files='+JSON.stringify(files)+';\n'+read('worker/routes.js');
fs.mkdirSync('dist/server',{recursive:true});
fs.writeFileSync('dist/server/index.js',worker);
fs.cpSync('.openai','dist/.openai',{recursive:true});
fs.cpSync('drizzle','dist/drizzle',{recursive:true});
if(process.argv.includes('--offline')){
 const data=p=>'data:'+files['/'+p].join(';base64,');
 const css=read('client/style.css').replaceAll('url(art/atlas.webp)','var(--atlas)').replace(/url\(([^)]+)\)/g,(_,p)=>'url("'+data(p)+'")');
 const scripts=['game','qr','online','account','campaign','solo-art','solo','ui'].map(f=>'<script>\n'+read('client/'+f+'.js').replace("'crypt.mp3'","'"+data('crypt.mp3')+"'")+'\n</script>').join('\n');
 const html=read('client/index.html').replace(/  <link rel="preload".*\n/g,'').replace(/  <script defer.*\n/g,'').replace('art/flame.svg',data('art/flame.svg')).replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n:root{--atlas:url("'+data('art/atlas.webp')+'")}\n'+css+'\n</style>').replace('</body>',()=>'<script>window.AMAZE_OFFLINE=true</script>'+scripts+'\n<!--\n'+read('client/fonts/jersey-license.txt')+'\n'+read('client/fonts/nunito-license.txt')+'\n-->\n</body>');
 fs.mkdirSync('.local',{recursive:true});fs.writeFileSync('.local/labyrinthe-duel-v0-16.html',html);
}

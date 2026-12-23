import './build.mjs';
import {database} from './sqlite.mjs';
import {createServer} from 'node:http';
import fs from 'node:fs';
const {default:worker}=await import('../dist/server/index.js');
fs.mkdirSync('.local',{recursive:true});
const env={DB:database('.local/preview.sqlite')};
const port=process.argv.includes('--port')?Number(process.argv[process.argv.indexOf('--port')+1]):Number(process.env.PORT||5173);
createServer(async(req,res)=>{
  try{
    const body=[];for await(const c of req)body.push(c);
    // Only the Sites gateway can provide an authenticated identity.
    for(const k of Object.keys(req.headers))if(k.startsWith('oai-authenticated-'))delete req.headers[k];
    const response=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body:body.length?Buffer.concat(body):undefined}),env);
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
  }catch{res.writeHead(500);res.end()}
}).listen(port,process.argv.includes('--host')?process.argv[process.argv.indexOf('--host')+1]:'127.0.0.1',()=>console.log('Preview ready on '+port));

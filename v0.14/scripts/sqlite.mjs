import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
export function database(path=':memory:'){
  const db=new DatabaseSync(path);
  const legacy=db.prepare("SELECT name FROM sqlite_master WHERE name='duels'").get();
  const version=db.prepare('PRAGMA user_version').get().user_version||(legacy?1:0);
  const files=fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort();
  for(let i=version;i<files.length;i++){
    db.exec('BEGIN;\n'+fs.readFileSync('drizzle/'+files[i],'utf8')+';\nPRAGMA user_version='+(i+1)+';\nCOMMIT;');
  }
  return {prepare(sql){
    const stmt=db.prepare(sql);
    return {bind(...args){return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}};
  }};
}

import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
export function database(path=':memory:'){
  const db=new DatabaseSync(path);
  if(!db.prepare("SELECT name FROM sqlite_master WHERE name='duels'").get())
    for(const f of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+f,'utf8'));
  return {prepare(sql){
    const stmt=db.prepare(sql);
    return {bind(...args){return {first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})}}};
  }};
}

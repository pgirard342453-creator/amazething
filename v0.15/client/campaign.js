"use strict";
// This deterministic ruleset runs both on the device and in the save service.
// Rooms are authored north to south. Coordinates in the layouts are zero-based.
const Campaign=(()=>{
  const worlds=[
    ['La Crypte des braises','#ffb04e','Braises'],
    ['Les Galeries oubliées','#69f6fe','Échos'],
    ['Le Temple englouti','#54f6bf','Trappes'],
    ['Les Catacombes','#fa91c4','Sentinelles'],
    ['La Forteresse de glace','#a6e5ff','Glace'],
    ['La Cité mécanique','#ffd265','Engrenages'],
    ['Les Abysses','#bc9aff','Brume'],
    ['Le Sanctuaire éternel','#ffe491','Gardien']
  ];
  // # stone, G crystal, R bonus rune, K key, O exit, T paired portal,
  // D echo gate, P plate, I ice, A/B shutters, F dragon.
  const rooms=[
    [0,'La première flamme','Évasion','Rejoins la porte dorée.','Les murs invisibles apparaissent au premier choc. Essaie de passer au centre.',
      ['...#O','.#...','...#.','.#...','S..#.'],{edges:'02S 21E 12E',bonus:'clean',par:10}],
    [0,'Les deux éclats','Trésor','Ramasse les deux cristaux puis sors.','Tu peux commencer par l’un ou l’autre des cristaux. La rune violette est facultative.',
      ['G...#O','.##.#.','..R...','.#.##.','S..G..'],{edges:'20E 02E 34E',bonus:'rune',par:22}],
    [0,'Les murs de cendre','Mémoire','Récupère la clé et rejoins la porte.','Observe les murs pendant cinq secondes. Il faut passer par le haut pour atteindre la clé.',
      ['..#..O','......','.#..#.','......','S.#..K'],{edges:'04E 13E 31N 33E 53N 41E 01E 22E',memory:true,bonus:'clean',par:25}],
    [1,'Un pas à deux','Écho','Ouvre la grille avec ton écho.','Va sur la dalle bleue. Crée un écho puis dirige-toi vers la porte. Ton double termine sa course sur la dalle.',
      ['..#.#.O','P...#..','.#.S.D.','....#..','..#.#..'],{bonus:'one',par:12}],
    [1,'Le pacte des ombres','Trésor','Récupère les trois cristaux.','Les objets ramassés restent dans ta poche quand tu crées un écho. Prends le cristal de gauche avant de le créer.',
      ['P..#..G','.#.#.#.','G..D..O','##.#.##','S..#.G.'],{edges:'00E 50E 40S',bonus:'clean',par:32}],
    [1,'La cloche fêlée','Survie','Franchis la grille avant l’effondrement.','L’écho avance aussi quand tu attends. La grille s’ouvre au moment où il entre sur la dalle.',
      ['P..#..O','##.#.#.','...#R#.','.#.D...','S..#.#.'],{edges:'22S 53W',limit:31,bonus:'rune',par:25}],
    [2,'Les puits jumeaux','Trappes','Emprunte le vortex pour trouver la clé.','Les vortex violets sont reliés. Un seul pas suffit pour traverser le gouffre.',
      ['.T.#..O','.#.#.#.','...#K#.','##.#...','S..#.T.'],{edges:'20S 53E',bonus:'clean',par:19}],
    [2,'Le courant fantôme','Écho','Active la dalle et prends la clé.','Emprunte le vortex pour gagner la rive du haut. Crée ton écho sur la dalle puis prends la clé.',
      ['P.....T','.##..#.','...R...','#######','T..#..O','.#.D.#.','S.K#...'],{bonus:'rune',par:32}],
    [3,'Le veilleur','Infiltration','Vole la clé et rejoins la sortie.','Le cercle rouge annonce le prochain pas du monstre. Attends pour le laisser passer.',
      ['..K#.O','.##.#.','......','.##.#.','S...#.'],{guards:['02 12 22 32 42 52 42 32 22 12'],bonus:'safe',par:26}],
    [3,'La berceuse','Diversion','Endors la sentinelle et prends la clé.','Arrête-toi juste à côté du gardien et crée un écho. Une fois ton double à côté de lui, tu pourras traverser sa case.',
      ['..#..O','..#.#.','S...K.','..#.#.','R.#...'],{guards:['22'],lure:true,bonus:'rune',par:14}],
    [3,'La fuite des reliques','Survie','Rapporte les deux cristaux avant la chute.','Les deux sentinelles patrouillent à des rythmes différents. Les vortex permettent de les contourner.',
      ['G.....O','.#...#.','...#..T','.#...#.','T..#..G','S.....#'],{guards:['01 02 03 02','40 50 60 50'],limit:36,bonus:'safe',par:28}],
    [4,'Le lac de verre','Glissade','Glisse jusqu’aux deux cristaux.','Sur la glace, tu glisses en ligne droite jusqu’au sol sec ou jusqu’à un obstacle. Une glissade vaut un tour.',
      ['GII..#O','I##I.#.','I..III.','I.#I##I','SII..IG'],{bonus:'clean',par:10}],
    [4,'Le miroir du nord','Mémoire','Mémorise les freins de glace et trouve la clé.','Un mur peut arrêter ta glissade au bon endroit. Cherche aussi la rune près du départ.',
      ['.II..IK','I##I##I','.IIIII.','I#.##.I','RIIIII.','S##.##O'],{edges:'20E 32E 34E 00S',memory:true,bonus:'rune',par:16}],
    [5,'Le battement','Cadence','Passe les herses et trouve la sortie.','Vert, la voie est libre pour ce pas. Rouge, attends. Les herses changent à chaque tour.',
      ['..#..O','.#.B#.','S.B#..','.#.A#.','..#...'],{bonus:'clean',par:9}],
    [5,'Deux temps, trois clés','Collecte','Ouvre la sortie avec les trois clés.','Traverse les herses au bon moment. Une herse qui se ferme sous tes pieds ne te bloque pas.',
      ['K..#K.O','.##B##.','..A..B.','.#.#.#.','S..A..K'],{edges:'22S 12E',bonus:'clean',par:25}],
    [5,'La dernière seconde','Survie','Traverse le mécanisme avant son arrêt.','Récupère la clé après avoir envoyé ton écho au nord. Attends une fois devant la grille si nécessaire.',
      ['.AP#..O','.###B#.','...#..K','.#.D.#.','S.B#..A'],{limit:27,bonus:'one',par:20}],
    [6,'La lanterne perdue','Exploration','Trouve les deux cristaux dans la brume.','La lanterne éclaire les cases proches. Les zones visitées restent dessinées en sourdine. Explore les deux coins opposés.',
      ['G..#..O','.##.#..','....#.#','.#.....','..#.##.','S...#.G'],{fog:true,edges:'31S 32S 23E',bonus:'clean',par:30}],
    [6,'La marée noire','Infiltration','Retrouve la clé et échappe à la sentinelle.','Rejoins le vortex au nord-ouest. La sentinelle fait des allers-retours le long du passage central.',
      ['T..#..K','.#.#.#.','...#...','.#...#.','.#.#.#.','S..#.T.','R#.#..O'],{fog:true,guards:['23 33 43 33'],edges:'21S 42E 45E',bonus:'rune',par:22}],
    [7,'Les quatre vents','Écho','Prends la clé et les cristaux grâce à l’écho.','Glisse vers la gauche pour atteindre le vortex. Prends le cristal du haut avant de rejoindre la dalle.',
      ['P.III..T','.###.##.','...G....','########','TII..#GO','##.S.D.#','R.IIK#..'],{edges:'20E 24S',bonus:'rune',par:32}],
    [7,'Azhur, le dévoreur','Boss','Brise les trois cristaux puis gagne la sortie.','Laisse un écho sur la dalle pour entrer. Toutes les trois actions, Azhur frappe la ligne ou la colonne rouge. Quitte-la avant le souffle.',
      ['P..#G..O','.#.#.#..','...#...G','.#.D.F#.','...#....','.#.#.#..','S..#G...'],{boss:true,bonus:'safe',par:39}]
  ];
  const manhattan=(l,a,b)=>Math.abs(a%l.w-b%l.w)+Math.abs(Math.floor(a/l.w)-Math.floor(b/l.w));
  const barrier=(a,b)=>Math.min(a,b)+'-'+Math.max(a,b);
  const levels=rooms.map(([world,name,type,goal,hint,rows,opt],index)=>{
    const w=rows[0].length,h=rows.length,tiles=rows.join('');
    const scan=ch=>[...tiles].flatMap((t,i)=>t===ch?[i]:[]);
    const dirs={N:-w,S:w,W:-1,E:1};
    const xy=s=>Number(s[0])+w*Number(s[1]);
    const walls=(opt.edges||'').split(' ').filter(Boolean).map(s=>[xy(s),xy(s)+dirs[s[2]]]);
    const patrols=(opt.guards||[]).map(route=>route.split(' ').map(xy));
    const plate=tiles.indexOf('P');
    return {...opt,world,name,type,goal,hint,w,h,tiles,dirs,index,walls,patrols,plate,
      echo:plate>=0||!!opt.lure,start:tiles.indexOf('S'),exit:tiles.indexOf('O'),
      loot:[...scan('G'),...scan('K')],portals:scan('T'),clockwork:/[AB]/.test(tiles),
      blocked:new Set(walls.map(([a,b])=>barrier(a,b)))};
  });
  const challenge={clean:'Aucun choc contre un mur',one:'Un seul écho',safe:'Aucune capture',rune:'Récupérer la rune violette'};
  function begin(l){
    return {pos:l.start,turn:0,steps:'',revealed:[],seen:[l.start],taken:[],route:[],ghost:[],age:0,
      guards:l.patrols.map(()=>0),rune:false,echoes:0,crashes:0,hits:0,beam:null,event:'',won:false,lost:false};
  }
  const shade=(l,s)=>!s.echoes?-1:s.age?s.ghost[s.age-1]:l.start;
  const lit=(l,s,pos)=>!l.fog||manhattan(l,s.pos,pos)<=2;
  const open=(l,s)=>l.plate!==-1&&shade(l,s)===l.plate;
  const shut=(tile,turn)=>tile==='A'?turn%2===1:tile==='B'&&turn%2===0;
  const asleep=(l,s,p)=>s.echoes>0&&manhattan(l,shade(l,s),p)<=1;
  const hitByFire=(l,beam,p)=>beam!==null&&(beam.row?Math.floor(p/l.w):p%l.w)===beam.line;
  function tick(l,s,cmd){
    if(s.won||s.lost||!['N','S','E','W','.','X'].includes(cmd))return false;
    if(cmd==='.'&&!l.echo&&!l.clockwork&&!l.patrols.length)return false;
    if(cmd==='X'){
      if(!l.echo||!s.route.length)return false;
      s.ghost=s.route;s.route=[];s.age=0;s.pos=l.start;s.echoes++;s.steps+=cmd;
      s.event='echo';return true;
    }
    s.steps+=cmd;s.event=cmd==='.'?'wait':'walk';
    s.age=Math.min(s.ghost.length,s.age+1);
    const sleeping=l.patrols.map((r,i)=>asleep(l,s,r[s.guards[i]]));
    const dangerous=new Set();
    l.patrols.forEach((r,i)=>{
      if(sleeping[i])return;
      dangerous.add(r[s.guards[i]]);s.guards[i]=(s.guards[i]+1)%r.length;dangerous.add(r[s.guards[i]]);
    });
    let caught=false;
    if(cmd!=='.'){
      let sliding=false;
      for(;;){
        const p=s.pos+l.dirs[cmd],t=l.tiles[p],edge=barrier(s.pos,p);
        const wall=l.blocked.has(edge);
        if(!t||manhattan(l,p,s.pos)!==1||t==='#'||t==='F'||wall||shut(t,s.turn)||(t==='D'&&!open(l,s))){
          if(wall&&!s.revealed.includes(edge))s.revealed.push(edge);
          if(!sliding){
            s.crashes++;s.event=wall?'wall':t==='D'?'gate':shut(t,s.turn)?'shutter':'stone';
          }
          break;
        }
        s.pos=p;
        if(t==='T'){
          s.pos=l.portals.find(x=>x!==p);s.event='warp';
        }
        if(dangerous.has(s.pos)){caught=true;break}
        if(t!=='I')break;
        sliding=true;s.event='ice';
      }
    }
    s.turn++;
    if(!s.seen.includes(s.pos))s.seen.push(s.pos);
    const fire=hitByFire(l,s.beam,s.pos);
    if(caught||dangerous.has(s.pos)||fire){
      s.hits++;s.pos=l.start;s.route=[];s.event=fire?'fire':'caught';
    }else{
      s.route.push(s.pos);
      if(l.loot.includes(s.pos)&&!s.taken.includes(s.pos)){s.taken.push(s.pos);s.event='loot'}
      if(l.tiles[s.pos]==='R'&&!s.rune){s.rune=true;s.event='rune'}
      if(s.pos===l.plate)s.event='plate';
      if(s.pos===l.exit){
        if(s.taken.length===l.loot.length){s.won=true;s.event='win'}else s.event='locked';
      }
    }
    s.beam=null;
    if(l.boss&&s.taken.length<l.loot.length&&s.turn%3===2){
      const row=s.turn%6===2;
      s.beam={row,line:row?Math.floor(s.pos/l.w):s.pos%l.w};
    }
    if(!s.won&&l.limit&&s.turn>=l.limit){s.lost=true;s.event='lost'}
    return true;
  }
  function replay(l,steps){
    const s=begin(l);
    if(typeof steps!=='string'||steps.length>5000||/[^NSEW.X]/.test(steps))return null;
    for(const c of steps)if(!tick(l,s,c))return null;
    return s;
  }
  function stars(l,s){
    const bonus={rune:s.rune,one:s.echoes===1,clean:s.crashes===0,safe:s.hits===0}[l.bonus];
    return [s.won,s.won&&s.turn<=l.par,s.won&&bonus];
  }
  return {worlds,levels,challenge,begin,tick,replay,stars,shade,lit,open,shut,asleep,hitByFire,barrier,manhattan};
})();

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
  // # stone, G crystal, 1..4 ordered crystals, R bonus rune, K key, O exit, T/U paired portals,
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
  // Stored level IDs never change. The two routes share worlds, but each has its own first room.
  const challengeStart=rooms.length;
  const challenges=[
    // La Crypte des braises · 21–23
    [0,'La ronde des torches','Relais','Prends les cristaux 1, 2 et 3 dans l’ordre, puis sors.','Commence par le cristal en bas à droite. Tu peux passer sur un numéro éteint et y revenir plus tard.',
      ['2..#..O','.#...#.','...3...','.#.#.#.','S.....1'],{edges:'20W 21S',bonus:'clean',par:30}],
    [0,'Le puits de suie','Mémoire','Rassemble les deux clés des couloirs secrets.','Observe surtout les passages au nord du point de départ. La rune se cache dans le couloir de gauche.',
      ['K..#...K','.#...##.','...#....','##.S.#.#','R..#....','.#...##.','...#.O..'],{memory:true,edges:'10E 31E 44E 62E 25E 46N',bonus:'rune',par:44}],
    [0,'Sous les cendres','Survie','Ramasse les quatre cristaux avant l’effondrement.','Commence par l’une des deux ailes et fais le tour de la salle. Tu peux revenir au centre par le haut.',
      ['G...#..G','.##...#.','..#.#...','#..O..#.','..#.#...','.#..S##.','G..#...G'],{edges:'02E 53S 43W',limit:45,bonus:'clean',par:40}],

    // Les Galeries oubliées · 24–26
    [1,'Le fil d’Ariane','Écho','Prends la clé et ouvre la grille avec ton écho.','Enregistre un trajet qui passe par la clé et se termine sur la dalle. Récupère la rune pendant que ton écho avance.',
      ['..K.#..O','.##.#.#.','P...#...','##.S.D#.','....#...','.##.#.#.','R...#...'],{edges:'10E 23S 54S',bonus:'rune',par:33}],
    [1,'Le chœur de pierre','Relais','Active les trois cristaux dans l’ordre grâce à l’écho.','Prends le premier cristal avant d’enregistrer ton écho sur la dalle. Tu peux ensuite longer le bas pour atteindre la grille.',
      ['...P#..2','.#..#.#.','1...#...','..#.#.#.','.#..D.#.','S..##3.O'],{edges:'52E',bonus:'one',par:36}],
    [1,'Les portes jumelles','Survie','Franchis les deux grilles et récupère les deux clés.','La dalle ouvre les deux grilles. Rejoins la dalle puis explore les deux ailes. Laisse ton écho en place pendant la traversée.',
      ['K.#...#O.','..#.#.#..','..D.S.D..','###.#.#.#','###...#.K','####.####','###.P.###'],{limit:46,bonus:'one',par:37}],

    // Le Temple englouti · 27–30
    [2,'Les deux courants','Vortex','Traverse les deux paires de vortex et prends la clé.','Le violet mène à l’îlot de la clé. Le vortex doré te conduit vers la sortie. Les deux couleurs ne se mélangent pas.',
      ['..T#K..#O.','.#.#.#.#.#','...#..U#..','##.#.####.','S..#T..#U.'],{edges:'01S 40E',bonus:'clean',par:23}],
    [2,'Les jardins noyés','Relais','Trouve les trois cristaux dans l’ordre des marées.','Emprunte le vortex violet deux fois pour revenir au centre après le premier cristal. Pars ensuite vers le doré.',
      ['1..#T..#O','.###.#.#.','..T#..2#.','####.#.#.','###R...#3','####.#.#.','####S.U#U'],{bonus:'rune',par:34}],
    [2,'L’île des offrandes','Écho','Atteins la dalle isolée et rapporte les deux cristaux.','Laisse un écho sur la dalle après avoir récupéré le cristal de l’île. Retourne au départ pour passer la grille.',
      ['P...#..G','.#.##.#.','G..T#..O','#####.##','..#.D...','T...#.#.','..#S#...'],{edges:'10E 54E',bonus:'one',par:30}],
    [2,'La chambre des eaux','Mémoire','Retrouve les trois clés en suivant les vortex.','Mémorise le passage tout à droite. Pense à retraverser le violet après avoir visité la salle du nord.',
      ['K..#...#K','.###.#.#.','..T#.#.#.','####T..#.','...#.#.#.','.K.#..U#U','.#...#.#.','...#S..#O'],{memory:true,edges:'50E 53E 06S',bonus:'clean',par:42}],

    // Les Catacombes · 31–34
    [3,'Le pas du guetteur','Infiltration','Vole les deux clés sous les yeux des gardiens.','Observe les deux sentinelles. Les renfoncements à l’écart de leur trajet permettent d’attendre sans danger.',
      ['..K.#..O','.#..#.#.','........','##.#.##.','........','.#.#.#.#','S..#..K.'],{guards:['02 12 22 32 42 52 62 72 62 52 42 32 22 12','74 64 54 44 34 24 14 04 14 24 34 44 54 64'],bonus:'safe',par:29}],
    [3,'La patrouille de minuit','Relais','Allume les trois cristaux dans l’ordre et échappe aux patrouilles.','Les gardiens font des allers-retours sur les deux longues colonnes. Reste au centre pour observer leur rythme.',
      ['.2.#..O','...#...','.#...#.','...S...','.#.#.#.','1..#..3','...#...'],{guards:['20 21 22 23 24 25 26 25 24 23 22 21','46 45 44 43 42 41 40 41 42 43 44 45'],bonus:'safe',par:31}],
    [3,'Le sommeil du colosse','Diversion','Endors le colosse et dérobe les deux reliques.','Crée ton écho sur la case juste à gauche du gardien immobile. Dans la seconde salle, évite la patrouille verticale.',
      ['R..#..G.','.#.#.#..','S.......','.#.#.#.#','...#...O','.#.#.#..','...#G...'],{guards:['32','70 71 72 71'],lure:true,bonus:'rune',par:30}],
    [3,'La relève','Survie','Sors avec les deux clés avant la fermeture du tombeau.','Passe par le vortex pour éviter un deuxième passage devant les gardiens. Surveille les cercles rouges sur la rangée du bas.',
      ['..K.#..O','.#..#.#.','....#...','.#.##..#','...T....','.#.###.#','T..#S..K'],{guards:['00 10 20 30 20 10','54 64 74 64 54 44','06 16 26 16'],limit:44,bonus:'safe',par:36}],

    // La Forteresse de glace · 35–38
    [4,'Le grand dégel','Glissade','Glisse jusqu’aux trois cristaux et rejoins la porte.','Traverse le lac par ses bords. Une case sans glace te permet de changer de direction.',
      ['GII..IIG','I##I.#.I','I..III.I','..#G#...','I..III#I','I##.##.I','SII..IIO'],{edges:'30E 52E',bonus:'clean',par:15}],
    [4,'Le prisme bleu','Relais','Rejoins les trois cristaux dans l’ordre sans perdre ton élan.','Va d’abord vers la droite. Le couloir de glace au nord mène au deuxième cristal.',
      ['2II..IIO','I##I##.I','...III..','I#I##I#I','3II..II.','I##I##.I','SII..II1'],{edges:'22E 44E',bonus:'clean',par:19}],
    [4,'La crevasse','Mémoire','Récupère les deux clés des lacs gelés.','Le vortex relie les deux rives. Observe où les murs interrompent les grandes glissades. La rune est sur la rive de départ.',
      ['KII.#K.IO','I#.I#I##I','.II.#..I.','I#I.###.I','R..T#TII.','I##I#I#.I','SII.#.II.'],{memory:true,edges:'10E 12E 62E 83N',bonus:'rune',par:21}],
    [4,'Le double de givre','Écho','Glisse jusqu’à la dalle et prends les deux cristaux.','Passe par le cristal du haut avant de terminer ta glissade sur la dalle. Ton écho rejoue chaque glissade en un seul tour.',
      ['GII.#.IIO','I##I#I##I','.II.#.II.','I#.PD..#I','.II.#.II.','I##I#I##I','SII.#.IIG'],{bonus:'one',par:22,limit:32}],

    // La Cité mécanique · 39–42
    [5,'À contretemps','Cadence','Ramasse les deux clés en traversant les herses.','Attends sur une herse si la suivante est rouge. Les deux clés se trouvent aux coins opposés du mécanisme.',
      ['K..B.#.O','.#.#.A.#','A#B#.#B#','..A.B...','.#.#.#.#','B#A#B#A#','S..A...K'],{bonus:'clean',par:32}],
    [5,'Le carillon','Relais','Fais sonner les quatre cristaux dans l’ordre.','L’anneau extérieur est plus rapide pour les deux premiers cristaux. Pour le dernier, reviens vers le centre.',
      ['2..A..3','.#.#.#.','B..#..A','.#.4.#.','A..#..B','.#.#.#.','1..B..O','###S###'],{bonus:'clean',par:34}],
    [5,'Le convoi','Infiltration','Dérobe les clés sans rater l’ouverture des herses.','Les sentinelles traversent les deux ponts. Attends dans les alcôves pour laisser passer la patrouille.',
      ['K..#...O','.#.A.#.#','........','##B###A#','........','.#.#B#.#','S..#...K'],{guards:['02 12 22 32 42 52 62 72 62 52 42 32 22 12','44 34 24 14 04 14 24 34 44 54 64 74 64 54'],bonus:'safe',par:36}],
    [5,'La clé des heures','Survie','Place ton écho et rapporte les deux clés à temps.','Prends la clé de gauche avant de créer ton écho sur la dalle du haut. Utilise le temps du retour pour récupérer la rune.',
      ['K..AP#..O','.#.#.#A#.','..B..#.#.','.#.#.D.B.','A..#.#.#.','.#.B.#A#.','R..#S#.K.'],{limit:50,bonus:'rune',par:44}],

    // Les Abysses · 43–46
    [6,'L’archipel obscur','Brume','Retrouve les trois cristaux dans la pénombre.','Les cristaux brillent dans trois coins différents. La porte est au sud-est. Le passage du milieu permet de changer de rive.',
      ['G..#...G','.#...##.','..##....','#..S.##.','.#.#....','...##.#.','G#....#O'],{fog:true,edges:'10E 64E',bonus:'clean',par:40}],
    [6,'Le phare éteint','Relais','Rallume les trois cristaux dans l’ordre dans la brume.','Le premier cristal est au nord-ouest, le deuxième au sud-est. Le dernier est au nord de la grande colonne. Cherche aussi la rune au sud-ouest.',
      ['1...#3..O','.##.#.#.#','..#...#..','#..S#..#.','..#.#.#..','.#..#...#','R..#...2.'],{fog:true,edges:'32S 35W 74E',bonus:'rune',par:42}],
    [6,'La gueule du gouffre','Infiltration','Évite les guetteurs et vole les clés des deux rives.','Explore le nord avant de prendre le vortex à l’est du départ. Le second guetteur se déplace verticalement.',
      ['K..#..#..','.#.#..#.O','....#....','##.####.#','..T.#T...','.#..#.#.#','S...#..K.'],{fog:true,guards:['02 12 22 32 22 12','70 71 72 73 74 75 76 75 74 73 72 71'],bonus:'safe',par:42}],
    [6,'La lueur du fond','Survie','Guide ton écho jusqu’à la dalle et récupère les deux cristaux.','Monte par la gauche pour atteindre la dalle en passant par le premier cristal. Va chercher la rune près de la grille pendant le trajet de ton écho.',
      ['...P#...O','.#.##.#.#','G#.R#.#..','..#.D..#.','.#..##.#.','...##..#.','.#.S#..G.'],{fog:true,edges:'52S',limit:55,bonus:'rune',par:43}],

    // Le Sanctuaire éternel · 47–50
    [7,'Les anneaux célestes','Relais','Allume les quatre cristaux en passant par les deux vortex.','Le premier cristal est près du départ. Visite l’îlot central par le violet, puis glisse vers le vortex doré.',
      ['.I1#2I.#O','I#.#I#I#.','..T#..3#.','I#.##I##I','SII#T.U#4','####.###U'],{bonus:'clean',par:21}],
    [7,'La garde royale','Survie','Passe les herses et emporte les trois clés avant l’effondrement.','Les deux sentinelles patrouillent à des hauteurs différentes. Le vortex relie les deux ailes au sud.',
      ['K..#..K.O','.#A#.##.#','.........','##B#B##A#','..T#..#K.','.#.#.#.#.','....S...T'],{guards:['02 12 22 32 42 52 62 72 82 72 62 52 42 32 22 12','06 16 26 36 26 16'],limit:53,bonus:'safe',par:37}],
    [7,'Les marches du trône','Écho','Ramasse les trois cristaux et ouvre le chemin du trône.','Glisse d’abord vers le cristal au nord-ouest, puis termine sur la dalle. La rune est en bas, côté droit. Les herses continuent de battre pendant le trajet de l’écho.',
      ['GII.#..GO','I##A#B##I','.II.#.II.','B#..#.#.I','..#PD..A.','I##I#I##I','SII.#G.IR'],{bonus:'rune',par:29}],
    [7,'Le dernier souffle','Boss','Brise les quatre cristaux et défais Azhur une dernière fois.','Prends le premier cristal avant de créer ton écho sur la dalle. Azhur frappe tous les deux tours. Quand la ligne rougit, sors-en immédiatement.',
      ['P..#..G.O','.#.#B##.#','..G#....G','.#.D..F#.','...#.##..','.#.#A..#.','S..#G...R'],{boss:true,breath:2,bonus:'rune',par:49}]
  ];
  const manhattan=(l,a,b)=>Math.abs(a%l.w-b%l.w)+Math.abs(Math.floor(a/l.w)-Math.floor(b/l.w));
  const barrier=(a,b)=>Math.min(a,b)+'-'+Math.max(a,b);
  const levels=rooms.concat(challenges).map(([world,name,type,goal,hint,rows,opt],index)=>{
    const w=rows[0].length,h=rows.length,layout=rows.join(''),tiles=layout.replace(/[1-4]/g,'G');
    const order=[...'1234'].map(n=>layout.indexOf(n)).filter(p=>p>=0);
    const scan=ch=>[...tiles].flatMap((t,i)=>t===ch?[i]:[]);
    const dirs={N:-w,S:w,W:-1,E:1};
    const xy=s=>Number(s[0])+w*Number(s[1]);
    const walls=(opt.edges||'').split(' ').filter(Boolean).map(s=>[xy(s),xy(s)+dirs[s[2]]]);
    const patrols=(opt.guards||[]).map(route=>route.split(' ').map(xy));
    const plate=tiles.indexOf('P');
    const pairs=[scan('T'),scan('U')].filter(pair=>pair.length);
    return {...opt,world,name,type,goal,hint,w,h,tiles,dirs,index,walls,patrols,plate,order,
      route:index>=challengeStart?1:0,previous:index===0||index===challengeStart?null:index-1,
      echo:plate>=0||!!opt.lure,start:tiles.indexOf('S'),exit:tiles.indexOf('O'),
      loot:[...scan('G'),...scan('K')],portals:pairs.flat(),pairs,clockwork:/[AB]/.test(tiles),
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
        if(t==='T'||t==='U'){
          const pair=l.pairs.find(points=>points.includes(p));
          s.pos=pair[0]===p?pair[1]:pair[0];s.event='warp';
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
      if(l.loot.includes(s.pos)&&!s.taken.includes(s.pos)){
        if(l.order.includes(s.pos)&&s.pos!==nextCrystal(l,s))s.event='order';
        else{s.taken.push(s.pos);s.event='loot'}
      }
      if(l.tiles[s.pos]==='R'&&!s.rune){s.rune=true;s.event='rune'}
      if(s.pos===l.plate)s.event='plate';
      if(s.pos===l.exit){
        if(s.taken.length===l.loot.length){s.won=true;s.event='win'}else s.event='locked';
      }
    }
    s.beam=null;
    const interval=l.breath||3;
    if(l.boss&&s.taken.length<l.loot.length&&s.turn%interval===interval-1){
      const row=s.turn%(2*interval)===interval-1;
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
  const nextCrystal=(l,s)=>l.order.find(p=>!s.taken.includes(p));
  return {worlds,levels,challenge,challengeStart,nextCrystal,begin,tick,replay,stars,shade,lit,open,shut,asleep,hitByFire,barrier,manhattan};
})();

"use strict";
// ============================================================
// LOGIQUE DE JEU (fonctions pures, independantes de l'UI)
// ============================================================
const GAME_VERSION = "0.12";
const DIRS = {
  N: { arrow: "▲", label: "Haut", name: "nord" },
  S: { arrow: "▼", label: "Bas", name: "sud" },
  E: { arrow: "▶", label: "Droite", name: "est" },
  W: { arrow: "◀", label: "Gauche", name: "ouest" },
};

const edgeKey = (x, y, o) => x + "," + y + "," + o;
const otherPlayer = (p) => (p === 0 ? 1 : 0);
const cellKey = (c) => c.x + "," + c.y;

function edgeForMove(w, h, x, y, dir) {
  switch (dir) {
    case "N": return { nx: x, ny: y - 1, edge: y > 0 ? edgeKey(x, y - 1, "H") : null };
    case "S": return { nx: x, ny: y + 1, edge: y < h - 1 ? edgeKey(x, y, "H") : null };
    case "E": return { nx: x + 1, ny: y, edge: x < w - 1 ? edgeKey(x, y, "V") : null };
    case "W": return { nx: x - 1, ny: y, edge: x > 0 ? edgeKey(x - 1, y, "V") : null };
  }
}

// Solvabilite : BFS depart -> arrivee en evitant murs ET monstres.
// Les trappes sont des teleporteurs : entrer sur une trappe place le
// joueur sur l'autre trappe de la paire. Un chemin gagnant peut donc
// passer par une (ou les deux) trappes.
function mazeSolvable(width, height, maze) {
  if (!maze.start || !maze.goal) return false;
  const goalKey = cellKey(maze.goal);
  const monsterKeys = new Set((maze.monsters || []).map(cellKey));
  const traps = maze.traps || [];
  const trapDest = new Map();
  if (traps.length === 2) {
    trapDest.set(cellKey(traps[0]), traps[1]);
    trapDest.set(cellKey(traps[1]), traps[0]);
  }
  const seen = new Set([cellKey(maze.start)]);
  const queue = [maze.start];
  const dirs = ["N", "S", "E", "W"];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cellKey(cur) === goalKey) return true;
    for (const d of dirs) {
      const t = edgeForMove(width, height, cur.x, cur.y, d);
      if (t.edge === null) continue;
      if (maze.walls[t.edge]) continue;
      // Teleportation immediate si la case d'arrivee est une trappe.
      const dest = trapDest.get(t.nx + "," + t.ny);
      const nk = dest ? cellKey(dest) : t.nx + "," + t.ny;
      if (monsterKeys.has(nk)) continue;
      if (!seen.has(nk)) { seen.add(nk); queue.push(dest || { x: t.nx, y: t.ny }); }
    }
  }
  return false;
}

// Une trappe doit toujours avoir au moins un bord libre : le joueur
// teleporte dessus doit pouvoir en ressortir.
function trapHasOpenEdge(width, height, maze, trap) {
  const dirs = ["N", "S", "E", "W"];
  return dirs.some((d) => {
    const t = edgeForMove(width, height, trap.x, trap.y, d);
    return t.edge !== null && !maze.walls[t.edge];
  });
}

// Un joueur teleporte sur une trappe (donc debout sur l'une des deux
// trappes) doit pouvoir regagner le depart sans etre devore. Sinon il
// serait enferme a jamais dans une poche fermee par des murs, avec
// eventuellement un monstre en guise de seule "sortie". L'autre trappe
// n'est pas un passage : marcher dessus renvoie sur la trappe courante.
function trapEscapable(width, height, maze, trap) {
  if (!maze.start) return true;
  const monsterKeys = new Set((maze.monsters || []).map(cellKey));
  const startKey = cellKey(maze.start);
  const otherTrap = (maze.traps || []).find((tc) => tc.x !== trap.x || tc.y !== trap.y) || null;
  const seen = new Set([cellKey(trap)]);
  const queue = [trap];
  const dirs = ["N", "S", "E", "W"];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cellKey(cur) === startKey) return true;
    for (const d of dirs) {
      const t = edgeForMove(width, height, cur.x, cur.y, d);
      if (t.edge === null || maze.walls[t.edge]) continue;
      const nk = t.nx + "," + t.ny;
      if (monsterKeys.has(nk)) continue;
      if (otherTrap && nk === cellKey(otherTrap)) continue;
      if (!seen.has(nk)) { seen.add(nk); queue.push({ x: t.nx, y: t.ny }); }
    }
  }
  return false;
}

// ---------- Monstres en mouvement ----------
// Appelle apres chaque deplacement EFFECTIF du joueur (avancee,
// teleportation par trappe, devoration). Chaque monstre avance d'une
// case, dans l'ordre de sa pose : direction tiree uniformement parmi
// les cases valides (pas de mur ni de bordure, jamais le depart ni
// l'arrivee, jamais la case d'un autre monstre). Pas de "rester sur
// place" volontaire ; un monstre enferme ne bouge pas, et il peut
// revenir sur la case qu'il vient de quitter. Entrer sur une trappe
// teleporte le monstre a l'autre trappe (sans re-teleportation, meme
// si l'autre trappe est occupee par un monstre). Un monstre qui
// atterrit sur la case du joueur (avant ou apres teleportation) le
// mange : le joueur repartira du depart, et le monstre continue.
function moveMonsters(width, height, maze, positions, playerPos) {
  const startKey = cellKey(maze.start);
  const goalKey = cellKey(maze.goal);
  const traps = maze.traps || [];
  const trapDest = new Map();
  if (traps.length === 2) {
    trapDest.set(cellKey(traps[0]), traps[1]);
    trapDest.set(cellKey(traps[1]), traps[0]);
  }
  const dirs = ["N", "S", "E", "W"];
  const moves = [];
  let eaten = false;
  let eatenCell = null;
  const cur = (positions || []).map((c) => ({ x: c.x, y: c.y }));
  for (let i = 0; i < cur.length; i++) {
    const from = cur[i];
    const others = cur.filter((_, j) => j !== i).map(cellKey);
    const candidates = [];
    for (const d of dirs) {
      const t = edgeForMove(width, height, from.x, from.y, d);
      if (t.edge === null || maze.walls[t.edge]) continue;
      const key = t.nx + "," + t.ny;
      if (key === startKey || key === goalKey) continue;
      if (others.indexOf(key) >= 0) continue;
      candidates.push({ x: t.nx, y: t.ny });
    }
    if (candidates.length === 0) continue;
    let to = candidates[Math.floor(Math.random() * candidates.length)];
    if (playerPos && to.x === playerPos.x && to.y === playerPos.y) {
      eaten = true;
      eatenCell = to;
    }
    const dest = trapDest.get(cellKey(to));
    if (dest) to = { x: dest.x, y: dest.y };
    if (!eaten && playerPos && to.x === playerPos.x && to.y === playerPos.y) {
      eaten = true;
      eatenCell = to;
    }
    cur[i] = to;
    moves.push({ from: from, to: to, teleported: !!dest });
  }
  return { positions: cur, moves: moves, eaten: eaten, eatenCell: eatenCell };
}

const emptyMaze = () => ({ start: null, goal: null, walls: {}, monsters: [], traps: [] });
const emptyPlayer = () => ({ pos: { x: 0, y: 0 }, revealed: {}, revealedMonsters: [], revealedTraps: [], collisions: 0, eaten: 0, path: [] });

function newGameState() {
  return {
    phase: "home",
    width: 8, height: 8, wallTarget: 16, monsterTarget: 1, trapTarget: 0,
    names: ["Joueur 1", "Joueur 2"],
    mazes: [emptyMaze(), emptyMaze()],
    buildPlayer: 0, buildStep: "start", buildSel: null,
    movingMonsters: false, monstersLive: [[], []],
    active: 0,
    playerStates: [emptyPlayer(), emptyPlayer()],
    turns: 0, winner: null, log: [], lastMove: null,
  };
}

function startGame(c) {
  return Object.assign(newGameState(), {
    phase: "handoffBuild",
    width: c.width, height: c.height,
    wallTarget: c.wallTarget, monsterTarget: c.monsterTarget, trapTarget: c.trapTarget,
    names: c.names,
    movingMonsters: !!c.movingMonsters,
  });
}

const setMaze = (s, maze) => (s.buildPlayer === 0 ? [maze, s.mazes[1]] : [s.mazes[0], maze]);

function tapBuildCell(s, c) {
  if (s.phase !== "build") return s;
  if (s.buildStep === "start") {
    return Object.assign({}, s, { mazes: setMaze(s, Object.assign({}, s.mazes[s.buildPlayer], { start: c })), buildStep: "goal" });
  }
  if (s.buildStep === "goal") {
    const m = s.mazes[s.buildPlayer];
    if (m.start && m.start.x === c.x && m.start.y === c.y) return s;
    return Object.assign({}, s, { mazes: setMaze(s, Object.assign({}, m, { goal: c })), buildStep: "walls", buildSel: c });
  }
  if (s.buildStep === "moveStart") {
    const m = s.mazes[s.buildPlayer];
    if (m.goal && m.goal.x === c.x && m.goal.y === c.y) return s;
    return Object.assign({}, s, {
      mazes: setMaze(s, Object.assign({}, m,
        { start: c, monsters: (m.monsters || []).filter((mc) => mc.x !== c.x || mc.y !== c.y), traps: (m.traps || []).filter((tc) => tc.x !== c.x || tc.y !== c.y) })),
      buildStep: "walls",
    });
  }
  if (s.buildStep === "moveGoal") {
    const m = s.mazes[s.buildPlayer];
    if (m.start && m.start.x === c.x && m.start.y === c.y) return s;
    return Object.assign({}, s, {
      mazes: setMaze(s, Object.assign({}, m,
        { goal: c, monsters: (m.monsters || []).filter((mc) => mc.x !== c.x || mc.y !== c.y), traps: (m.traps || []).filter((tc) => tc.x !== c.x || tc.y !== c.y) })),
      buildStep: "walls",
    });
  }
  if (s.buildStep === "monsters") {
    const m = s.mazes[s.buildPlayer];
    const onStart = m.start && m.start.x === c.x && m.start.y === c.y;
    const onGoal = m.goal && m.goal.x === c.x && m.goal.y === c.y;
    const onTrap = (m.traps || []).some((tc) => tc.x === c.x && tc.y === c.y);
    if (onStart || onGoal || onTrap) return s;
    const existing = m.monsters || [];
    const exists = existing.some((mc) => mc.x === c.x && mc.y === c.y);
    const monsters = exists ? existing.filter((mc) => mc.x !== c.x || mc.y !== c.y) : existing.concat([c]);
    return Object.assign({}, s, { mazes: setMaze(s, Object.assign({}, m, { monsters })) });
  }
  // Pose/retrait de la paire de trappes (toggle). Interdit sur depart,
  // arrivee et monstre. Retirer une trappe retire toute la paire.
  if (s.buildStep === "traps") {
    const m = s.mazes[s.buildPlayer];
    const onStart = m.start && m.start.x === c.x && m.start.y === c.y;
    const onGoal = m.goal && m.goal.x === c.x && m.goal.y === c.y;
    const onMonster = (m.monsters || []).some((mc) => mc.x === c.x && mc.y === c.y);
    if (onStart || onGoal || onMonster) return s;
    const existing = m.traps || [];
    const exists = existing.some((tc) => tc.x === c.x && tc.y === c.y);
    if (exists) return Object.assign({}, s, { mazes: setMaze(s, Object.assign({}, m, { traps: [] })) });
    if (existing.length >= 2) return s;
    return Object.assign({}, s, { mazes: setMaze(s, Object.assign({}, m, { traps: existing.concat([c]) })) });
  }
  return Object.assign({}, s, { buildSel: c });
}

function setBuildStep(s, step) {
  if (s.phase !== "build") return s;
  return Object.assign({}, s, { buildStep: s.buildStep === step ? "walls" : step, buildSel: null });
}

function toggleEdge(s, key) {
  if (s.phase !== "build" || s.buildStep !== "walls") return s;
  const parts = key.split(",");
  const x = Number(parts[0]), y = Number(parts[1]), o = parts[2];
  // Seules les aretes interieures sont posables : le contour de la
  // grille reste toujours franchissable.
  const valid = o === "H"
    ? x >= 0 && x < s.width && y >= 0 && y < s.height - 1
    : o === "V" && x >= 0 && x < s.width - 1 && y >= 0 && y < s.height;
  if (!valid) return s;
  const m = s.mazes[s.buildPlayer];
  const walls = Object.assign({}, m.walls);
  if (walls[key]) delete walls[key];
  else walls[key] = true;
  return Object.assign({}, s, { mazes: setMaze(s, Object.assign({}, m, { walls })) });
}

function validateBuild(s) {
  if (s.phase !== "build") return s;
  const maze = s.mazes[s.buildPlayer];
  const count = Object.keys(maze.walls).length;
  const trapsOk = (maze.traps || []).every((tc) => trapHasOpenEdge(s.width, s.height, maze, tc));
  const trapsEscapeOk = (maze.traps || []).every((tc) => trapEscapable(s.width, s.height, maze, tc));
  if (
    count !== s.wallTarget ||
    (maze.monsters || []).length !== s.monsterTarget ||
    (maze.traps || []).length !== s.trapTarget ||
    !trapsOk || !trapsEscapeOk ||
    !mazeSolvable(s.width, s.height, maze)
  ) return s;
  if (s.buildPlayer === 0) {
    return Object.assign({}, s, { phase: "handoffBuild", buildPlayer: 1, buildStep: "start", buildSel: null });
  }
  const ps0 = { pos: s.mazes[1].start, revealed: {}, revealedMonsters: [], revealedTraps: [], collisions: 0, eaten: 0, path: [s.mazes[1].start] };
  const ps1 = { pos: s.mazes[0].start, revealed: {}, revealedMonsters: [], revealedTraps: [], collisions: 0, eaten: 0, path: [s.mazes[0].start] };
  const initLive = (m) => ((s.mazes[m].monsters || []).map((c) => ({ x: c.x, y: c.y })));
  return Object.assign({}, s, {
    phase: "handoffPlay",
    monstersLive: [initLive(0), initLive(1)],
    playerStates: [ps0, ps1],
    active: 0, turns: 0,
    log: ["La partie commence : " + s.names[0] + " explore le labyrinthe de " + s.names[1] + "."],
  });
}

function applyMove(s, dir) {
  if (s.phase !== "play") return s;
  const p = s.active;
  const other = otherPlayer(p);
  const maze = s.mazes[other];
  const ps = s.playerStates[p];
  const t = edgeForMove(s.width, s.height, ps.pos.x, ps.pos.y, dir);
  const info = DIRS[dir];
  let live = s.monstersLive || [[], []];
  const activeMonsters = s.movingMonsters ? (live[other] || maze.monsters || []) : (maze.monsters || []);
  const occupiedByMonster = (pos) => activeMonsters.some((m) => m.x === pos.x && m.y === pos.y);
  let np, kind, entry, edge = null, monsterCell = null, trapCell = null, trapDest = null;
  if (t.edge === null) {
    np = Object.assign({}, ps); kind = "border";
    entry = s.names[p] + " bute contre la bordure (" + info.name + ")";
  } else if (maze.walls[t.edge]) {
    np = {
      pos: ps.pos,
      revealed: Object.assign({}, ps.revealed || {}, (function(){ const o = {}; o[t.edge] = true; return o; })()),
      revealedMonsters: ps.revealedMonsters || [],
      revealedTraps: ps.revealedTraps || [],
      collisions: ps.collisions + 1,
      eaten: ps.eaten || 0,
      path: ps.path,
    };
    kind = "wall"; edge = t.edge;
    entry = s.names[p] + " se cogne à un mur au " + info.name;
  } else {
    const nextPos = { x: t.nx, y: t.ny };
    if (occupiedByMonster(nextPos)) {
      const knownMonsters = ps.revealedMonsters || [];
      const alreadyKnown = knownMonsters.some((mc) => mc.x === nextPos.x && mc.y === nextPos.y);
      np = {
        pos: maze.start,
        revealed: ps.revealed || {},
        revealedMonsters: alreadyKnown ? knownMonsters : knownMonsters.concat([nextPos]),
        revealedTraps: ps.revealedTraps || [],
        collisions: ps.collisions,
        eaten: (ps.eaten || 0) + 1,
        path: [maze.start],
      };
      kind = "monster"; monsterCell = nextPos;
      entry = s.names[p] + " marche sur un monstre : retour au départ !";
    } else {
      // Trappe : teleportation sur l'autre trappe de la paire. Les deux
      // trappes deviennent connues. Pour revenir en arriere, il suffit
      // de se decaler d'une case puis de remonter dessus.
      const trapIdx = (maze.traps || []).findIndex((tc) => tc.x === nextPos.x && tc.y === nextPos.y);
      if (trapIdx >= 0) {
        const dest = (maze.traps || [])[trapIdx === 0 ? 1 : 0];
        const knownTraps = ps.revealedTraps || [];
        const knownKeys = new Set(knownTraps.map(cellKey));
        const fresh = [nextPos, dest].filter((tc) => !knownKeys.has(cellKey(tc)));
        np = {
          pos: dest,
          revealed: ps.revealed || {},
          revealedMonsters: ps.revealedMonsters || [],
          revealedTraps: fresh.length > 0 ? knownTraps.concat(fresh) : knownTraps,
          collisions: ps.collisions,
          eaten: ps.eaten || 0,
          path: ps.path.concat([nextPos, dest]),
        };
        kind = "trap"; trapCell = nextPos; trapDest = dest;
        entry = s.names[p] + " emprunte une trappe : téléportation à l'autre bout du labyrinthe !";
      } else {
        np = Object.assign({}, ps, { pos: nextPos, path: ps.path.concat([nextPos]) });
        kind = "ok";
        entry = s.names[p] + " avance au " + info.name;
      }
    }
  }
  // Monstres en mouvement : uniquement sur un deplacement effectif du
  // joueur (pas si mur ou bordure), et jamais si le joueur atteint
  // l'arrivee (la partie s'arrete aussitot). Le joueur se deplace
  // d'abord ; ensuite chaque monstre bouge et peut le manger sur sa
  // nouvelle case : il repart alors du depart, tour termine.
  let monsterMoves = null;
  let chase = false;
  const via = kind;
  const landedOnMonster = kind === "trap" && occupiedByMonster(np.pos) ? np.pos : null;
  if (
    s.movingMonsters && kind !== "border" && kind !== "wall" &&
    !(np.pos.x === maze.goal.x && np.pos.y === maze.goal.y)
  ) {
    const res = moveMonsters(s.width, s.height, maze, activeMonsters, landedOnMonster ? maze.start : np.pos);
    live = live.slice();
    live[other] = res.positions;
    monsterMoves = res.moves;
    if (landedOnMonster || res.eaten) {
      chase = true;
      np = {
        pos: maze.start,
        revealed: np.revealed || {},
        revealedMonsters: np.revealedMonsters || [],
        revealedTraps: np.revealedTraps || [],
        collisions: np.collisions,
        eaten: (np.eaten || 0) + 1,
        path: [maze.start],
      };
      kind = "monster";
      monsterCell = landedOnMonster || res.eatenCell;
      entry = s.names[p] + (landedOnMonster
        ? " arrive sur un monstre en sortant d'une trappe : retour au départ !"
        : " est attrapé par un monstre en mouvement : retour au départ !");
    }
  }
  const playerStates = p === 0 ? [np, s.playerStates[1]] : [s.playerStates[0], np];
  const log = [entry].concat(s.log).slice(0, 30);
  const won = np.pos.x === maze.goal.x && np.pos.y === maze.goal.y;
  return Object.assign({}, s, {
    playerStates, log,
    turns: s.turns + 1,
    winner: won ? p : s.winner,
    monstersLive: live,
    lastMove: {
      player: p, dir, kind, won, edge, chase, via,
      cell: kind === "trap" ? trapCell : monsterCell,
      toCell: trapDest,
      trapCell: via === "trap" ? trapCell : null,
      trapDest: via === "trap" ? trapDest : null,
      monsterMoves: monsterMoves,
    },
    phase: "moveResult",
  });
}

function ackMove(s) {
  if (s.phase !== "moveResult" || !s.lastMove) return s;
  if (s.lastMove.won) return Object.assign({}, s, { phase: "end", lastMove: null });
  const other = otherPlayer(s.lastMove.player);
  return Object.assign({}, s, { phase: "handoffPlay", active: other, lastMove: null });
}

function replay(s) {
  return Object.assign({}, s, {
    playerStates: [
      { pos: s.mazes[1].start, revealed: {}, revealedMonsters: [], revealedTraps: [], collisions: 0, eaten: 0, path: [s.mazes[1].start] },
      { pos: s.mazes[0].start, revealed: {}, revealedMonsters: [], revealedTraps: [], collisions: 0, eaten: 0, path: [s.mazes[0].start] },
    ],
    active: 0, turns: 0, winner: null, lastMove: null,
    monstersLive: [(s.mazes[0].monsters || []).map((c) => ({ x: c.x, y: c.y })), (s.mazes[1].monsters || []).map((c) => ({ x: c.x, y: c.y }))],
    phase: "handoffPlay",
    log: ["Revanche : " + s.names[0] + " explore le labyrinthe de " + s.names[1] + "."],
  });
}

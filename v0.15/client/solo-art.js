"use strict";
// Original 16-pixel inventory sprites and eight miniature landscapes.
const SoloArt=(()=>{
  const swatches=[
    ['#180f35','#862939','#fe8135','#893345','#411934','#210f2a','#ffdf77'],
    ['#101234','#273b82','#6bedf7','#385797','#1a305b','#101632','#baffff'],
    ['#082138','#10716b','#80fba6','#14777b','#0a404a','#061e37','#c9ffe3'],
    ['#1b0e30','#702969','#f2919d','#743668','#442345','#210e2b','#ffa5bf'],
    ['#14225c','#268bd4','#cffdff','#6299cf','#3764a4','#16264d','#f1ffff'],
    ['#29163a','#92412d','#ffcd70','#ae533d','#592841','#2d1531','#ffdf75'],
    ['#09081f','#321977','#8e5fff','#593198','#2e1a61','#0e092d','#de95ff'],
    ['#260f37','#bf505a','#ffef91','#bc5b55','#632954','#311734','#fff49a']
  ];
  const paths={
    star:`<path fill="#8f441c" d="M7 1h2v3h2v2h5v2h-2v2h-2v2h1v4h-2v-1H9v-1H7v1H5v1H3v-4h1v-2H2V8H0V6h5V4h2z"/><path fill="#ffb629" d="M7 0h2v3h1v2h6v2h-2v2h-2v3h1v2h-2v-1H9v-1H7v1H5v1H3v-2h1V9H2V7H0V5h6V3h1z"/><path fill="#ffed7d" d="M7 1h2v4h1v1h4v1h-4v1H7v2H5V8H3V6h4z"/><path fill="#fffcca" d="M7 4h1v3H4V6h3z"/>`,
    gem:`<path fill="#052659" d="M6 0h4v2h2v2h2v7h-2v2h-2v2H6v-2H4v-2H2V4h2V2h2z"/><path fill="#15d4bc" d="M6 1h4v2h2v2h1v5h-2v2H9v2H7v-2H5v-2H3V5h1V3h2z"/><path fill="#0583a7" d="M10 3v2h2v5h-2v2H8v2H7v-4h2V5z"/><path fill="#aefff9" d="M6 2h3v2H7v5H5V4h1z"/><path fill="#fff" d="M3 3h4v2H3z"/>`,
    key:`<path fill="#5a2717" d="M8 1h6v2h2v6h-3v2H9v2H7v3H1v-5h2V9h2V7h1V3h2z"/><path fill="#ffb52e" fill-rule="evenodd" d="M8 1h6v2h1v5h-2v1H9v2H7v2H5v2H1v-4h2V9h2V7h2V3h1zm2 3v3h3V4z"/><path fill="#fff5a8" d="M8 1h6v2H8zM1 11h2V9h2V7h2v2H5v2H3v2H1z"/>`,
    rune:`<path fill="#7337cd" stroke="#351255" d="M8 1l6 7-6 7-6-7z"/><path fill="#ffb1ff" fill-rule="evenodd" d="M8 1l6 7-6 7-6-7zm0 3L5 8l3 4 3-4z"/><path fill="white" d="M7 6h2v4H7z"/>`,
    lock:`<path fill="#b9a2c6" d="M5 1h6v2h2v5h-2V4H9V3H7v1H5v4H3V3h2z"/><path fill="#856889" d="M2 7h12v8H2z"/><path fill="#c6aec6" d="M2 7h12v2H2z"/><path fill="#251538" d="M7 10h2v3H7z"/>`,
    echo:`<path fill="#188cce" d="M5 1h6v2h2v2h1v10h-2v-2h-2v2H7v-2H5v2H2V5h1V3h2z"/><path fill="#95ffff" d="M5 1h6v2h2v2h1v7h-2V6h-1V5H9v1H7v1H6v4H4v2H2V5h1V3h2z"/><path fill="#eaffff" d="M7 7h2v3H7zm4 0h2v3h-2z"/>`,
    plate:`<path fill="#044969" d="M2 5h12v2h2v6H0V7h2z"/><path fill="#54e9fa" d="M2 5h12v2h2v4H0V7h2z"/><path fill="#14538c" d="M4 6h8v2h2v2H2V8h2z"/><path fill="white" d="M6 7h4v2H6z"/>`,
    gate:`<path fill="#211736" d="M0 16V4h2V2h2V0h8v2h2v2h2v12z"/><path fill="currentColor" d="M1 15V4h2V2h2V1h6v1h2v2h2v11h-2V6h-2V4H5v2H3v9zM5 6h2v7H5zm4 0h2v7H9z"/><path fill="#fffacf" d="M6 1h4v2H6z"/>`,
    wait:`<path fill="currentColor" d="M2 1h12v2h-2v3h-2v4h2v3h2v2H2v-2h2v-3h2V6H4V3H2z"/><path fill="#321937" d="M5 3h6v2H9v2H7V5H5zm2 6h2v2h2v1H5v-1h2z"/>`,
    dragon:`<path fill="#481529" d="M0 1h2v2h2v2h2V3h4v2h2V3h2V1h2v9h-2v2h-2v2h-2v2H6v-2H4v-2H2v-2H0z"/><path fill="#ff5840" d="M0 1h1v2h2v2h2v2h1V4h1V2h2v2h1v3h1V5h2V3h2V1h1v7h-2V6h-1v2h-2v4h-1v2H6v-2H5V8H3V6H2v2H0z"/><path fill="#ffd663" d="M3 0h1v2h2v3H4V3H3zm9 0h1v3h-1v2h-2V2h2zM6 12h4v2H6z"/><path fill="#ffc556" d="M7 5h2v3H7z"/><path fill="#350f2d" d="M4 8h3v3H4zm5 0h3v3H9zm-2 4h2v1H7z"/><path fill="#fff" d="M5 8h2v2H5zm4 0h2v2H9z"/>`
  };
  function sprite(kind){
    return `<svg class="sigil sigil-${kind}" aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges">${paths[kind]}</svg>`;
  }
  const scenes=[];
  function vista(w){
    if(scenes[w])return scenes[w];
    const [sky,dusk,sun,far,mid,ink,glint]=swatches[w];
    let seed=341+491*w;
    const random=n=>{seed=seed*16807%2147483647;return seed%n};
    let svg=`<svg class="vista" viewBox="0 0 280 140" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true"><defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".33" stop-color="${dusk}"/><stop offset=".58" stop-color="${sun}"/><stop offset="1" stop-color="${ink}"/></linearGradient>
      <radialGradient id="halo"><stop stop-color="${glint}" stop-opacity=".85"/><stop offset="1" stop-color="${sun}" stop-opacity="0"/></radialGradient></defs>
      <rect width="280" height="140" fill="url(#sky)"/>`;
    const box=(x,y,a,b,c,o=1)=>svg+=`<rect x="${x|0}" y="${y|0}" width="${a|0}" height="${b|0}" fill="${c}" opacity="${o}"/>`;
    const disk=(x,y,r,c)=>{for(let k=-r;k<=r;k++){const a=Math.round(Math.sqrt(r*r-k*k));box(x-a,y+k,a*2,1,c)}};
    const glow=(x,y,r)=>svg+=`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#halo)"/>`;
    for(let i=0;i<80;i++)box(random(280),random(51),1,1,glint,.3+random(7)/10);
    const moon=[84,180,132,88,162,210,140,126][w];
    glow(moon,39,48);disk(moon,39,w===6?26:21,glint);
    if(w===6||w===1)disk(moon+(w===6?0:6),36,w===6?24:19,sky);
    for(let i=0;i<50;i++)box(random(265),23+random(38),5+random(32),1+random(3),sun,.23);
    for(let k=0;k<2;k++){
      for(let x=0;x<280;x+=2){
        const y=54+k*11+Math.sin((x+w*13)/(14+k*7))*11+8*Math.sin(x/6)+random(6);
        box(x,y,2,100,k?mid:far);if(w===4)box(x,y,2,2+random(4),glint);
      }
    }
    const tower=(x,y,b,spire=false)=>{
      box(x,y,b,95-y,ink);box(x+1,y+1,b*.36,95-y,mid);box(x-2,y,b+4,3,ink);
      for(let a=0;a<b;a+=4)box(x+a,y-3,2,3,ink);
      if(spire)for(let a=0;a<b;a++)box(x+(b-a)/2-2,y-b+a,a+4,1,ink);
      for(let a=y+6;a<80;a+=9)for(let z=x+2;z<x+b-2;z+=5)box(z,a,2,4,random(3)?glint:far);
    };
    const arch=(x,y,b)=>{
      box(x-b-4,y,5,85-y,ink);box(x+b,y,5,85-y,ink);
      for(let i=-b;i<=b;i++)box(x+i,y-Math.sqrt(b*b-i*i)-3,1,5,ink);
      for(const q of [-1,1]){
        box(x+q*(b+2)-4,y,9,3,mid);box(x+q*(b+2),y+5,1,24,glint);
      }
    };
    if(w===0||w===4){
      for(const [x,y,b] of [[102,56,14],[119,34,14],[138,22,17],[160,41,12],[177,57,14]])tower(x,y+(w===4?-4:0),b,true);
      box(105,62,81,18,ink);arch(147,65,8);box(142,65,10,14,glint);glow(147,72,17);
      box(146,1,1,9,ink);box(147,2,10,4,w===0?'#ff602e':glint);
    }else if(w===1||w===7){
      for(let x=14;x<272;x+=36)arch(x,49+random(14),15);
      arch(140,46,22);glow(140,58,27);
      if(w===7)svg+=`<g transform="translate(116 25) scale(3)">${paths.dragon}</g>`;
      else svg+=`<g transform="translate(125 33) scale(2)">${paths.echo}</g>`;
    }else if(w===2){
      for(let i=0;i<9;i++){
        box(86+5*i,77-5*i,108-10*i,6,mid);
        box(84+5*i,76-5*i,112-10*i,2,ink);
      }
      tower(130,24,18);box(132,31,14,45,ink);box(136,33,6,44,sun);
      for(let i=0;i<40;i++)box(136+random(6),34+random(50),1,3,glint,.65);
    }else if(w===3){
      tower(123,44,37,true);arch(141,57,10);box(136,57,10,30,sun);
      for(let i=0;i<24;i++){let x=random(280),y=51+random(30);box(x,y,3,88-y,ink);box(x-3,y+4,10,3,ink)}
    }else if(w===5){
      for(let x=3;x<280;x+=22)tower(x,35+random(32),10+random(9));
      for(const [x,y,r] of [[140,43,23],[188,50,16],[101,58,11]]){
        for(let i=0;i<12;i++)svg+=`<path fill="${ink}" transform="rotate(${i*30} ${x} ${y})" d="M${x-3} ${y-r-4}h6v${r}h-6z"/>`;
        disk(x,y,r,ink);disk(x,y,r-3,glint);disk(x,y,r-5,mid);box(x-1,y-r+6,3,r-4,ink);box(x,y,Math.round(r*.6),2,ink);
      }
    }else{
      for(let i=0;i<17;i++){let x=random(260),y=16+random(56);for(let z=0;z<8;z++)box(x+z,y+z,17-z*2,1,ink);box(x,y,16,1,glint)}
      for(let x=28;x<263;x+=44){box(x,58+random(10),5,32,ink);box(x+2,48,1,15,sun)}
    }
    box(0,81,280,59,mid);
    for(let i=0;i<140;i++)box(random(280),81+random(46),2+random(15),1,random(3)?far:sun,.4);
    for(let x=0;x<280;x+=3){
      const y=94+Math.sin(x/29)*7+random(4);
      box(x,y,3,64,ink);box(x,y,3,1,far);
    }
    for(const dir of [1,-1]){
      svg+=`<g transform="translate(${dir===1?0:280} 0) scale(${dir} 1)">`;
      for(let a=0;a<8;a++){
        let x=random(47),y=30+random(46);box(x,y,3,118-y,ink);
        for(let k=0;k<8;k++)box(x-k,y+2*k,k*2+2,3,ink);
      }
      for(let k=0;k<10;k++){const x=k*4,y=random(8)+k*5;box(x,0,4,48-y/2,ink);box(x,48-y/2,1,random(18),ink)}
      for(let a=0;a<3;a++){let x=10+a*9,y=79+a*8;box(x,y,4,36,ink);box(x-2,y,8,2,far);glow(x+2,y,11);box(x,y-5,4,5,sun);box(x+1,y-7,2,6,glint)}
      svg+='</g>';
    }
    for(let i=0;i<88;i++)box(random(280),55+random(85),1,1,glint,.65);
    return scenes[w]=svg+'</svg>';
  }
  return {sprite,vista};
})();

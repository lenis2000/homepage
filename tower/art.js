'use strict';
// Each row of five letters runs west to east, from abcde to pqrst.
// On branching maps, the common stretch sits between the entrances and exits.
const routes=[
  'abghmlqrsnijo','klgfabcdinst','pqlmhcdejo','fgbcdihmrsto',
  'ab pql|ghmn|ide st',
  'fg pq|lmhcdi|j no',
  'abc pqlg|hmrsn|ide o',
  'ab f|glmn|ihcde st',
  'fgbch klqr|mn|ide st',
  'afk pq|lghmn|ije ot',
  'abg k pq|lmhi|de nst',
  'f kl|gbc|dij hmnst',
  'ab pql|ghmn|ide o st',
  'abg fk|lqrm|hcdej not',
  'ab f kl|ghmrsn|ij o',
  'k pq|lghcd|e inst',
  'fg k|lqrmhi|de j nst',
  'abg k pq|lm|hcdij rsno',
  'ab pqrml|ghcdin|o st',
  'f kl|gbchmn|ide o st',
  'ab f kl|ghcdin|o mrst',
  'ab f pql|ghmn|ide oj st',
  'abc pqrmlg|hi|de no',
  'abg k pq|lmrsn|ide o',
  'ab f|glqrmhi|de j no',
  'abg fk pq|lmhi|de j nst',
  'afg k pq|lmhi|de jo nst',
  'abg k pq|lmhcd|e inst',
  'a pklg|bchmn|ij o st',
  'ab kf pql|ghmn|ide o st'
];
const biomes = [
  // ground, grass, highlight, water, tree shadow, leaves, crown
  ['86bf50','73ac48','acd964','369aca','26634a','409343','89cf49'],
  ['d6a34e','c38b42','f4c471','249ea7','794439','b75d28','ffac30'],
  ['a9dce5','8dc5dc','d9f7fb','447bb3','31577d','5087a6','efffff'],
  ['a194d3','8d80be','c5ace7','5952a3','573b79','985db9','ff9cde'],
  ['dfb06b','cb965c','f5cd83','369fac','386650','55a453','a3cd53'],
  ['68ab88','599879','98c974','22667d','205352','328173','79c684'],
  ['b96552','a95347','de845a','ef732b','592e46','87384a','e04d38'],
  ['7186b2','60769e','9bacd4','414583','383773','5352ae','76dded'],
  ['cf8b9c','b67691','f6acaa','687dc0','783e68','c55486','ffb1c9'],
  ['74657c','65586d','998092','ed5430','352744','573452','fb8843']
];
const names = ['Clover','Amber','Glacier','Orchid','Dune','Willow','Ember','Moon','Cherry','Obsidian'];
const levelName = i => names[i%10] + ' ' + ['Bay','Pass','Keep'][Math.floor(i/10)];
const field = document.querySelector('#field'), ctx = field.getContext('2d');
const terrain = document.createElement('canvas');
const scale=Math.min(5,Math.max(2,Math.ceil(field.clientWidth*devicePixelRatio/320)));
field.width=terrain.width=320*scale;
field.height=terrain.height=224*scale;
const bg=terrain.getContext('2d');
for(const c of [ctx,bg]){
  c.scale(scale,scale);
  c.lineJoin=c.lineCap='round';
}
const ink='#26243e';
function box(c,x,y,w,h,color) {
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),w,h);
}
function label(c,x,y,text,size,color='#fff',stroke=0) {
  c.font='900 '+size+'px Arial';
  c.textAlign='center';
  c.textBaseline='middle';
  if(stroke) {
    c.lineJoin='round';
    c.strokeStyle=ink;
    c.lineWidth=stroke;
    c.strokeText(text,x,y);
  }
  c.fillStyle=color;
  c.fillText(text,x,y);
}
function sprite(c,x,y,rows,palette,scale=1) {
  rows.forEach((row,j)=>[...row].forEach((k,i)=>{
    if(k!=='.') box(c,x+i*scale,y+j*scale,scale,scale,palette[k]);
  }));
}
function oval(c,x,y,rx,ry,color,edge,width=1) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  fillShape(c,color,edge,width);
}
function fillShape(c,color,edge,width=1) {
  if(color){c.fillStyle=color;c.fill()}
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
function poly(c,x,y,pts,color,edge,width) {
  c.beginPath();
  for(const [a,b] of pts)c.lineTo(x+a,y+b);
  c.closePath();
  fillShape(c,color,edge,width);
}
function tower(c,x,y,type,rank=0) {
  const {color,symbol,mark}=towers[type];
  oval(c,x,y+7,12,4,ink);
  poly(c,x,y,[[-8,-6],[8,-6],[10,7],[0,9],[-10,7]],'#aaa1b0',ink,1.5);
  poly(c,x,y,[[-7,-4],[4,-4],[4,7],[-8,6]],'#ffefd4');
  oval(c,x,y-6,12,10,color,ink,1.5);
  oval(c,x,y-6,11.3,9.3,'#23143966');
  oval(c,x,y-8,11,8,color);
  oval(c,x-6,y-13,2,1,'#ffffffaa');
  label(c,x,y-7,mark,mark.length>2 ? 7 : 13,ink,mark.length===1 ? .6 : 0);
  if(!rank){
    c.save();
    c.translate(x,y+5.5);
    c.scale(.49,.49);
    c.fillStyle=ink;
    c.fill(symbol,'evenodd');
    c.restore();
  }
  for(let i=0;i<rank;i++)label(c,x+(i-(rank-1)/2)*8,y+6,'★',9,'#ffd649',2);
}
function drawShot({x,y,target,age,flight,spec},reduced) {
  const {color,ray}=spec;
  const dx=target.x-x,dy=target.y-y;
  const u=reduced?1:age/flight;
  const d=Math.hypot(dx,dy)*u;
  const angle=Math.atan2(dy,dx);
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  // Draw in local coordinates along the shot, with the tower at the origin.
  function beam(width) {
    fillShape(ctx,null,ink,width+1.5);
    fillShape(ctx,null,color,width);
    fillShape(ctx,null,'#fff',width*.34);
  }
  ctx.beginPath();
  ctx.moveTo(0,0);
  switch(ray) {
    case 'dart':
      poly(ctx,0,0,[[0,0],[d-5,-2],[d-5,2]],'#fff',color,1.3);
      poly(ctx,d,0,[[-9,-5],[5,0],[-9,5],[-6,0]],color,ink,1.3);
      break;
    case 'ice':
      for(let i=0;i<3;i++) {
        poly(ctx,d-i*13,0,[[-10,0],[0,-4],[6,0],[0,4]],color,ink,1);
        poly(ctx,d-i*13,0,[[-8,0],[0,-3],[4,0]],'#fff');
        if(d-i*13<14)break;
      }
      break;
    case 'orb': {
      // A violet comet follows a high arc even when the path runs backwards.
      ctx.rotate(-angle);
      for(let i=4;i>=0;i--){
        const t=Math.max(0,u-.07*i),r=6-i;
        const a=dx*t,b=dy*t-14*Math.sin(Math.PI*t);
        oval(ctx,a,b,r,r,color,ink,1);
        if(i===0)oval(ctx,a-1,b-1,3,3,'#fff');
      }
      break;
    }
    case 'laser':
      ctx.lineTo(d,0);
      beam(4);
      poly(ctx,d,0,[[0,-8],[2,-2],[7,0],[2,2],[0,8],[-2,2],[-7,0],[-2,-2]],'#fff',color,1.4);
      break;
    case 'star':
      for(let i=1;i<5;i++)oval(ctx,d*i/5,0,1.8,1.8,color,ink,.8);
      ctx.translate(d,0);
      ctx.rotate(u*4);
      poly(ctx,0,0,[[0,-8],[2,-3],[8,-2],[3,1],[5,7],[0,4],[-5,7],[-3,1],[-8,-2],[-2,-3]],color,ink,1.3);
      break;
    case 'vine':
      for(let i=0;i<4;i++){
        ctx.quadraticCurveTo((i+.5)*d/4,i%2?9:-9,(i+1)*d/4,0);
      }
      beam(3);
      for(const side of [-1,1]){
        poly(ctx,d,0,[[-6,0],[1,side*6],[6,side*6],[3,side*2]],color,ink,1);
      }
      break;
    case 'twin':
      for(const side of [-1,1]){
        ctx.beginPath();
        ctx.moveTo(0,0);
        ctx.bezierCurveTo(d*.3,side*18,d*.7,-side*18,d,0);
        beam(3);
      }
      oval(ctx,d,0,4,4,'white',color,2);
      break;
    case 'rings':
      for(let i=1;i<=4;i++){
        oval(ctx,d*i/4,0,2+i,i*2+1,null,ink,4);
        oval(ctx,d*i/4,0,2+i,i*2+1,null,color,2.5);
      }
      break;
    case 'lightning':
      for(let i=1;i<7;i++)ctx.lineTo(d*i/7,(i%2?1:-1)*(3+i%3));
      ctx.lineTo(d,0);
      beam(4);
      break;
    case 'blades':
      ctx.lineTo(d,0);
      beam(2.5);
      ctx.translate(d,0);
      ctx.rotate(u*6);
      for(let i=0;i<3;i++){
        ctx.rotate(Math.PI*2/3);
        poly(ctx,0,0,[[0,0],[9,-5],[5,2],[0,4]],color,ink,1);
      }
      oval(ctx,0,0,2,2,'white');
      break;
  }
  ctx.restore();
}
function drawImpact({x,y,color,age,pop,from},reduced) {
  const u=age/.52;
  ctx.save();
  ctx.globalAlpha=1-u*u;
  if(from){
    ctx.beginPath();
    ctx.moveTo(from.x,from.y);
    for(let i=1;i<6;i++){
      const offset=i%2===1?3:-3;
      ctx.lineTo(from.x+(x-from.x)*i/6+offset,from.y+(y-from.y)*i/6-offset);
    }
    ctx.lineTo(x,y);
    fillShape(ctx,null,ink,5);
    fillShape(ctx,null,color,3.5);
    fillShape(ctx,null,'white',1.5);
  }
  const r=reduced?13:9+10*(1-(1-u)**3);
  oval(ctx,x,y,r,r,color+'33',color,2*(1-u));
  if(!reduced)for(let i=0;i<8;i++){
    const a=i*Math.PI/4+.3, dx=Math.cos(a),dy=Math.sin(a);
    const radius=10+u*(pop?25:13);
    const len=(1-u)*(i%2?4:9);
    ctx.beginPath();
    ctx.moveTo(x+radius*dx,y+radius*dy);
    ctx.lineTo(x+(radius+len)*dx,y+(radius+len)*dy);
    fillShape(ctx,null,ink,3.6);
    fillShape(ctx,null,color,2.4);
  }
  if(pop){
    const top=y-(reduced?0:u*18);
    oval(ctx,x,top,5,5,'#ffae21',ink,1);
    oval(ctx,x,top,3,3,null,'#fff7a2',1.3);
  }
  ctx.restore();
}
function castle(x,y,index=0) {
  const [flag,roof,shade]=[
    ['#ff4960','#ff5462','#bb324c'],
    ['#3caaff','#55c4ff','#2469bb'],
    ['#bf75ff','#d78cff','#8242b5']
  ][index];
  oval(bg,x,y,19,5,'#65413288');
  poly(bg,x,y,[[0,-32],[12,-30],[0,-25]],flag,ink);
  box(bg,x-1,y-33,1,12,ink);
  for(const dx of [0,-11,11]) {
    const u=x+dx,v=dx?-11:-18;
    poly(bg,u,y,[[-6,v],[6,v],[6,1],[-6,1]],'#fff1cb',ink,1.4);
    box(bg,u+3,y+v+1,2,-v-1,'#bf98a0');
    poly(bg,u,y,[[-8,v],[0,v-10],[8,v]],roof,ink,1.4);
    poly(bg,u,y,[[0,v-8],[6,v-.7],[1,v-.7]],shade);
    oval(bg,u,y+v+4,1.3,2.5,ink);
  }
  oval(bg,x,y-3,4,5,'#975138',ink,1.4);
  box(bg,x-4,y,8,2,'#975138');
}
function pine(x,y,p,size) {
  bg.save();bg.translate(x,y);bg.scale(size,size);
  oval(bg,1,6,9,3,'#24233b33');
  box(bg,-2,1,4,6,'#78483a');
  for(let i=0;i<3;i++){
    const w=9-i*1.6;
    const top=-6-i*4;
    bg.beginPath();
    bg.moveTo(0,top);
    bg.quadraticCurveTo(w*.6,top+6,w,top+9);
    bg.quadraticCurveTo(0,top+13,-w,top+9);
    bg.closePath();
    fillShape(bg,p[5],p[4],1);
    poly(bg,0,top,[[0,1],[-w+1,9],[-2,7],[0,8]],p[6]);
    poly(bg,0,top,[[1,3],[w-1,9],[3,9]],p[4]);
  }
  bg.restore();
}
function landscape(i,paths,pads) {
  let seed=587+i;
  const rand=n=>Math.floor(((seed=seed*16807%2147483647)/2147483647)*n);
  const p=biomes[i%10].map(h=>'#'+h);
  const rect=(...a)=>box(bg,...a);
  rect(0,0,320,224,p[3]);
  for(let j=0;j<300;j++) rect(rand(320),rand(224),3+rand(9),1,'#ffffff55');
  for(let x=0;x<320;x+=4) {
    const coast=Math.round(5+3*Math.sin(x/16+i)+rand(3));
    const left=Math.max(0,20-Math.min(x,320-x));
    const y=coast+left, h=215-y-left+rand(4);
    rect(x,y-2,4,h+10,'#ffffff77');
    rect(x,y,4,h+6,'#754939');
    rect(x,y,4,h+3,'#ba7747');
    rect(x,y,4,h,p[0]);
  }
  for(let j=0;j<950;j++) {
    const x=8+rand(304),y=15+rand(190);
    rect(x,y,2+rand(6),2,p[1]);
    if(j%3===0) rect(x+2,y-2,2,2,p[2]);
  }
  // Stroke all paths together so joins and forks have no seams across the sand.
  const segments=new Map(),entries=new Set(),gates=new Map();
  bg.beginPath();
  for(const path of paths) {
    entries.add(path[0][1]);
    gates.set(path.at(-1)[1],path.at(-1)[0]);
    bg.moveTo(path[0][0],path[0][1]);
    for(let j=1;j<path.length;j++){
      const [x,y]=path[j-1],[u,v]=path[j];
      bg.lineTo(u,v);
      segments.set([x,y,u,v].join(','),[x,y,u-x,v-y]);
    }
  }
  const edges=[...segments.values()];
  bg.lineJoin='round';
  for(const [w,color] of [[28,p[1]],[24,'#b87846'],[21,'#ffe696'],[17,'#f4c575']]) {
    bg.strokeStyle=color;
    bg.lineWidth=w;
    bg.stroke();
  }
  for(const [x,y,dx,dy] of edges) {
    for(let k=0;k<12;k++) rect(x+dx*k/12+rand(10)-5,y+dy*k/12+rand(10)-5,3,2,k%2?'#eab365':'#ffda8b');
    if(x<0&&entries.size>1)continue;
    const a=Math.sign(dx),b=Math.sign(dy);
    for(let k=-4;k<=4;k++) rect(x+dx/2-Math.abs(k)*a+k*b,y+dy/2-Math.abs(k)*b+k*a,3,3,'#cc8949');
  }
  if(entries.size>1)for(const y of entries)for(const x of [3,11]){
    poly(bg,x,y,[[0,-6],[4,-6],[9,0],[4,6],[0,6],[5,0]],'#ffef90',ink,1.4);
  }
  // Cacti only grow in the dunes.
  const cactus=['...00....','..0220...','..0210.00','000210.20','020210010','01121110.','.002100..','..0210...','..0110...'];
  for(let y=20;y<210;y+=13) for(let x=9+rand(12);x<314;x+=12+rand(11)) {
    if(pads.some(t=>Math.hypot(t.x-x,t.y-y)<27) ||
       edges.some(([a,b,dx,dy])=>Math.abs(x-a)+Math.abs(x-a-dx)+Math.abs(y-b)+Math.abs(y-b-dy)<49+Math.abs(dx)+Math.abs(dy))) continue;
    if(rand(4)) {
      if(i%10===4)sprite(bg,x-9,y-11,cactus,[p[4],p[5],p[6],'#764438'],2);
      else pine(x,y,p,.74+rand(40)/100);
    } else {
      rect(x-2,y,6,2,'#fff3dc');
      rect(x,y-2,2,6,'#ffdd56');
    }
  }
  [...gates.keys()].sort((a,b)=>a-b).forEach((y,j)=>castle(gates.get(y),y,j));
  for(const {x,y} of pads) {
    oval(bg,x,y+2,13,12,'#724947',ink,1.2);
    oval(bg,x,y,13,12,'#fff0bc','#764333',1);
    oval(bg,x,y,10.5,9.5,'#af7747');
    bg.beginPath();
    bg.moveTo(x-5,y);bg.lineTo(x+5,y);bg.moveTo(x,y-5);bg.lineTo(x,y+5);
    fillShape(bg,null,'#fff6ce',3);
  }
}
function slime(x,y,n,boss,bounce,hit=false,frozen=false,kind=0) {
  const color=boss?'#cb8aff':n%3===0?'#ff8493':n%2===0?'#69e3fc':'#bded65';
  const body=hit?'#ffffed':color, edge=frozen?'#0086b8':ink;
  const bat=!boss&&kind===2;
  oval(ctx,x,y+8,bat?7:11,bat?2:3,'#69402b66');
  ctx.save();
  ctx.translate(x,y-bounce-(bat?2:0));
  if(boss)ctx.scale(1.16,1.16);
  if(hit)ctx.scale(1.12,.86);
  // Keep each silhouette distinct as its number (and color) changes.
  if(boss || kind===1) {
    for(const s of [-1,1]){
      ctx.beginPath();
      ctx.moveTo(3*s,-9);
      ctx.quadraticCurveTo(8*s,-10,10*s,-15);
      ctx.quadraticCurveTo(12*s,-8,8*s,-5);
      fillShape(ctx,'#ffdf88',edge,1.3);
    }
    poly(ctx,0,0,[[-10,-6],[-6,-10],[6,-10],[10,-6],[10,5],[6,9],[-6,9],[-10,5]],body,edge,1.5);
    for(const s of [-1,1]){
      poly(ctx,0,0,[[2*s,5],[7*s,3],[6*s,6],[3*s,6]],ink);
      if(boss)poly(ctx,0,0,[[3*s,8],[7*s,8],[5*s,12]],'#fff',ink);
    }
    if(boss){
      poly(ctx,0,-9,[[-6,0],[-8,-8],[-3,-5],[0,-10],[3,-5],[8,-8],[6,0]],'#ffcf39',ink,1.3);
      oval(ctx,0,-13,1.5,2,'#ec3954',ink,.7);
    }
  } else if(bat) {
    for(const s of [-1,1]){
      ctx.beginPath();
      ctx.moveTo(s*6,-4);
      ctx.quadraticCurveTo(s*9,-11,s*15,-9+bounce*2);
      ctx.quadraticCurveTo(s*12,-5,s*14,-1);
      ctx.quadraticCurveTo(s*11,-2,s*9,4);
      fillShape(ctx,'#9073e2',edge,1.3);
      poly(ctx,0,0,[[s*2,-8],[s*7,-13],[s*8,-5]],body,edge,1.3);
    }
    oval(ctx,0,-1,9.5,10,body,edge,1.5);
    oval(ctx,0,5,3.5,2.8,'#fff',ink);
    oval(ctx,0,5,1.7,2,ink);
  } else if(kind===3) {
    poly(ctx,0,0,[[-10,-3],[-12,-10],[-6,-8],[-4,-14],[0,-10],[5,-14],[7,-8],
      [12,-10],[10,-3],[12,2],[9,3],[10,8],[5,7],[0,10],[-5,7],[-10,8],[-9,3],[-12,2]],body,edge,1.5);
    for(const s of [-1,1])oval(ctx,4*s,5,1.7,1.7,ink);
  } else if(kind===4) {
    for(const s of [-1,1]){
      oval(ctx,5*s,-11+bounce,3.7,4,'#fff',edge,1.3);
      oval(ctx,5*s,-11+bounce,1.8,2,ink);
    }
    oval(ctx,0,0,10.5,9,body,edge,1.5);
    ctx.beginPath();
    ctx.moveTo(-3,4);
    ctx.quadraticCurveTo(0,8,3,4);
    fillShape(ctx,null,ink,1.4);
  } else if(kind===5) {
    for(let i=-2;i<=2;i++)oval(ctx,4*i,6+(i%2?-bounce:bounce),2.2,4,body,edge,1.2);
    ctx.beginPath();
    ctx.moveTo(-10,1);
    ctx.bezierCurveTo(-10,-16,10,-16,10,1);
    ctx.bezierCurveTo(10,9,-10,9,-10,1);
    fillShape(ctx,body,edge,1.5);
    for(const s of [-1,1])oval(ctx,4*s,4,1.2,1.4,ink);
  } else {
    ctx.beginPath();
    ctx.moveTo(-10.5,4);
    ctx.bezierCurveTo(-11,-17,11,-17,10.5,4);
    ctx.bezierCurveTo(10.5,11,-10.5,11,-10.5,4);
    fillShape(ctx,body,edge,1.5);
    oval(ctx,-4,-9,2.4,1,'#ffffffb0');
    for(const s of [-1,1])oval(ctx,4*s,5,1.1,1.6,ink);
  }
  label(ctx,0,-2,n,n>99?10:12,ink);
  ctx.restore();
}

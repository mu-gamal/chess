// Rules engine: your rules evaluate the position, a fixed alpha-beta search picks the move.
(()=>{
const V={p:1,n:3,b:3,r:5,q:9,k:0};
// REACH[type][sq]: squares a piece covers from sq on an empty board (sq = row*8+col, row 0 = rank 8).
const REACH=(()=>{const ok=(r,c)=>r>=0&&r<8&&c>=0&&c<8,T={};
  const ray=(r,c,ds)=>ds.reduce((n,[dr,dc])=>{let a=r+dr,b=c+dc;while(ok(a,b)){n++;a+=dr;b+=dc}return n},0);
  const jump=(r,c,ds)=>ds.filter(([dr,dc])=>ok(r+dr,c+dc)).length;
  const RD=[[1,0],[-1,0],[0,1],[0,-1]],BD=[[1,1],[1,-1],[-1,1],[-1,-1]],ND=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
  for(const t of "pnbrqk")T[t]=[];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    T.r.push(ray(r,c,RD));T.b.push(ray(r,c,BD));T.q.push(ray(r,c,[...RD,...BD]));
    T.n.push(jump(r,c,ND));T.k.push(jump(r,c,[...RD,...BD]));T.p.push((c>0)+(c<7));}
  return T})();
// Legal moves count for color c on the real board, whoever is to move (null move when it's the other side's turn).
const cnt=g=>g._moves?g._moves().length:g.moves().length;
const movesOf=(g,c)=>{if(g.turn()===c)return cnt(g);
  try{g.move(null);const n=cnt(g);g.undo();return n}catch(e){}
  const f=g.fen().split(" ");f[1]=c;f[3]="-";try{return cnt(new window.ChessLib.Chess(f.join(" ")))}catch(e){return 0}};
// tier 1 = decisive chess laws (always on), tier 2+ = weighted rules summed into the score.
// fn(g,ctx) returns (ctx.me = the rules engine color) a value from White's point of view; score = value * weight (centipawns).
const RULES=[
  {id:"mate",name:"Checkmate = win",tier:1,fixed:true},
  {id:"draw",name:"Stalemate, repetition, 50-move, insufficient material = draw",tier:1,fixed:true},
  {id:"reach",name:"Reach: squares each piece covers from its square on an empty board",tier:2,weight:100,on:true,
    fn:g=>{let s=0;g.board().forEach((row,r)=>row.forEach((p,c)=>{if(p)s+=(p.color==="w"?1:-1)*REACH[p.type][r*8+c]}));return s}},
  {id:"mobility",name:"Mobility: number of legal moves available to my pieces",tier:2,weight:100,on:true,
    fn:(g,ctx)=>(ctx.me==="w"?1:-1)*movesOf(g,ctx.me)},
  {id:"order",name:"Tie-break: captures first (bigger victim, smaller attacker), then promotions, then the remaining moves in their default order",tier:"Last",fixed:true},
];
const KEY="cc_eng_rules";
try{const c=JSON.parse(localStorage.getItem(KEY)||"{}");RULES.forEach(r=>{if(!r.fixed&&c[r.id]){if(typeof c[r.id].on==="boolean")r.on=c[r.id].on;if(isFinite(c[r.id].weight))r.weight=+c[r.id].weight}})}catch(e){}
const save=()=>{try{const c={};RULES.forEach(r=>{if(!r.fixed)c[r.id]={on:r.on,weight:r.weight}});localStorage.setItem(KEY,JSON.stringify(c))}catch(e){}};

const MATE=1e6,QD=4;
const evaluate=(g,ctx)=>{let s=0;const parts=[];for(const r of RULES){if(r.fixed||!r.on)continue;const v=r.fn(g,ctx)*r.weight;s+=v;parts.push({name:r.name,v})}return {s,parts}};
const pri=m=>(m.captured?V[m.captured]*10-V[m.piece]:-100)+(m.promotion?90:0);
const ord=ms=>ms.sort((a,b)=>pri(b)-pri(a));
const mv=m=>({from:m.from,to:m.to,promotion:m.promotion});
const chk=g=>g.inCheck?g.inCheck():g.isCheck();

function best(g,depth){
  let nodes=0;const ctx={me:g.turn()};
  const stat=g=>(g.turn()==="w"?1:-1)*evaluate(g,ctx).s;
  function q(g,a,b,d){nodes++;const sp=stat(g);if(sp>=b)return sp;if(sp>a)a=sp;if(d<=0)return a;
    for(const m of ord(g.moves({verbose:true}).filter(m=>m.captured||m.promotion))){g.move(mv(m));const v=-q(g,-b,-a,d-1);g.undo();if(v>=b)return v;if(v>a)a=v}
    return a}
  function nm(g,d,a,b,ply){nodes++;
    const ms=g.moves({verbose:true});
    if(!ms.length)return chk(g)?-MATE+ply:0;
    if(g.isDraw())return 0;
    if(d<=0)return q(g,a,b,QD);
    let bv=-Infinity;
    for(const m of ord(ms)){g.move(mv(m));const v=-nm(g,d-1,-b,-a,ply+1);g.undo();if(v>bv)bv=v;if(v>a)a=v;if(a>=b)break}
    return bv}
  let bm=null,a=-Infinity;
  for(const m of ord(g.moves({verbose:true}))){g.move(mv(m));const v=-nm(g,depth-1,-Infinity,-a,1);g.undo();if(!bm||v>a){a=v;bm=m}}
  if(!bm)return null;
  const side=g.turn()==="w"?1:-1;g.move(mv(bm));const ev=evaluate(g,ctx);g.undo();
  return {move:mv(bm),san:bm.san,score:a,mate:Math.abs(a)>MATE/2,parts:ev.parts.map(p=>({name:p.name,v:p.v*side})),nodes};
}
window.RuleEngine={rules:RULES,save,best};
})();

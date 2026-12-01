// Rules engine: your rules evaluate the position, a fixed alpha-beta search picks the move.
(()=>{
const V={p:1,n:3,b:3,r:5,q:9,k:0};
// tier 1 = decisive chess laws (always on), tier 2+ = weighted rules summed into the score.
// fn(g) returns a value from White's point of view; score = value * weight (centipawns).
const RULES=[
  {id:"mate",name:"Checkmate = win",tier:1,fixed:true},
  {id:"draw",name:"Stalemate, repetition, 50-move, insufficient material = draw",tier:1,fixed:true},
  {id:"order",name:"Tie-break: captures first (bigger victim, smaller attacker), then promotions, then the remaining moves in their default order",tier:"Last",fixed:true},
];
const KEY="cc_eng_rules";
try{const c=JSON.parse(localStorage.getItem(KEY)||"{}");RULES.forEach(r=>{if(!r.fixed&&c[r.id]){if(typeof c[r.id].on==="boolean")r.on=c[r.id].on;if(isFinite(c[r.id].weight))r.weight=+c[r.id].weight}})}catch(e){}
const save=()=>{try{const c={};RULES.forEach(r=>{if(!r.fixed)c[r.id]={on:r.on,weight:r.weight}});localStorage.setItem(KEY,JSON.stringify(c))}catch(e){}};

const MATE=1e6,QD=4;
const evaluate=g=>{let s=0;const parts=[];for(const r of RULES){if(r.fixed||!r.on)continue;const v=r.fn(g)*r.weight;s+=v;parts.push({name:r.name,v})}return {s,parts}};
const pri=m=>(m.captured?V[m.captured]*10-V[m.piece]:-100)+(m.promotion?90:0);
const ord=ms=>ms.sort((a,b)=>pri(b)-pri(a));
const mv=m=>({from:m.from,to:m.to,promotion:m.promotion});
const chk=g=>g.inCheck?g.inCheck():g.isCheck();

function best(g,depth){
  let nodes=0;
  const stat=g=>(g.turn()==="w"?1:-1)*evaluate(g).s;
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
  const side=g.turn()==="w"?1:-1;g.move(mv(bm));const ev=evaluate(g);g.undo();
  return {move:mv(bm),san:bm.san,score:a,mate:Math.abs(a)>MATE/2,parts:ev.parts.map(p=>({name:p.name,v:p.v*side})),nodes};
}
window.RuleEngine={rules:RULES,save,best};
})();

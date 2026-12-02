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
const cnt=(g,o)=>g._moves?g._moves(o).length:g.moves(o).length;
const movesOf=(g,c,o)=>{if(g.turn()===c)return cnt(g,o);
  try{g.move(null);const n=cnt(g,o);g.undo();return n}catch(e){}
  const f=g.fen().split(" ");f[1]=c;f[3]="-";try{return cnt(new window.ChessLib.Chess(f.join(" ")),o)}catch(e){return 0}};
const MAT={p:1,n:3,b:3,r:5,q:9,k:0};
const opp=c=>c==="w"?"b":"w",sg=c=>c==="w"?1:-1;
// Endgame: the opponent has 5 or fewer pieces and pawns besides the king.
const endgame=(g,me)=>{let n=0;for(const row of g.board())for(const p of row)if(p&&p.color!==me&&p.type!=="k")n++;return n<=5};
const kingSq=(g,c)=>{const b=g.board();for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=b[r][f];if(p&&p.type==="k"&&p.color===c)return [r,f]}return null};
// Helpers for the structure rules. Rows: 0 = rank 8; white pawns move toward row 0 (fwd = -1), black toward row 7 (fwd = +1).
const fwd=c=>c==="w"?-1:1,sqn=(r,f)=>"abcdefgh"[f]+(8-r);
const pcs=(g,c,t)=>{const o=[];g.board().forEach((row,r)=>row.forEach((p,f)=>{if(p&&p.color===c&&(!t||p.type===t))o.push({t:p.type,r,c:f})}));return o};
const isPassed=(p,col,en)=>!en.some(e=>Math.abs(e.c-p.c)<=1&&(e.r-p.r)*fwd(col)>0);
const pawnFiles=g=>{const s=new Set();pcs(g,"w","p").concat(pcs(g,"b","p")).forEach(p=>s.add(p.c));return s};
const undev=(g,c)=>{const h=c==="w"?7:0;return pcs(g,c).filter(p=>p.r===h&&((p.t==="n"&&(p.c===1||p.c===6))||(p.t==="b"&&(p.c===2||p.c===5)))).length};
const repeats=(g,me)=>{if(!undev(g,me))return 0;const mv={};let n=0;
  for(const m of g.history({verbose:true})){
    if(m.color===me){if(m.piece==="p"||m.piece==="k"){delete mv[m.to];continue}const k=mv[m.from]||0;if(k)n++;delete mv[m.from];mv[m.to]=k+1}
    else delete mv[m.to]}
  return n};
const mk=f=>(g,ctx)=>sg(ctx.me)*f(g,ctx.me);
// tier 1 = decisive chess laws (always on), tier 2+ = weighted rules summed into the score.
// fn(g,ctx) returns (ctx.me = the rules engine color) a value from White's point of view; score = value * weight (centipawns).
const RULES=[
  {id:"matechk",name:"Forced mate by checks",tier:1,fixed:true},
  {id:"ext",name:"Extension: keep searching checks and single replies (6 plies, 5000 positions)",tier:"Search",kind:"search",on:true},
  {id:"material",name:"Material: values of my pieces minus the opponent's (piece values editable)",tier:2,weight:100,on:false,vals:MAT,
    fn:g=>{let s=0;g.board().forEach(row=>row.forEach(p=>{if(p)s+=(p.color==="w"?1:-1)*MAT[p.type]}));return s}},
  {id:"reach",name:"Reach: squares each piece covers from its square on an empty board",tier:2,weight:100,on:true,
    fn:g=>{let s=0;g.board().forEach((row,r)=>row.forEach((p,c)=>{if(p)s+=(p.color==="w"?1:-1)*REACH[p.type][r*8+c]}));return s}},
  {id:"mobility",name:"Mobility: number of legal moves available to my pieces",tier:2,weight:100,on:true,
    fn:(g,ctx)=>(ctx.me==="w"?1:-1)*movesOf(g,ctx.me)},
  {id:"order",name:"Tie-break: captures first (bigger victim, smaller attacker), then promotions, then the remaining moves in their default order",tier:"Last",fixed:true},
];
const KEY="cc_eng_rules";
try{const c=JSON.parse(localStorage.getItem(KEY)||"{}");RULES.forEach(r=>{if(!r.fixed&&c[r.id]){if(typeof c[r.id].on==="boolean")r.on=c[r.id].on;if(isFinite(c[r.id].weight))r.weight=+c[r.id].weight;if(r.vals&&c[r.id].vals)for(const k of "pnbrq")if(isFinite(c[r.id].vals[k]))r.vals[k]=+c[r.id].vals[k]}})}catch(e){}
const save=()=>{try{const c={};RULES.forEach(r=>{if(!r.fixed)c[r.id]={on:r.on,weight:r.weight,vals:r.vals}});localStorage.setItem(KEY,JSON.stringify(c))}catch(e){}};

const MATE=1e6,QD=4,EXT_PLIES=6,EXT_NODES=5000,CHK_NODES=5000;
const evaluate=(g,ctx)=>{let s=0;const parts=[];for(const r of RULES){if(r.fixed||r.kind||!r.on)continue;const v=r.fn(g,ctx)*r.weight;s+=v;parts.push({name:r.name,v})}
  for(const r of RULES)if(r.kind==="scale"&&r.on&&r.test(g)){const v=s*(r.factor-1);s+=v;parts.push({name:r.name,v})}
  return {s,parts}};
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
  const extOn=RULES.some(r=>r.id==="ext"&&r.on);
  function nm(g,d,a,b,ply,ext){nodes++;
    const ms=g.moves({verbose:true});
    if(!ms.length)return chk(g)?-MATE+ply:0;
    if(g.isDraw())return 0;
    // Extension: a check or a single legal reply does not consume depth (bounded by EXT_PLIES per line and EXT_NODES per move).
    const e=extOn&&ext<EXT_PLIES&&nodes<EXT_NODES&&(ms.length===1||chk(g))?1:0;
    if(d+e<=0)return q(g,a,b,QD);
    let bv=-Infinity;
    for(const m of ord(ms)){g.move(mv(m));const v=-nm(g,d-1+e,-b,-a,ply+1,ext+e);g.undo();if(v>bv)bv=v;if(v>a)a=v;if(a>=b)break}
    return bv}
  // Step 1: forced mate by checks only (I only play checks, the opponent may answer with any legal move).
  // No depth limit: deeper and deeper until the checks run out; a repeated position counts as a failure; capped at CHK_NODES positions.
  {let cn=0,cut=false;
    const key=h=>h.fen().split(" ").slice(0,4).join(" ");
    const att=(h,d,path)=>{if(++cn>CHK_NODES||d<=0){cut=true;return null}
      const k=key(h);if(path.has(k))return null;path.add(k);let hit=null;
      for(const m of h.moves({verbose:true})){if(!/[+#]/.test(m.san))continue;
        h.move(mv(m));const ok=def(h,d-1,path);h.undo();if(ok){hit=m;break}if(cn>CHK_NODES)break}
      path.delete(k);return hit};
    const def=(h,d,path)=>{if(++cn>CHK_NODES){cut=true;return false}
      const ms=h.moves({verbose:true});if(!ms.length)return h.isCheckmate();if(h.isDraw())return false;
      for(const m of ms){h.move(mv(m));const ok=att(h,d,path);h.undo();if(!ok)return false}return true};
    for(let d=1;;d++){cut=false;const m=att(g,d,new Set());
      if(m&&cn<=CHK_NODES)return {move:mv(m),san:m.san,score:MATE-(2*d-1),mate:true,parts:[],nodes:cn,excluded:0};
      if(!cut||cn>CHK_NODES)break}}
  // Exclusion stage (root only): drop moves an active exclude rule rejects; if all are dropped, keep them all.
  let root=ord(g.moves({verbose:true}));const X=RULES.filter(r=>r.kind==="exclude"&&r.on);let excluded=0;
  if(X.length){const keep=root.filter(m=>{g.move(mv(m));const bad=X.some(r=>r.test(g,ctx.me));g.undo();return !bad});excluded=root.length-keep.length;if(keep.length)root=keep;else excluded=0}
  let bm=null,a=-Infinity;
  for(const m of root){g.move(mv(m));const v=-nm(g,depth-1,-Infinity,-a,1,0);g.undo();if(!bm||v>a){a=v;bm=m}}
  if(!bm)return null;
  const side=g.turn()==="w"?1:-1;g.move(mv(bm));const ev=evaluate(g,ctx);g.undo();
  return {move:mv(bm),san:bm.san,score:a,mate:Math.abs(a)>MATE/2,parts:ev.parts.map(p=>({name:p.name,v:p.v*side})),nodes,excluded};
}
window.RuleEngine={rules:RULES,save,best};
})();

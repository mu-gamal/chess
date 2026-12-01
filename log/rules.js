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
  {id:"mate",name:"Checkmate = win",tier:1,fixed:true},
  {id:"draw",name:"Stalemate, repetition, 50-move, insufficient material = draw",tier:1,fixed:true},
  {id:"ext",name:"Search extension: keep searching checks and single-reply moves, up to 6 extra plies and 5000 positions",tier:"Search",kind:"search",on:true},
  {id:"material",name:"Material: values of my pieces minus the opponent's (piece values editable)",tier:2,weight:100,on:false,vals:MAT,
    fn:g=>{let s=0;g.board().forEach(row=>row.forEach(p=>{if(p)s+=(p.color==="w"?1:-1)*MAT[p.type]}));return s}},
  {id:"reach",name:"Reach: squares each piece covers from its square on an empty board",tier:2,weight:100,on:true,
    fn:g=>{let s=0;g.board().forEach((row,r)=>row.forEach((p,c)=>{if(p)s+=(p.color==="w"?1:-1)*REACH[p.type][r*8+c]}));return s}},
  {id:"mobility",name:"Mobility: number of legal moves available to my pieces",tier:2,weight:100,on:true,
    fn:(g,ctx)=>(ctx.me==="w"?1:-1)*movesOf(g,ctx.me)},
  {id:"p_dev",name:"Development: my knights and bishops off their starting squares",tier:2,weight:100,on:false,
    fn:mk((g,me)=>pcs(g,me).filter(p=>p.t==="n"||p.t==="b").length-undev(g,me))},
  {id:"s_repeat",name:"Opening: moving the same piece again while a knight or bishop is undeveloped (fewer is better)",tier:2,weight:100,on:false,
    fn:mk((g,me)=>-repeats(g,me))},
  {id:"s_queen",name:"Opening: my queen off its start square while a knight or bishop is undeveloped",tier:2,weight:100,on:false,
    fn:mk((g,me)=>{if(!undev(g,me))return 0;const h=me==="w"?7:0;return pcs(g,me,"q").some(q=>q.r!==h||q.c!==3)?-1:0})},
  {id:"p_center",name:"Center control: my attacks on d4, e4, d5, e5",tier:2,weight:100,on:false,
    fn:mk((g,me)=>["d4","e4","d5","e5"].reduce((n,q)=>n+g.attackers(q,me).length,0))},
  {id:"p_space",name:"Space: squares in the opponent's half that my pieces attack",tier:2,weight:100,on:false,
    fn:mk((g,me)=>{let n=0;for(let r=me==="w"?0:4;r<(me==="w"?4:8);r++)for(let f=0;f<8;f++)if(g.attackers(sqn(r,f),me).length)n++;return n})},
  {id:"p_diag",name:"Open diagonals: diagonals without pawns that my bishops stand on",tier:2,weight:100,on:false,
    fn:mk((g,me)=>{const P=pcs(g,"w","p").concat(pcs(g,"b","p"));let n=0;
      for(const b of pcs(g,me,"b")){if(!P.some(p=>p.r-p.c===b.r-b.c))n++;if(!P.some(p=>p.r+p.c===b.r+b.c))n++}return n})},
  {id:"s_rookfile",name:"My rooks on open files (no pawns of either color)",tier:2,weight:100,on:false,
    fn:mk((g,me)=>{const F=pawnFiles(g);return pcs(g,me,"r").filter(r=>!F.has(r.c)).length})},
  {id:"s_rook7",name:"Two or more of my rooks on my 7th rank",tier:2,weight:100,on:false,
    fn:mk((g,me)=>pcs(g,me,"r").filter(r=>r.r===(me==="w"?1:6)).length>=2?1:0)},
  {id:"p_pair",name:"Bishop pair: I have bishops on both square colors",tier:2,weight:100,on:false,
    fn:mk((g,me)=>new Set(pcs(g,me,"b").map(b=>(b.r+b.c)%2)).size===2?1:0)},
  {id:"s_bcolor",name:"My pawns on the color of my bishop (fewer is better)",tier:2,weight:100,on:false,
    fn:mk((g,me)=>{const P=pcs(g,me,"p");let n=0;for(const b of pcs(g,me,"b"))n+=P.filter(p=>(p.r+p.c)%2===(b.r+b.c)%2).length;return -n})},
  {id:"s_outpost",name:"My knights on a square protected by my pawn that no enemy pawn can ever attack",tier:2,weight:100,on:false,
    fn:mk((g,me)=>{const P=pcs(g,me,"p"),en=pcs(g,opp(me),"p"),d=fwd(me);
      return pcs(g,me,"n").filter(n=>P.some(p=>p.r===n.r-d&&Math.abs(p.c-n.c)===1)&&!en.some(e=>Math.abs(e.c-n.c)===1&&(e.r-n.r)*d>0)).length})},
  {id:"p_chain",name:"Pawn structure: my pawns protected by another of my pawns",tier:2,weight:100,on:false,
    fn:mk((g,me)=>{const P=pcs(g,me,"p"),d=fwd(me);return P.filter(p=>P.some(q=>q.r===p.r-d&&Math.abs(q.c-p.c)===1)).length})},
  {id:"s_doubled",name:"My doubled pawns, extra pawns on the same file (fewer is better)",tier:2,weight:100,on:false,
    fn:mk((g,me)=>{const n={};pcs(g,me,"p").forEach(p=>n[p.c]=(n[p.c]||0)+1);return -Object.values(n).reduce((a,k)=>a+k-1,0)})},
  {id:"p_passed",name:"Passed pawns: my pawns with no enemy pawn ahead on their file or the adjacent files",tier:2,weight:100,on:false,
    fn:mk((g,me)=>{const en=pcs(g,opp(me),"p");return pcs(g,me,"p").filter(p=>isPassed(p,me,en)).length})},
  {id:"s_rookpass",name:"My rooks behind my passed pawns, on the same file",tier:2,weight:100,on:false,
    fn:mk((g,me)=>{const en=pcs(g,opp(me),"p"),d=fwd(me),R=pcs(g,me,"r");let n=0;
      for(const p of pcs(g,me,"p"))if(isPassed(p,me,en))n+=R.filter(r=>r.c===p.c&&(r.r-p.r)*d<0).length;return n})},
  {id:"eg_pawn",name:"Endgame: my pawns closer to promotion (squares advanced)",tier:2,weight:100,on:true,
    fn:(g,ctx)=>{if(!endgame(g,ctx.me))return 0;let s=0;g.board().forEach((row,r)=>row.forEach(p=>{if(p&&p.type==="p"&&p.color===ctx.me)s+=ctx.me==="w"?6-r:r-1}));return sg(ctx.me)*s}},
  {id:"eg_kmoves",name:"Endgame: opponent king legal moves (fewer is better)",tier:2,weight:100,on:true,
    fn:(g,ctx)=>endgame(g,ctx.me)?-sg(ctx.me)*movesOf(g,opp(ctx.me),{piece:"k"}):0},
  {id:"eg_kdist",name:"Endgame: distance between the kings (closer is better)",tier:2,weight:100,on:true,
    fn:(g,ctx)=>{if(!endgame(g,ctx.me))return 0;const a=kingSq(g,"w"),b=kingSq(g,"b");return a&&b?-sg(ctx.me)*Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1])):0}},
  {id:"s_isolated",name:"Endgame: my isolated pawns, no pawn of mine on the adjacent files (fewer is better)",tier:2,weight:100,on:false,
    fn:mk((g,me)=>{if(!endgame(g,me))return 0;const P=pcs(g,me,"p");return -P.filter(p=>!P.some(q=>Math.abs(q.c-p.c)===1)).length})},
  {id:"s_kcenter",name:"Endgame: my king closer to the center",tier:2,weight:100,on:false,
    fn:mk((g,me)=>{if(!endgame(g,me))return 0;const k=kingSq(g,me);return k?-(Math.max(Math.abs(2*k[0]-7),Math.abs(2*k[1]-7))-1)/2:0})},
  {id:"s_ocb",name:"Opposite-colored bishops endgame (only bishops and pawns left): the score is halved toward a draw",tier:"Scale",kind:"scale",on:false,factor:0.5,
    test:g=>{const o=["w","b"].flatMap(c=>pcs(g,c).filter(p=>p.t!=="p"&&p.t!=="k").map(p=>({...p,col:c})));
      return o.length===2&&o.every(p=>p.t==="b")&&o[0].col!==o[1].col&&(o[0].r+o[0].c)%2!==(o[1].r+o[1].c)%2}},
  {id:"order",name:"Tie-break: captures first (bigger victim, smaller attacker), then promotions, then the remaining moves in their default order",tier:"Last",fixed:true},
];
const KEY="cc_eng_rules";
try{const c=JSON.parse(localStorage.getItem(KEY)||"{}");RULES.forEach(r=>{if(!r.fixed&&c[r.id]){if(typeof c[r.id].on==="boolean")r.on=c[r.id].on;if(isFinite(c[r.id].weight))r.weight=+c[r.id].weight;if(r.vals&&c[r.id].vals)for(const k of "pnbrq")if(isFinite(c[r.id].vals[k]))r.vals[k]=+c[r.id].vals[k]}})}catch(e){}
const save=()=>{try{const c={};RULES.forEach(r=>{if(!r.fixed)c[r.id]={on:r.on,weight:r.weight,vals:r.vals}});localStorage.setItem(KEY,JSON.stringify(c))}catch(e){}};

const MATE=1e6,QD=4,EXT_PLIES=6,EXT_NODES=5000;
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

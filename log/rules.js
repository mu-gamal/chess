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
const FV={p:1,n:3,b:3,r:5,q:9,k:0};
// Opponent's captures (side to move) that win material: net = value of my piece taken, minus the value of his capturing piece when I can recapture (0 if I cannot). Only net > 0.
const hangs=g=>{const o=[];for(const c of g.moves({verbose:true})){if(!c.captured)continue;g.move(mv(c));const back=g.moves({verbose:true}).some(x=>x.to===c.to&&x.captured);g.undo();const net=FV[c.captured]-(back?FV[c.piece]:0);if(net>0){c.net=net;o.push(c)}}return o};
// Fork damage after my move (opponent to move): the most material one enemy move can win by a fork = one enemy piece attacking
// two or more of my pieces (or giving check and attacking one), each target unprotected or worth more than the attacker,
// where I cannot take the forking piece with profit. Attacks follow piece geometry (pins are ignored).
const forkLoss=g=>{const mine=g.turn()==="w"?"b":"w";let worst=0;
  for(const m of g.moves({verbose:true})){g.move(mv(m));
    const B=g.board(),fr=8-(+m.to[1]),ff=m.to.charCodeAt(0)-97,ft=m.promotion||m.piece,fv=FV[ft],fs=fr*8+ff;
    const cov=covers(B,fr,ff,{color:m.color,type:ft}),def=new Array(64).fill(0),atk=new Array(64).fill(99),chk=g.inCheck();
    let any=false;for(const q of cov){const t=B[q>>3][q&7];if(t&&t.color===mine&&t.type!=="k"){any=true;break}}
    if(any||chk){
      for(let r=0;r<8;r++)for(let f=0;f<8;f++){const t=B[r][f];if(t&&t.color===mine)for(const q of covers(B,r,f,t)){def[q]++;if(FV[t.type]<atk[q])atk[q]=FV[t.type]}}
      const tg=[];for(const q of cov){const t=B[q>>3][q&7];if(t&&t.color===mine&&t.type!=="k"&&(def[q]===0||FV[t.type]>fv))tg.push(FV[t.type])}
      if(tg.length>=2||(chk&&tg.length>=1)){
        let safe=true;if(def[fs]>0){let od=0;for(let r=0;r<8&&!od;r++)for(let f=0;f<8;f++){const t=B[r][f];if(t&&t.color===m.color&&!(r===fr&&f===ff)&&covers(B,r,f,t).includes(fs)){od=1;break}}
          if(!od||atk[fs]<fv)safe=false}
        if(safe){const mx=Math.max(...tg),sm=tg.reduce((a,b)=>a+b,0),loss=chk?mx:sm-mx;if(loss>worst)worst=loss}}}
    g.undo()}
  return worst};
const MAT={p:1,n:3,b:3,r:5,q:9,k:0};
const opp=c=>c==="w"?"b":"w",sg=c=>c==="w"?1:-1;
// Endgame: the opponent has 5 or fewer pieces and pawns besides the king.
const endgame=(g,me)=>{let n=0;for(const row of g.board())for(const p of row)if(p&&p.color!==me&&p.type!=="k")n++;return n<=5};
const kingSq=(g,c)=>{const b=g.board();for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=b[r][f];if(p&&p.type==="k"&&p.color===c)return [r,f]}return null};
// Helpers for the structure rules. Rows: 0 = rank 8; white pawns move toward row 0 (fwd = -1), black toward row 7 (fwd = +1).
const fwd=c=>c==="w"?-1:1,sqn=(r,f)=>"abcdefgh"[f]+(8-r);
const pcs=(g,c,t)=>{const o=[];g.board().forEach((row,r)=>row.forEach((p,f)=>{if(p&&p.color===c&&(!t||p.type===t))o.push({t:p.type,r,c:f})}));return o};
const isPassed=(p,col,en)=>!en.some(e=>Math.abs(e.c-p.c)<=1&&(e.r-p.r)*fwd(col)>0);
// Leader: the side that is ahead (not behind in pawns or in pieces, ahead in at least one), and the number of pieces and pawns on the board (kings excluded).
const leader=g=>{const n={w:{p:0,o:0},b:{p:0,o:0}};g.board().forEach(row=>row.forEach(p=>{if(p&&p.type!=="k")n[p.color][p.type==="p"?"p":"o"]++}));
  const ahead=(c,o)=>n[c].p>=n[o].p&&n[c].o>=n[o].o&&(n[c].p>n[o].p||n[c].o>n[o].o);
  return [ahead("w","b")?"w":ahead("b","w")?"b":null,n.w.p+n.w.o+n.b.p+n.b.o]};
const pawnFiles=g=>{const s=new Set();pcs(g,"w","p").concat(pcs(g,"b","p")).forEach(p=>s.add(p.c));return s};
const undev=(g,c)=>{const h=c==="w"?7:0;return pcs(g,c).filter(p=>p.r===h&&((p.t==="n"&&(p.c===1||p.c===6))||(p.t==="b"&&(p.c===2||p.c===5)))).length};
const repeats=(g,me)=>{if(!undev(g,me))return 0;const mv={};let n=0;
  for(const m of g.history({verbose:true})){
    if(m.color===me){if(m.piece==="p"||m.piece==="k"){delete mv[m.to];continue}const k=mv[m.from]||0;if(k)n++;delete mv[m.from];mv[m.to]=k+1}
    else delete mv[m.to]}
  return n};
const mk=f=>(g,ctx)=>sg(ctx.me)*f(g,ctx.me);
// Piece analysis for the piece rules: the squares each piece covers right now (blocked by the first piece on a line, that square included).
const D_R=[[1,0],[-1,0],[0,1],[0,-1]],D_B=[[1,1],[1,-1],[-1,1],[-1,-1]],D_N=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],D_Q=[...D_R,...D_B];
const covers=(B,r,c,p)=>{const o=[],ok=(a,b)=>a>=0&&a<8&&b>=0&&b<8;
  if(p.type==="p"){const a=r+(p.color==="w"?-1:1);for(const dc of[-1,1])if(ok(a,c+dc))o.push(a*8+c+dc);return o}
  if(p.type==="n"||p.type==="k"){for(const[dr,dc]of(p.type==="n"?D_N:D_Q))if(ok(r+dr,c+dc))o.push((r+dr)*8+c+dc);return o}
  for(const[dr,dc]of(p.type==="r"?D_R:p.type==="b"?D_B:D_Q)){let a=r+dr,b=c+dc;while(ok(a,b)){o.push(a*8+b);if(B[a][b])break;a+=dr;b+=dc}}
  return o};
const analysis=(g,ctx)=>{if(ctx.an)return ctx.an;const B=g.board(),P=[];
  B.forEach((row,r)=>row.forEach((p,f)=>{if(p)P.push({color:p.color,type:p.type,r,f,cov:covers(B,r,f,p)})}));
  return ctx.an={B,P}};
// tier 1 = decisive chess laws (always on), tier 2+ = weighted rules summed into the score.
// fn(g,ctx) returns (ctx.me = the rules engine color) a value from White's point of view; score = value * weight (centipawns).
const RULES=[
  {id:"matechk",name:"Forced mate by checks",tier:1,fixed:true,depth:10},
  {id:"promote",name:"Promote when the new piece is safe",tier:1,on:true,kind:"step",
    note:"Under-promotion (rook, bishop, knight) only when a queen would cause a stalemate"},
  {id:"nohang",name:"Avoid hanging pieces (the moved one or any other of mine)",tier:1,on:true,kind:"exclude",
    note:"To improve: allow a calculated sacrifice that wins material or position",
    // TODO (improvement): also allow a deliberate quiet sacrifice that is calculated to win material or a better position.
    // True when, after my move, the opponent can win material by a capture: a piece of mine with no recapture, or a piece
    // taken by a cheaper enemy piece even if I recapture (loss = my piece's value minus his capturing piece's value),
    // and that loss is MORE than what my move just captured. Standard values 1/3/3/5/9.
    // Returns the damage (0 = fine). When every move does some damage, only the moves with the least damage are kept.
    test:(g,me)=>{const h=g.history({verbose:true}),m=h[h.length-1],gain=m&&m.captured?FV[m.captured]:0;let d=0;
      for(const c of hangs(g))if(c.net-gain>d)d=c.net-gain;
      return d}},
  {id:"nofork",name:"Avoid forks (one enemy move attacking two of my pieces)",tier:1,on:true,kind:"exclude",
    note:"A fork: one enemy piece attacks two or more of my pieces, each unprotected or worth more than the attacker, and I cannot take it with profit",
    // Returns the damage (0 = fine), minus what my move just captured. When every move does damage, the least damaging are kept.
    test:g=>{const h=g.history({verbose:true}),m=h[h.length-1],gain=m&&m.captured?FV[m.captured]:0;return Math.max(0,forkLoss(g)-gain)}},
  {id:"material",name:"Material: value of each piece type",tier:2,weight:100,on:true,always:true,vals:MAT,
    fn:g=>{let s=0;g.board().forEach(row=>row.forEach(p=>{if(p)s+=(p.color==="w"?1:-1)*MAT[p.type]}));return s}},
  {id:"pv_attack",name:"Target the opponent's unprotected pieces, protect mine",tier:2,weight:20,on:true,
    // A piece counts (by its Material value) when an enemy piece covers its square and none of its own side does.
    fn:(g,ctx)=>{const {P}=analysis(g,ctx),n={w:new Array(64).fill(0),b:new Array(64).fill(0)};
      P.forEach(p=>p.cov.forEach(q=>n[p.color][q]++));
      return P.reduce((s,p)=>{const q=p.r*8+p.f,o=p.color==="w"?"b":"w";return n[o][q]>0&&n[p.color][q]===0?s-sg(p.color)*MAT[p.type]:s},0)}},
  {id:"mobility",name:"Available squares: knights, bishops, rooks and queens",tier:2,weight:10,on:true,
    // Squares each piece can go to or capture on (blocked by pieces, not by pins), minus squares held by its own pieces. Mine minus the opponent's.
    fn:(g,ctx)=>{const {B,P}=analysis(g,ctx);let s=0;
      for(const p of P){if(p.type==="p"||p.type==="k")continue;let n=0;
        for(const q of p.cov){const t=B[q>>3][q&7];if(!t||t.color!==p.color)n++}
        s+=sg(p.color)*n}
      return s}},
  {id:"eg_squeeze",name:"Squeeze the enemy king when ahead",tier:2,weight:20,on:true,phase:"end",
    // When ahead, fewer legal king moves for the opponent is better.
    fn:g=>{const [L]=leader(g);if(!L)return 0;const k=movesOf(g,opp(L),{piece:"k"});return L==="w"?-k:k}},
  {id:"eg_passed",name:"Passed pawns must be pushed (the closest one first)",tier:2,weight:100,on:true,phase:"end",
    fn:(g,ctx)=>{let s=0;for(const col of["w","b"]){const en=pcs(g,opp(col),"p");let mx=0,sm=0;
      for(const p of pcs(g,col,"p"))if(isPassed(p,col,en)){const k=col==="w"?6-p.r:p.r-1;sm+=k;if(k>mx)mx=k}
      const v=mx+sm/10+6*ctx.pro[col];s+=(col==="w"?1:-1)*v}return s}},
  {id:"order",name:"Tie-break",info:"Captures first (bigger victim, smaller attacker), then promotions, then the remaining moves in the order chess.js generates them (scanning the board from a8 to h1)",tier:"Last",fixed:true},
];
const KEY="cc_eng_rules";
RULES.forEach(r=>{r.phase=r.phase||"all"});
const PH={end:12};
const DEF=JSON.parse(JSON.stringify(RULES.map(r=>({id:r.id,on:r.on,weight:r.weight,vals:r.vals,depth:r.depth,phase:r.phase})))),DPH={end:PH.end};
try{const c=JSON.parse(localStorage.getItem(KEY)||"{}");if(c._ph){if(c._ph.end>=2)PH.end=Math.round(c._ph.end)}const pv=c._ph&&c._ph.v===4;RULES.forEach(r=>{if(pv&&!r.fixed&&c[r.id]&&["all","end"].includes(c[r.id].phase))r.phase=c[r.id].phase;if((!r.fixed||r.depth!=null)&&c[r.id]){if(r.depth!=null&&isFinite(c[r.id].depth)&&c[r.id].depth>=1)r.depth=Math.round(c[r.id].depth);if(!r.always&&typeof c[r.id].on==="boolean")r.on=c[r.id].on;if(isFinite(c[r.id].weight))r.weight=+c[r.id].weight;if(r.vals&&c[r.id].vals)for(const k of "pnbrq")if(isFinite(c[r.id].vals[k]))r.vals[k]=+c[r.id].vals[k]}})}catch(e){}
const save=()=>{try{const c={};RULES.forEach(r=>{if(!r.fixed||r.depth!=null)c[r.id]={on:r.on,weight:r.weight,vals:r.vals,depth:r.depth,phase:r.phase}});c._ph={end:PH.end,v:4};localStorage.setItem(KEY,JSON.stringify(c))}catch(e){}};

const MATE=1e6,QD=4,EXT_PLIES=6,EXT_NODES=5000,CHK_NODES=100000;
// Phase: endgame when the pieces on the board (kings and pawns included) are at most PH.end, else general only.
const phaseOf=g=>{let n=0;for(const row of g.board())for(const p of row)if(p)n++;return n<=PH.end?"end":"all"};
const act=(r,ctx)=>r.on&&(r.phase==="all"||r.phase===ctx.ph);
const evaluate=(g,ctx)=>{ctx.an=null;let s=0;const parts=[];for(const r of RULES){if(r.fixed||r.kind||!act(r,ctx))continue;const v=r.fn(g,ctx)*r.weight;s+=v;parts.push({name:r.name,v})}
  for(const r of RULES)if(r.kind==="scale"&&act(r,ctx)&&r.test(g)){const v=s*(r.factor-1);s+=v;parts.push({name:r.name,v})}
  return {s,parts}};
const pri=m=>(m.captured?V[m.captured]*10-V[m.piece]:-100)+(m.promotion?90:0);
const ord=ms=>ms.sort((a,b)=>pri(b)-pri(a));
const mv=m=>({from:m.from,to:m.to,promotion:m.promotion});
const chk=g=>g.inCheck?g.inCheck():g.isCheck();

function best(g,depth){
  let nodes=0;const ctx={me:g.turn(),ph:phaseOf(g),pro:{w:0,b:0}};
  g.history({verbose:true}).forEach(m=>{if(m.promotion)ctx.pro[m.color]++});
  const stat=g=>(g.turn()==="w"?1:-1)*evaluate(g,ctx).s;
  function q(g,a,b,d){nodes++;const sp=stat(g);if(sp>=b)return sp;if(sp>a)a=sp;if(d<=0)return a;
    for(const m of ord(g.moves({verbose:true}).filter(m=>m.captured||m.promotion))){if(m.promotion)ctx.pro[m.color]++;g.move(mv(m));const v=-q(g,-b,-a,d-1);g.undo();if(m.promotion)ctx.pro[m.color]--;if(v>=b)return v;if(v>a)a=v}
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
    for(const m of ord(ms)){if(m.promotion)ctx.pro[m.color]++;g.move(mv(m));const v=-nm(g,d-1+e,-b,-a,ply+1,ext+e);g.undo();if(m.promotion)ctx.pro[m.color]--;if(v>bv)bv=v;if(v>a)a=v;if(a>=b)break}
    return bv}
  // Forced mate by checks for the side to move in h (it plays only checks, the other side any legal reply).
  // Deeper and deeper up to maxD checks, or until the checks run out; a repeated position counts as a failure; `cap` positions is only a safety stop.
  const depthOf=id=>{const r=RULES.find(x=>x.id===id);return r&&r.depth>=1?r.depth:10};
  const mateChecks=(h,cap,maxD)=>{let cn=0,cut=false;
    const key=x=>x.fen().split(" ").slice(0,4).join(" ");
    const att=(x,d,path)=>{if(++cn>cap||d<=0){cut=true;return null}
      const k=key(x);if(path.has(k))return null;path.add(k);let hit=null;
      for(const m of x.moves({verbose:true})){if(!/[+#]/.test(m.san))continue;
        x.move(mv(m));const ok=def(x,d-1,path);x.undo();if(ok){hit=m;break}if(cn>cap)break}
      path.delete(k);return hit};
    const def=(x,d,path)=>{if(++cn>cap){cut=true;return false}
      const ms=x.moves({verbose:true});if(!ms.length)return x.isCheckmate();if(x.isDraw())return false;
      for(const m of ms){x.move(mv(m));const ok=att(x,d,path);x.undo();if(!ok)return false}return true};
    for(let d=1;d<=maxD;d++){cut=false;const m=att(h,d,new Set());
      if(m&&cn<=cap)return {m,d,cn};
      if(!cut||cn>cap)break}
    return {m:null,cn}};
  // Step 1: if I have a forced mate by checks, play its first check at once.
  {const r=mateChecks(g,CHK_NODES,depthOf("matechk"));
    if(r.m)return {move:mv(r.m),san:r.m.san,score:MATE-(2*r.d-1),mate:true,parts:[],nodes:r.cn,excluded:0}}
  let root=ord(g.moves({verbose:true})),excluded=0;
  // Promote when the new piece is safe: play a promotion at once if the promoted piece cannot be captured for free and the game does not end in a draw (queen first, then rook, bishop, knight).
  if(RULES.some(r=>r.id==="promote"&&act(r,ctx))){
    const VP={q:4,r:3,b:2,n:1},ps=g.moves({verbose:true}).filter(m=>m.promotion).sort((a,b)=>(VP[b.promotion]-VP[a.promotion])||((V[b.captured]||0)-(V[a.captured]||0)));
    for(const m of ps){g.move(mv(m));let ok=g.isCheckmate();
      if(!ok&&!g.isDraw()){ok=true;for(const c of g.moves({verbose:true})){if(c.to!==m.to||!c.captured)continue;g.move(mv(c));const back=g.moves({verbose:true}).some(x=>x.to===m.to&&x.captured);g.undo();if(!back){ok=false;break}}}
      g.undo();if(ok)return {move:mv(m),san:m.san,score:0,mate:false,parts:[],nodes:0,excluded:0}}}
  // Exclusion stage (root only): drop moves an active exclude rule rejects; if every move is rejected, keep the ones with the least damage.
  const X=RULES.filter(r=>r.kind==="exclude"&&act(r,ctx));
  if(X.length){const pres=X.map(r=>r.pre?r.pre(g,ctx.me):null);const loss=root.map(m=>{g.move(mv(m));let v=0;X.forEach((r,i)=>{v=Math.max(v,+r.test(g,ctx.me,pres[i])||0)});g.undo();return v});const mn=Math.min(...loss),keep=root.filter((m,i)=>loss[i]===mn);excluded+=root.length-keep.length;root=keep}
  let bm=null,a=-Infinity;
  for(const m of root){if(m.promotion)ctx.pro[m.color]++;g.move(mv(m));const v=-nm(g,depth-1,-Infinity,-a,1,0);g.undo();if(m.promotion)ctx.pro[m.color]--;if(!bm||v>a){a=v;bm=m}}
  if(!bm)return null;
  const side=g.turn()==="w"?1:-1;if(bm.promotion)ctx.pro[bm.color]++;g.move(mv(bm));const ev=evaluate(g,ctx);g.undo();if(bm.promotion)ctx.pro[bm.color]--;
  return {move:mv(bm),san:bm.san,score:a,mate:Math.abs(a)>MATE/2,parts:ev.parts.map(p=>({name:p.name,v:p.v*side})),nodes,excluded};
}
const reset=()=>{DEF.forEach(d=>{const r=RULES.find(x=>x.id===d.id);if(!r)return;if(d.on!==undefined)r.on=d.on;if(d.weight!==undefined)r.weight=d.weight;if(d.vals)Object.assign(r.vals,d.vals);if(d.depth!==undefined)r.depth=d.depth;r.phase=d.phase});Object.assign(PH,DPH);save()};
window.RuleEngine={rules:RULES,ph:PH,phaseOf,save,reset,best};
})();

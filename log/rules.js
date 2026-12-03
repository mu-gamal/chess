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
  {id:"material",name:"Material: value of each piece type",tier:"Eval",star:true,weight:100,on:true,always:true,vals:MAT,
    fn:g=>{let s=0;g.board().forEach(row=>row.forEach(p=>{if(p)s+=(p.color==="w"?1:-1)*MAT[p.type]}));return s}},
  {id:"mobility",name:"Piece activity: knights, bishops, rooks and queens",tier:"Eval",star:true,weight:10,on:true,always:true,
    // Squares each piece can go to or capture on (blocked by pieces, not by pins), minus squares held by its own pieces. Mine minus the opponent's.
    fn:(g,ctx)=>{const {B,P}=analysis(g,ctx);let s=0;
      for(const p of P){if(p.type==="p"||p.type==="k")continue;let n=0;
        for(const q of p.cov){const t=B[q>>3][q&7];if(!t||t.color!==p.color)n++}
        s+=sg(p.color)*n}
      return s}},
  {id:"search",name:"Search: how many half-moves ahead to look",info:"Each half-move is one move by one side. Even depths end on the opponent's reply and are more accurate; odd depths end on my own move and are optimistic. Cost grows several times per extra half-move",tier:"Search",fixed:true,depth:3},
  {id:"mate",name:"Mate by checks: play a forced mate, never allow one",tier:1,on:false,kind:"exclude",depth:10,
    note:"A mating net with a quiet move (not a check) is not seen",
    // Exclusion part (after my move, the opponent to move): 1 when he has a forced mate by checks.
    test(g){return mateBy(g,this.depth,new Map())?1:0}},
  {id:"fork",name:"Fork: one move attacks two pieces and wins material (both sides)",tier:2,weight:100,on:false,
    // For every piece and every square it can go to (piece geometry, pins ignored): the enemy pieces it would attack from there.
    // A target counts when it is unprotected (gain = its value) or worth more than the attacker (gain = the difference); the king counts as a check.
    // The landing square must be safe: not attacked, or attacked only by pieces not cheaper than the attacker while I defend it.
    // Gain = the second best target (the opponent saves the best one), or the best target when it is a check. Side to move counts in full, the other side half (a threat only).
    fn:(g,ctx)=>{const {B,P}=analysis(g,ctx),A={w:new Array(64).fill(0),b:new Array(64).fill(0)},M={w:new Array(64).fill(99),b:new Array(64).fill(99)};
      for(const p of P)for(const q of p.cov){A[p.color][q]++;if(FV[p.type]<M[p.color][q])M[p.color][q]=FV[p.type]}
      const best={w:0,b:0};
      for(const p of P){const c=p.color,e=opp(c),v=FV[p.type],D=[];
        if(p.type==="p"){const d=fwd(c),r1=p.r+d;
          if(r1>=0&&r1<8&&!B[r1][p.f]){D.push(r1*8+p.f);const r2=p.r+2*d;if(p.r===(c==="w"?6:1)&&!B[r2][p.f])D.push(r2*8+p.f)}
          for(const q of p.cov){const t=B[q>>3][q&7];if(t&&t.color===e&&t.type!=="k")D.push(q)}}
        else for(const q of p.cov){const t=B[q>>3][q&7];if(t&&(t.color===c||t.type==="k"))continue;if(p.type==="k"&&A[e][q])continue;D.push(q)}
        for(const d of D){const dr=d>>3,df=d&7;
          if(p.type!=="k"&&A[e][d]){const own=A[c][d]-(p.type!=="p"&&p.cov.includes(d)?1:0);if(M[e][d]<v||own<=0)continue}
          const o=B[p.r][p.f],keep=B[dr][df];B[p.r][p.f]=null;B[dr][df]=o;const cov=covers(B,dr,df,p);B[dr][df]=keep;B[p.r][p.f]=o;
          let chk=false;const gs=[];
          for(const q of cov){if(q===d)continue;const t=B[q>>3][q&7];if(!t||t.color!==e)continue;if(t.type==="k"){chk=true;continue}
            const gn=A[e][q]===0?FV[t.type]:FV[t.type]-v;if(gn>0)gs.push(gn)}
          gs.sort((x,y)=>y-x);const gn=chk?(gs[0]||0):(gs[1]||0);if(gn>best[c])best[c]=gn}}
      const s=g.turn();return sg(s)*best[s]+sg(opp(s))*best[opp(s)]/2}},
  {id:"king_safety",name:"King safety: pieces aiming at each king, minus its defenders",tier:2,weight:30,on:false,
    // King zone = the king square and the 8 squares around it. Attackers = enemy knights, bishops, rooks and queens covering a zone square;
    // defenders = my knights, bishops, rooks and queens covering a zone square. Danger = attackers minus defenders (never below 0).
    fn:(g,ctx)=>{const {B,P}=analysis(g,ctx),Z={w:new Set(),b:new Set()};
      for(const p of P)if(p.type==="k")for(let dr=-1;dr<=1;dr++)for(let df=-1;df<=1;df++){const r=p.r+dr,f=p.f+df;if(r>=0&&r<8&&f>=0&&f<8)Z[p.color].add(r*8+f)}
      const n={w:{a:0,d:0},b:{a:0,d:0}};
      for(const p of P){if(p.type==="p"||p.type==="k")continue;const e=opp(p.color);
        if(p.cov.some(q=>Z[e].has(q)))n[e].a++;
        if(p.cov.some(q=>Z[p.color].has(q)))n[p.color].d++}
      const dg=c=>Math.max(0,n[c].a-n[c].d);return dg("b")-dg("w")}},
  {id:"king_stay",name:"King: stays put and behind its own pawn while the enemy queen is on",tier:2,weight:10,on:false,
    // Per side, only while the enemy queen is on the board: +2 when one of my pawns stands in front of my king on its file,
    // -1 for every king move in the game (castling and moves out of check are free). So the king moves only to reach a closed file.
    fn:(g,ctx)=>{const {B}=analysis(g,ctx),Q={w:false,b:false},K={};
      for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=B[r][f];if(!p)continue;if(p.type==="q")Q[p.color]=true;if(p.type==="k")K[p.color]=[r,f]}
      const mv={w:0,b:0};for(const m of g.history())if(m.piece==="k"&&!m.ck&&Math.abs(m.from.charCodeAt(0)-m.to.charCodeAt(0))!==2)mv[m.color]++;
      const side=c=>{if(!Q[opp(c)]||!K[c])return 0;const [r,f]=K[c],d=fwd(c);let cov=0;
        for(let x=r+d;x>=0&&x<8;x+=d){const p=B[x][f];if(p&&p.type==="p"&&p.color===c){cov=1;break}}
        return 2*cov-mv[c]};
      return side("w")-side("b")}},
  {id:"eg_squeeze",name:"Squeeze the enemy king when ahead",tier:2,weight:20,on:false,phase:"end",
    // When ahead, fewer legal king moves for the opponent is better.
    fn:g=>{const [L]=leader(g);if(!L)return 0;const k=movesOf(g,opp(L),{piece:"k"});return L==="w"?-k:k}},
  {id:"eg_passed",name:"Passed pawns must be pushed (the closest one first)",tier:2,weight:100,on:false,phase:"end",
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

const MATE=1e6,QD=4,EXT_PLIES=6,EXT_NODES=5000;
// Phase: endgame when the pieces on the board (kings and pawns included) are at most PH.end, else general only.
const phaseOf=g=>{let n=0;for(const row of g.board())for(const p of row)if(p)n++;return n<=PH.end?"end":"all"};
const act=(r,ctx)=>r.on&&(r.phase==="all"||r.phase===ctx.ph);
let PROF=null; // per-rule time (ms) of the move being searched
const evaluate=(g,ctx)=>{ctx.an=null;let s=0;const parts=[];for(const r of RULES){if(r.fixed||r.kind||!act(r,ctx))continue;const t0=PROF?performance.now():0;const v=r.fn(g,ctx)*r.weight;if(PROF)PROF[r.id]=(PROF[r.id]||0)+performance.now()-t0;s+=v;parts.push({name:r.name,v,id:r.id})}
  for(const r of RULES)if(r.kind==="scale"&&act(r,ctx)&&r.test(g)){const v=s*(r.factor-1);s+=v;parts.push({name:r.name,v})}
  return {s,parts}};
const pri=m=>(m.captured?V[m.captured]*10-V[m.piece]:-100)+(m.promotion?90:0);
const ord=ms=>ms.sort((a,b)=>pri(b)-pri(a));
const mv=m=>({from:m.from,to:m.to,promotion:m.promotion});
const chk=g=>g.inCheck?g.inCheck():g.isCheck();

// Forced mate by checks: a move of the side to move after which every reply loses to more checks, ending in mate within rem half-moves.
// Only checking moves for the attacker; every legal reply for the defender. Positions already solved are remembered (T).
const MK=(g,m)=>g.make?g.make(m):g.move(mv(m)),UM=g=>g.unmake?g.unmake():g.undo();
function mateBy(g,rem,T){if(rem<1)return null;const key=g.key?g.key()+":"+rem:null;if(key&&T.has(key))return T.get(key);
  let found=null;
  for(const m of g.moves({verbose:true})){MK(g,m);
    if(chk(g)){const rs=g.moves({verbose:true});
      if(!rs.length)found=m;
      else if(rem>=3){let all=true;for(const r of rs){MK(g,r);const x=mateBy(g,rem-2,T);UM(g);if(!x){all=false;break}}if(all)found=m}}
    UM(g);if(found)break}
  if(key)T.set(key,found);return found}
function best(g0,depth){
  // The search runs on the fast board (same rules and move order as chess.js); SAN comes from the real game.
  const g=self.FastBoard?self.FastBoard.from(g0):g0,sanOf=m=>{const x=g0.moves({verbose:true}).find(y=>y.from===m.from&&y.to===m.to&&(y.promotion||"")===(m.promotion||""));return x?x.san:m.san};
  PROF={};const T0=performance.now(),done=(o,stage)=>{o.stage=stage;PROF.total=performance.now()-T0;o.times=PROF;PROF=null;return o};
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
  let root=ord(g.moves({verbose:true})),excluded=0;
  // Exclusion stage (root only): drop moves an active exclude rule rejects; if every move is rejected, keep the ones with the least damage.
  // Mate by checks (attack): play the shortest forced mate by checks I have.
  {const MR=RULES.find(r=>r.id==="mate"&&act(r,ctx));if(MR){const t0=performance.now();let m=null;const T=new Map();for(let d=1;d<=MR.depth&&!m;d+=2)m=mateBy(g,d,T);PROF.mate=performance.now()-t0;
    if(m)return done({move:mv(m),san:sanOf(m),score:MATE,mate:true,parts:[],nodes:0,excluded:0},"mate")}}
  const X=RULES.filter(r=>r.kind==="exclude"&&act(r,ctx));
  if(X.length){const pres=X.map(r=>r.pre?r.pre(g,ctx.me):null);const loss=root.map(m=>{g.move(mv(m));let v=0;X.forEach((r,i)=>{const t0=performance.now();v=Math.max(v,+r.test(g,ctx.me,pres[i])||0);PROF[r.id]=(PROF[r.id]||0)+performance.now()-t0});g.undo();return v});const mn=Math.min(...loss),keep=root.filter((m,i)=>loss[i]===mn);excluded+=root.length-keep.length;root=keep}
  let bm=null,a=-Infinity;
  for(const m of root){if(m.promotion)ctx.pro[m.color]++;g.move(mv(m));const v=-nm(g,depth-1,-Infinity,-a,1,0);g.undo();if(m.promotion)ctx.pro[m.color]--;if(!bm||v>a){a=v;bm=m}}
  if(!bm){PROF=null;return null}
  const side=g.turn()==="w"?1:-1;if(bm.promotion)ctx.pro[bm.color]++;g.move(mv(bm));const ev=evaluate(g,ctx);g.undo();if(bm.promotion)ctx.pro[bm.color]--;
  return done({move:mv(bm),san:sanOf(bm),score:a,mate:Math.abs(a)>MATE/2,parts:ev.parts.map(p=>({name:p.name,id:p.id,v:p.v*side})),nodes,excluded},"eval");
}
const reset=()=>{DEF.forEach(d=>{const r=RULES.find(x=>x.id===d.id);if(!r)return;if(d.on!==undefined)r.on=d.on;if(d.weight!==undefined)r.weight=d.weight;if(d.vals)Object.assign(r.vals,d.vals);if(d.depth!==undefined)r.depth=d.depth;r.phase=d.phase});Object.assign(PH,DPH);save()};
window.RuleEngine={rules:RULES,ph:PH,phaseOf,save,reset,best};
})();

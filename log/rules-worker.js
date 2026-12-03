// Runs the rules engine off the page thread so the board and eval bar stay responsive.
self.window=self;
importScripts("lib/chess.min.js","board.js"+self.location.search,"rules.js"+self.location.search);
onmessage=e=>{
  const {id,startFen,sans,depth,cfg,ph}=e.data,R=self.RuleEngine.rules;if(ph)Object.assign(self.RuleEngine.ph,ph);
  cfg.forEach(c=>{const r=R.find(x=>x.id===c.id);if(r){r.on=c.on;if(c.weight!=null)r.weight=c.weight;if(c.vals&&r.vals)Object.assign(r.vals,c.vals);if(c.depth!=null)r.depth=c.depth;if(c.phase)r.phase=c.phase}});
  let r=null;
  try{const g=new self.ChessLib.Chess(startFen);sans.forEach(s=>g.move(s));r=self.RuleEngine.best(g,depth)}catch(err){}
  postMessage({id,r});
};

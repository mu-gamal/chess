import {useEffect,useRef} from "react";
import mountPlay from "../play/play.js";

// Play and Engine share the same board code; engine switches on the rules-engine matches.
export default function PlayTab({t,on,storeKey,engine=false}){
  const mounted=useRef(false);
  useEffect(()=>{if(mounted.current)return;mounted.current=true;mountPlay(t,storeKey,engine)},[]);
  return <div className={"tabpane"+(on?" on":"")} data-t={t}><div className="play" id={t}></div></div>;
}

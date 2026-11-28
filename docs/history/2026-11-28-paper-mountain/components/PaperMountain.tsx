import React from 'react';
import {coverArt,geometry,type Box} from '../geometry';
type Props = {src:string; width:number; height:number; foldProgress:number; focus?:readonly [number,number]; shade?:number; sourceRect?:Box; topMask?:string; saturation?:number};
const panels=6;
export const foldSpan=(width:number,p:number)=>width*Math.cos(Math.min(1,Math.max(0,p))*75*Math.PI/180);
export function PaperMountain({src,width,height,foldProgress,focus=[.5,.5],shade=0,sourceRect,topMask,saturation=1}:Props) {
  const p=Math.min(1,Math.max(0,foldProgress));
  const angle=p*75, rad=angle*Math.PI/180, step=width/panels;
  const footprint=foldSpan(width,p), begin=(width-footprint)/2, segment=footprint/panels;
  const art=sourceRect ? {x:-sourceRect.x*width/sourceRect.w,y:-sourceRect.y*height/sourceRect.h,
    w:geometry.original.width*width/sourceRect.w,h:geometry.original.height*height/sourceRect.h} : coverArt(width,height,focus);
  const artStyle:React.CSSProperties={position:'absolute',left:0,top:0,width,height,backgroundImage:'url("'+src+'")',backgroundSize:art.w+'px '+art.h+'px',backgroundPosition:art.x+'px '+art.y+'px',backgroundRepeat:'no-repeat',filter:saturation===1?undefined:'saturate('+saturation+')',maskImage:topMask};
  // Flat artwork and all six folds share the exact same source rectangle.
  if(p<0.00001)return <div style={{position:'relative',width,height,background:topMask?'#f7f5ee':undefined,overflow:'hidden'}}><div style={artStyle}/>{shade>0&&<div style={{position:'absolute',inset:0,background:'black',opacity:shade}}/>}</div>;
  return <div style={{position:'relative',width,height,perspective:1200,perspectiveOrigin:'50% 50%'}}>
    <div style={{position:'absolute',inset:0,transformStyle:'preserve-3d'}}>
      {Array.from({length:panels},(_,i)=>{
        const odd=i%2===1;
        const z=odd?-step*Math.sin(rad):0;
        // The endpoint of one plane is the exact start point of the next.
        return <div key={i} style={{position:'absolute',left:begin+i*segment,top:0,width:step+(i<panels-1?.34:0),height,transformOrigin:'0 50%',transform:'translateZ('+z+'px) rotateY('+(odd?-angle:angle)+'deg)',overflow:'hidden',backfaceVisibility:'hidden',background:'#f7f5ee'}}>
          <div style={{...artStyle,left:-i*step}}/>
          <div style={{position:'absolute',inset:0,background:odd?'linear-gradient(90deg,#091d36,transparent)':'linear-gradient(90deg,transparent,#fff8e7)',opacity:p*(odd?.28:.18)}}/>
          {shade>0&&<div style={{position:'absolute',inset:0,background:'black',opacity:shade}}/>}
        </div>;
      })}
    </div>
  </div>;
}

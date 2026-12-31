export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function read(p,pinchAt){
  const size=dist(p[0],p[9])||1;
  const up=[8,12,16,20].map(t=>dist(p[0],p[t])>dist(p[0],p[t-2])*1.15);
  const n=up.filter(Boolean).length, spread=dist(p[4],p[8])/size;
  const name=n===0?'fist':spread<pinchAt?'pinch':n===4?'open':up[0]&&n===1?'point':up[0]&&up[1]&&n===2?'two':'hand';
  const palm={x:(p[0].x+p[5].x+p[17].x)/3,y:(p[0].y+p[5].y+p[17].y)/3};
  return {p,size,spread,name,palm,roll:Math.atan2(p[9].x-p[0].x,p[0].y-p[9].y),
    yaw:(p[5].z-p[17].z)*4};
}

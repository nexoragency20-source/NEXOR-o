const KEY='nexor-signs';
export const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||[]}catch{return []}};
export const store=v=>localStorage.setItem(KEY,JSON.stringify(v));
// One frame: both hands (screen left first), shape and position relative to the first wrist.
export function frame(hands){
  const h=[...hands].sort((a,b)=>a.p[0].x-b.p[0].x), o=h[0];
  return [0,1].flatMap(i=>{const c=h[i];
    if(!c)return Array(44).fill(0);
    return [...c.p.flatMap(q=>[(q.x-c.p[0].x)/c.size,(q.y-c.p[0].y)/c.size]),
      (c.p[0].x-o.p[0].x)/o.size,(c.p[0].y-o.p[0].y)/o.size]});
}
// Adds wrist travel over time, so motion counts and not only hand shape.
export function sequence(samples){
  const s=samples[0];
  return samples.map(f=>[...f.v,(f.x-s.x)/s.size,(f.y-s.y)/s.size]);
}
export function dtw(a,b){
  let prev=[0,...b.map(()=>Infinity)];
  for(const x of a){const cur=[Infinity];
    b.forEach((y,j)=>{const d=Math.sqrt(x.reduce((s,v,k)=>s+(v-y[k])**2,0)/x.length);
      cur.push(d+Math.min(prev[j],prev[j+1],cur[j]))});
    prev=cur}
  return prev[b.length]/Math.max(a.length,b.length);
}

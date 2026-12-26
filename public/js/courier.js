// Optional local time trials. The regular save, server runs and rankings are independent.
export const routes = [
 ['码头早班','裁缝把老獭的帽子装错了袋。开船以前跑一趟吧。',['crab','otter','crab'],'老獭：帽子大了一圈，正好给胡子留个位置。'],
 ['巡岛晚报','把城堡开门的消息带给三座岛上的朋友。',['frog','hen','worm','otter'],'书虫：今天的报纸我先借走，明天还你一张纸船。'],
 ['风雪接力','从灯塔带一阵暖风，穿过竹林送到雪山。',['hub','flute','snow','hub'],'企鹅：收到风了。我把它冻在一只小瓶里，留到夏天。'],
 ['四方夜航','带上四座岛的灯色，给云鲸带路。',['stove','glow','snow','flute','hub'],'云鲸：你跑过的路线，从天上看，像一封还没折好的信。']
];
export function makeCourier(near,far,mem,notify){
 const stops=new Map([...near,...far].map(p=>[p.id,p]));
 const best=i=>Number(mem.get('courier.v1.'+i))||0;
 let active=null;
 function begin(i){
  if(!routes[i])return;
  active={i,k:0,time:0,points:routes[i][2].map(id=>stops.get(id))};
 }
 function tick(dt,p,chapter2){
  const r=active;if(!r)return;
  if((r.i>=2)!==chapter2){active=null;return}
  const a=r.points[r.k];
  if(r.k)r.time+=dt;
  if(Math.hypot(p.x-a.x,p.z-a.z)>3||Math.abs(p.y-a.y)>3.3)return;
  if(++r.k===r.points.length){
   const t=+r.time.toFixed(2),pb=best(r.i);
   if(!pb||pb>t)mem.set('courier.v1.'+r.i,t);
   active=null;notify('送达！'+t.toFixed(2)+' 秒 · 任务页有一封回信');return;
  }
  notify(r.k===1?'出发！开始计时':'交接完成 · 下一站 '+r.points[r.k].name);
 }
 function aim(){
  if(!active)return null;
  const {k,time,points,i}=active,at=points[k];
  return {at,text:(k?'第 '+k+' 棒':'起点')+' · '+at.name,tip:routes[i][0]+'　'+(k?time.toFixed(1)+' 秒':'进入起点 3 米内开始计时')};
 }
 return {tick,begin,aim,best,stop(){active=null},get running(){return active!==null},place:id=>stops.get(id).name};
}
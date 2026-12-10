export const events=[
 {start:27,end:31,type:'缺测',source:'规则标记',reason:'连续5个时间点没有观测值。L1保留缺失状态，L2可查看补齐示意。'},
 {start:45,end:45,type:'尖峰',source:'模型检测示例',reason:'孤立突变点。异常标签为演示预设，重建示意仅替换该点。'},
 {start:52,end:57,type:'台阶',source:'模型检测示例',reason:'短时基线偏移。异常区间为演示预设，重建示意保留其他位置的原始观测。'},
 {start:74,end:74,type:'无效值',source:'规则标记',reason:'观测值为示例无效标记99999。原始视图在上界标记，L1标为空缺。'}
];
export const samples=Array.from({length:120},(_,i)=>{
 const reference=Math.sin(i*.17)*.28+Math.cos(i*.39)*.08+1.4*Math.exp(-(((i-98)/8)**2));
 let raw=reference+Math.sin(i*4.37)*.06;
 if(i>=27&&i<=31)raw=null;
 if(i===74)raw=99999;
 if(i===45)raw+=4.8;
 if(i>=52&&i<=57)raw+=3.1;
 return Object.freeze({i,raw,estimate:reference,event:events.find(e=>i>=e.start&&i<=e.end)??null});
});
export function timeAt(i){return '08:'+String(Math.floor(i/60)).padStart(2,'0')+':'+String(i%60).padStart(2,'0');}
export function rowsFor(stage='raw',reconstruct=false){
 return samples.map(s=>{
  const rule=s.raw===null||s.raw===99999;
  const flagged=stage==='raw'?false:stage==='l1'?rule:!!s.event;
  const l1=rule?null:s.raw;
  const replaced=stage==='l2'&&reconstruct&&!!s.event;
  const value=stage==='raw'?s.raw:replaced?s.estimate:l1;
  const status=stage==='raw'?'未处理':flagged?s.event.type:'未标记异常';
  return {...s,time:timeAt(s.i),value,flagged,replaced,status};
 });
}
export function eventsFor(stage){return stage==='raw'?[]:events.filter(e=>stage==='l2'||e.source==='规则标记');}
export function exportCSV(stage,reconstruct){
 const lines=['time,stage,raw_value,output_value,quality_label,replaced,source'];
 rowsFor(stage,reconstruct).forEach(r=>lines.push([r.time,stage,r.raw??'',r.value===null?'':r.value.toFixed(4),r.status,r.replaced?1:0,'demo'].join(',')));
 return '\ufeff'+lines.join('\r\n');
}

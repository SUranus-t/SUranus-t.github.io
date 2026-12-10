(()=>{
const events=[
 {start:27,end:31,type:'缺测',source:'规则标记',reason:'连续5个时间点没有观测值。L1保留缺失状态，L2可查看补齐示意。'},
 {start:45,end:45,type:'尖峰',source:'模型检测示例',reason:'孤立突变点。异常标签为演示预设，重建示意仅替换该点。'},
 {start:52,end:57,type:'台阶',source:'模型检测示例',reason:'短时基线偏移。异常区间为演示预设，重建示意保留其他位置的原始观测。'},
 {start:74,end:74,type:'无效值',source:'规则标记',reason:'观测值为示例无效标记99999。原始视图在上界标记，L1标为空缺。'}
];
const samples=Array.from({length:120},(_,i)=>{
 const reference=Math.sin(i*.17)*.28+Math.cos(i*.39)*.08+1.4*Math.exp(-(((i-98)/8)**2));
 let raw=reference+Math.sin(i*4.37)*.06;
 if(i>=27&&i<=31)raw=null;
 if(i===74)raw=99999;
 if(i===45)raw+=4.8;
 if(i>=52&&i<=57)raw+=3.1;
 return Object.freeze({i,raw,estimate:reference,event:events.find(e=>i>=e.start&&i<=e.end)??null});
});
function timeAt(i){return '08:'+String(Math.floor(i/60)).padStart(2,'0')+':'+String(i%60).padStart(2,'0');}
function rowsFor(stage='raw',reconstruct=false){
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
function eventsFor(stage){return stage==='raw'?[]:events.filter(e=>stage==='l2'||e.source==='规则标记');}
function exportCSV(stage,reconstruct){
 const lines=['time,stage,raw_value,output_value,quality_label,replaced,source'];
 rowsFor(stage,reconstruct).forEach(r=>lines.push([r.time,stage,r.raw??'',r.value===null?'':r.value.toFixed(4),r.status,r.replaced?1:0,'demo'].join(',')));
 return '\ufeff'+lines.join('\r\n');
}

const host=document.querySelector('#data-demo');
let stage='raw',selected=45;
const descriptions={raw:'保留原始观测，不做模型判定。缺测呈现为断点；99999无效值在视图上界标记。',l1:'完成统一时间轴与缺失／无效值标记。尖峰和台阶仍保留原值，方便进一步检测。',l2:'叠加预设的模型异常标签。可选择查看重建示意，原始观测始终保留用于对照。'};
const names={raw:'原始数据',l1:'L1 · 规则处理',l2:'L2 · 模型处理'};
const svg=host.querySelector('svg'),slider=host.querySelector('#demo-point'),toggle=host.querySelector('#demo-rebuild');
const X=i=>60+i/119*780,Y=v=>228-(Math.max(-1,Math.min(6,v))+1)/7*195;
function path(values){let d='',active=false;values.forEach((v,i)=>{if(v===null){active=false;return;}d+=(active?'L':'M')+X(i).toFixed(2)+' '+Y(v).toFixed(2)+' ';active=true;});return d;}
function number(v){return v===null?'缺失':v===99999?'99999（无效标记）':v.toFixed(3);}
function render(){
 const rebuild=stage==='l2'&&toggle.checked,rows=rowsFor(stage,rebuild),r=rows[selected];
 host.querySelectorAll('[data-stage]').forEach(b=>{const active=b.dataset.stage===stage;b.setAttribute('aria-pressed',active);b.classList.toggle('active',active);});
 toggle.disabled=stage!=='l2';host.querySelector('.rebuild-control').classList.toggle('disabled',stage!=='l2');
 host.querySelector('#demo-stage-description').textContent=descriptions[stage];
 host.querySelector('.demo-legend span:last-child').textContent=stage==='raw'?'切换L1/L2查看处理结果':rebuild?'当前结果（含重建示意）':'当前处理结果';
 host.querySelector('#demo-current-stage').textContent=names[stage];
 host.querySelector('#demo-count').textContent=rows.filter(v=>v.flagged).length;
 host.querySelector('#demo-replaced').textContent=rows.filter(v=>v.replaced).length;
 let markup='';
 for(let y=0;y<=6;y+=2)markup+=`<line x1="60" x2="840" y1="${Y(y)}" y2="${Y(y)}" class="demo-gridline"/><text x="43" y="${Y(y)+5}" text-anchor="end" class="demo-axis">${y}</text>`;
 [0,30,60,90,119].forEach(i=>{markup+=`<text x="${X(i)}" y="259" text-anchor="middle" class="demo-axis">${timeAt(i)}</text>`;});
 eventsFor(stage).forEach(e=>markup+=`<rect x="${X(e.start)-6}" y="30" width="${Math.max(12,X(e.end)-X(e.start)+12)}" height="198" rx="4" class="demo-event-area"/>`);
 markup+=`<path d="${path(samples.map(s=>s.raw))}" class="demo-raw-path"/>`;
 if(stage!=='raw')markup+=`<path d="${path(rows.map(v=>v.value))}" class="demo-result-path"/>`;
 rows.filter(v=>v.flagged&&v.raw!==null).forEach(v=>markup+=`<circle cx="${X(v.i)}" cy="${Y(v.value??6)}" r="4" class="demo-mark"/>`);
 markup+=`<line x1="${X(selected)}" x2="${X(selected)}" y1="28" y2="230" class="demo-cursor"/>`;
 if(r.value!==null)markup+=`<circle cx="${X(selected)}" cy="${Y(r.value)}" r="5" class="demo-selected"/>`;
 markup+='<text x="60" y="18" class="demo-axis">相对幅值 · 示例数据</text>';
 svg.innerHTML=markup;
 host.querySelector('#demo-time').textContent=r.time;
 host.querySelector('#demo-raw-value').textContent=number(r.raw);
 host.querySelector('#demo-output-value').textContent=number(r.value);
 host.querySelector('#demo-label').textContent=r.status+(r.replaced?' · 已替换（示意）':'');
 host.querySelector('#demo-reason').textContent=stage==='raw'?'原始数据未进行质量判定。切换L1或L2可查看标记和处理依据。':r.flagged?r.event.reason:'该点在当前层级未被标记异常；保留原始观测。';
 slider.value=selected;
 const list=host.querySelector('#demo-events');list.replaceChildren();
 const ev=eventsFor(stage);
 if(!ev.length){const p=document.createElement('p');p.className='demo-empty';p.textContent='切换L1查看规则标记，切换L2查看完整异常事件示例。';list.append(p);}
 ev.forEach(e=>{const b=document.createElement('button');b.type='button';b.className='demo-event';b.innerHTML=`<span>${e.type}<small>${e.source}</small></span><span>${timeAt(e.start)}${e.end!==e.start?' – '+timeAt(e.end):''}</span>`;b.addEventListener('click',()=>{selected=e.start;render();});list.append(b);});
}
host.querySelectorAll('[data-stage]').forEach(b=>b.addEventListener('click',()=>{stage=b.dataset.stage;render();}));
toggle.addEventListener('change',render);slider.addEventListener('input',()=>{selected=Number(slider.value);render();});
svg.addEventListener('click',e=>{const r=svg.getBoundingClientRect();selected=Math.max(0,Math.min(119,Math.round(((e.clientX-r.left)/r.width*900-60)/780*119)));render();});
host.querySelector('#demo-export').addEventListener('click',()=>{const rebuild=stage==='l2'&&toggle.checked;const url=URL.createObjectURL(new Blob([exportCSV(stage,rebuild)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`地磁分级数据演示_${stage}${rebuild?'_重建示意':''}.csv`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
render();

})();

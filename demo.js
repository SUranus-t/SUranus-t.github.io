import {samples,rowsFor,eventsFor,timeAt,exportCSV} from './demo-model.mjs';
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

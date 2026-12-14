const byId = id => document.getElementById(id);
const versions = {raw:'原始数据',l1:'L1 规则处理',l2:'L2 模型与复核'};
const terms = {wait:'待复核',keep:'保留原值',fix:'已重建'};
const labels = ['station','date','period','axis'];
const tasks = new Map();
let current, view = 'l2', selected = 0, point = 0;
const requested = () => labels.map(id=>byId(id).value).join('_');
const time = index => [current.hour,Math.floor(index/60),index%60].map(value=>String(value).padStart(2,'0')).join(':');
const stamp = event => time(event.start)+(event.end===event.start?'':' – '+time(event.end));
const display = value => value===null?'缺测':value===99999?'99999':value.toFixed(3);
const status = event => `<span class="state ${event.decision}">${terms[event.decision]}</span>`;
const message = text => {byId('notice').textContent=text};

function createTask(){
  const [station,date,hour,axis] = requested().split('_');
  const seed = +station*29 + Number(date.slice(-2))*13 + +hour*7 + 'XYZ'.indexOf(axis)*11;
  const offset = seed%11 - 5;
  const definitions = [
    [23+offset,5,'缺测','规则','连续 5 秒没有观测值。若分析需要连续序列，可补齐这段数据；保留原值则维持空缺。'],
    [45-offset,1,'尖峰','模型示意','该点突然升高，下一秒回到原有水平。若暂时无法排除真实地磁变化，可先保留原值。'],
    [62+offset,6,'台阶','模型示意','波形在短时间内整体抬高。建议结合邻近台站判断变化来源，再决定是否重建。'],
    [87-offset,1,'无效值','规则','原始记录为无效标记 99999，图中按上界显示。L1 将其置空，原始版本始终保留标记。']
  ];
  const events = definitions.map(([start,size,type,source,reason])=>({start,end:start+size-1,type,source,reason,decision:'wait'}));
  const samples = Array.from({length:120},(_,index)=>{
    const estimate = .37*Math.sin(index*.137+seed)+.22*Math.sin(index*.29+seed/5)+.13*Math.cos(index*.53)+1.48*Math.exp(-(((index-102)/7)**2));
    let raw=estimate + .075*Math.sin(index*4.16+seed);
    const event=events.find(item=>item.start<=index && item.end>=index);
    if(event===events[0]) raw=null;
    if(event===events[1]) raw+=4.85;
    if(event===events[2]) raw+=3.24;
    if(event===events[3]) raw=99999;
    return {raw,estimate,event};
  });
  return {id:requested(),station:byId('station').selectedOptions[0].text,date,hour,axis,events,samples,log:['模拟检测完成，标记 4 个事件、13 个时间点。']};
}
function valueFor(sample,layer){
  if(layer==='raw') return sample.raw;
  if(layer==='l2' && sample.event?.decision==='fix') return sample.estimate;
  if(layer==='l2' && sample.event?.decision==='keep') return sample.raw;
  return sample.raw===99999?null:sample.raw;
}
function run(){
  const existing=tasks.has(requested());
  if(!existing) tasks.set(requested(),createTask());
  current=tasks.get(requested());
  byId('pending').checked=false;
  byId('run').textContent='查看检测结果';
  choose(1);
  message(existing?'已恢复这组数据的复核结果。':'模拟检测完成，选中事件可查看原始值与重建建议。');
}
byId('task').onsubmit=event=>{
  event.preventDefault();
  if(requested()!==current.id) run();
  else {view='l2';render()}
  document.querySelector('.grid').scrollIntoView({block:'start'});
};
byId('task').onchange=()=>{
  const changed=requested()!==current.id;
  byId('run').textContent=changed?(tasks.has(requested())?'查看任务':'发起检测'):'查看检测结果';
  message(changed?'条件已变更。提交前，下方仍显示上一次任务的结果。':'');
};
function choose(index){
  selected=index;
  point=current.events[index].start;
  view='l2';
  render();
}
function inspect(){
  const event=current.events[selected];
  const sample=current.samples[event.start];
  byId('position').textContent=`${selected+1} / ${current.events.length}`;
  byId('detail').innerHTML=`<div class="row incident"><h3>${event.type}</h3>${status(event)}</div>
  <p>${stamp(event)}　·　${event.source}标记</p><div class="values"><div><span>原始值${event.end>event.start?'（首点）':''}</span><strong>${display(sample.raw)}</strong></div><div><span>重建建议${event.end>event.start?'（首点）':''}</span><strong>${display(sample.estimate)}</strong></div></div><p>${event.reason}</p>`;
  byId('keep').disabled=event.decision==='keep';
  byId('fix').disabled=event.decision==='fix';
  byId('fix').textContent=event.type==='缺测'?'补齐此段':'重建此段';
  byId('undo').disabled=event.decision==='wait';
}
function decide(action){
  const event=current.events[selected];
  const previous=terms[event.decision];
  event.decision=action;
  current.log.push(`${stamp(event)} ${event.type}：${previous} → ${terms[action]}`);
  view='l2';point=event.start;
  render();
  message(`${event.type} · ${terms[action]}。已更新 L2，原始数据和 L1 保持不变。`);
}
byId('keep').onclick=()=>decide('keep');
byId('fix').onclick=()=>decide('fix');
byId('undo').onclick=()=>decide('wait');
byId('next').onclick=()=>{
  const sequence=current.events.map((event,index)=>(index+selected+1)%current.events.length);
  const next=sequence.find(index=>!byId('pending').checked || current.events[index].decision==='wait');
  if(next!==undefined) choose(next);
};
function list(){
  const count=decision=>current.events.filter(event=>event.decision===decision).length;
  const fixed=current.samples.filter(sample=>sample.event?.decision==='fix').length;
  byId('total').textContent=current.events.length;
  byId('counts').textContent=`待复核 ${count('wait')} · 保留 ${count('keep')} · 重建 ${count('fix')}　｜　L2 已替换 ${fixed} / 120 点`;
  byId('next').disabled=byId('pending').checked && !current.events.some((event,index)=>event.decision==='wait'&&index!==selected);
  const rows=current.events.map((event,index)=>{
    if(byId('pending').checked && event.decision!=='wait') return '';
    return `<button class="event" data-index="${index}" aria-pressed="${index===selected}"><b>${event.type}</b><span>${stamp(event)}</span><span>${event.end-event.start+1} 点</span><span>${event.source}</span>${status(event)}<i>›</i></button>`;
  }).join('');
  byId('eventRows').innerHTML=rows?`<div class="event head"><span>类型</span><span>观测时间</span><span>影响范围</span><span>标记来源</span><span>复核状态</span></div>`+rows:'<p>本次任务已全部复核，可导出 L2 数据。</p>';
}
byId('pending').onchange=list;
byId('eventRows').onclick=event=>{
  const target=event.target.closest('button');
  if(!target)return;
  choose(+target.dataset.index);
  document.querySelector('.grid').scrollIntoView({block:'start'});
};
const chart=byId('plot');
function draw(){
  if(!chart.clientWidth)return;
  const width=chart.clientWidth,height=chart.clientHeight;
  const xpos=index=>25+index*(width-42)/119;
  const ypos=value=>17+(5.8-Math.min(value,5.8))*(height-54)/6.8;
  const parts=[`<svg role="img" aria-label="${versions[view]}，${time(point)} 取值 ${display(valueFor(current.samples[point],view))}" viewBox="0 0 ${width} ${height}" font-size="11" fill="#637b81">`];
  for(const tick of [-1,0,1,2,3,4,5]){
    parts.push(`<path d="M25 ${ypos(tick)} H${width-16}" stroke="${tick===0?'#bfd1d2':'#e7eeee'}"/><text x="3" y="${ypos(tick)+4}">${tick}</text>`);
  }
  for(const tick of (width<510?[0,60,119]:[0,30,60,90,119])){
    parts.push(`<text x="${xpos(tick)}" y="${height-9}" text-anchor="${tick===0?'start':tick===119?'end':'middle'}">${time(tick)}</text>`);
  }
  current.events.forEach((event,index)=>{
    if(view==='raw'||(view==='l1'&&event.source!=='规则'))return;
    const color=view==='l1'||event.decision==='wait'?'#f1ad38':event.decision==='fix'?'#00987a':'#7694ac';
    parts.push(`<rect x="${xpos(event.start)-5}" y="10" width="${xpos(event.end)-xpos(event.start)+10}" height="${height-46}" rx="3" fill="${color}" fill-opacity=".18" stroke="${index===selected?color:'none'}"/>`);
  });
  function curve(layer){
    let move=true,line='';
    current.samples.forEach((sample,index)=>{
      const value=valueFor(sample,layer);
      if(value===null){move=true;return}
      line+=`${move?'M':'L'}${xpos(index).toFixed(2)} ${ypos(value).toFixed(2)}`;
      move=false;
    });
    return line;
  }
  parts.push(`<path d="${curve('raw')}" fill="none" stroke="#d46d32" stroke-width="2" stroke-dasharray="${view==='raw'?'none':'5 3'}"/>`);
  if(view!=='raw')parts.push(`<path d="${curve(view)}" fill="none" stroke="#008575" stroke-width="2.1" stroke-linejoin="round"/>`);
  const sample=current.samples[point],value=valueFor(sample,view);
  parts.push(`<path d="M${xpos(point)} 7V${height-33}" stroke="#274e57" stroke-dasharray="3 4"/>`);
  if(value!==null)parts.push(`<circle cx="${xpos(point)}" cy="${ypos(value)}" r="4.5" fill="${view==='raw'?'#d46d32':'#008575'}" stroke="white" stroke-width="1.5"/>`);
  chart.innerHTML=parts.join('')+'</svg>';
  byId('pointer').value=point;
  byId('reading').textContent=`${time(point)}　原始 ${display(sample.raw)}${view==='raw'?'':`　${view.toUpperCase()} ${display(value)}`}`;
}
function probe(index){
  point=index;
  const match=current.events.findIndex(event=>event.start<=index && index<=event.end);
  if(match!==-1 && match!==selected){selected=match;inspect();list()}
  draw();
}
chart.onclick=event=>probe(Math.max(0,Math.min(119,Math.round((event.clientX-chart.getBoundingClientRect().left-25)*119/(chart.clientWidth-42)))));
byId('pointer').oninput=event=>probe(+event.target.value);
new ResizeObserver(draw).observe(chart);
function render(){
  byId('context').textContent=`${current.station} / ${current.date} ${time(0)}–${time(119)} / ${current.axis} 分量`;
  document.querySelectorAll('[data-view]').forEach(button=>button.setAttribute('aria-pressed',button.dataset.view===view));
  byId('explain').textContent={raw:'保留原始记录。空白表示缺测，无效标记 99999 显示在上界。',l1:'缺测和无效值置空，其他观测保留。复核仅改变 L2。',l2:'点击波形或拖动滑块查值。复核仅更新 L2。'}[view];
  byId('layerKey').hidden=byId('bandKey').hidden=view==='raw';
  byId('layerKey').textContent=versions[view];
  byId('bandKey').textContent=view==='l1'?'规则标记':'待复核区间';
  draw();inspect();list();
}
document.querySelectorAll('[data-view]').forEach(button=>button.onclick=()=>{view=button.dataset.view;render()});
function modal(title,html){
  byId('modalTitle').textContent=title;
  byId('modalContent').innerHTML=html;
  byId('modal').showModal();
}
byId('close').onclick=()=>byId('modal').close();
byId('history').onclick=()=>modal('本次任务的操作记录',`<p>${byId('context').textContent}</p><ol>${current.log.map(item=>`<li>${item}</li>`).join('')}</ol><p>记录按操作顺序排列，刷新页面后重置。</p>`);
byId('export').onclick=()=>{
  modal('导出数据',`<p>${byId('context').textContent}</p><select id="output" aria-label="导出版本">${Object.entries(versions).map(([key,name])=>`<option value="${key}">${name}</option>`).join('')}</select><p id="exportNote"></p><div class="actions"><button id="download" class="primary">下载 CSV</button></div>`);
  const output=byId('output');
  output.value=view;
  output.onchange=()=>{
    const waiting=current.events.filter(event=>event.decision==='wait').length;
    byId('exportNote').textContent={raw:'导出 120 个原始时间点，保留无效标记，缺测留空。',l1:'导出规则处理结果和原始记录，缺测与无效值留空。',l2:`含原始值、处理值、异常来源、复核状态与替换标记。${waiting?`尚有 ${waiting} 个事件待复核，将保留待复核标记，不自动重建。`:'全部事件已复核。'}`}[output.value]+' 数据均为模拟示例。';
  };
  output.onchange();
  byId('download').onclick=()=>{
    const layer=output.value;
    const columns=['日期','时间(北京时间)','台站','分量','版本','原始值','输出值','质量标签','来源','复核状态','已替换','数据性质'];
    const rows=current.samples.map((sample,index)=>{
      const event=layer==='raw'||(layer==='l1'&&sample.event?.source!=='规则')?null:sample.event;
      const value=valueFor(sample,layer);
      return [current.date,time(index),current.station,current.axis,layer,sample.raw??'',value??'',event?.type??(layer==='raw'?'未处理':'未标记异常'),event?.source??'',layer==='l2'&&event?terms[event.decision]:'',Number(layer==='l2'&&event?.decision==='fix'),'合成示例'].join(',');
    });
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob(['\ufeff'+[columns.join(','),...rows].join('\r\n')],{type:'text/csv;charset=utf-8'}));
    link.download=`magtrace_demo_${current.id}_${layer}.csv`;link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    current.log.push(`导出 ${versions[layer]} CSV`);
    byId('modal').close();
  };
};
run();message('');
function route(){
  const reading=location.hash==='#case';
  byId('work').hidden=reading;
  byId('case').hidden=!reading;
  document.querySelectorAll('nav a').forEach(link=>{
    if(link.hash===(reading?'#case':'#work')) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  document.title=reading?'子午工程 · 产品设计案例 | 王天硕':'磁序 · 地磁数据复核工作台 | 王天硕';
  window.scrollTo(0,0);
  if(!reading) draw();
}
window.addEventListener('hashchange',route);
route();

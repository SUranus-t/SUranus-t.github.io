const stories = [
  {
    source:'GitHub', date:'2025-05-19', title:'Copilot 编码智能体开放预览',
    link:'https://github.blog/changelog/2025-05-19-github-copilot-coding-agent-in-public-preview/',
    material:'开发者可以把 Issue 分配给 Copilot。它会在由 GitHub Actions 提供的云端环境里查看代码、修改文件并运行检查，随后发起拉取请求，邀请开发者审查。开发者也可以在拉取请求中留言，要求继续修改。',
    brief:'开发者可把 Issue 交给 Copilot，它在后台修改代码并提交拉取请求，交由开发者审查。',
    guard:'保留“由开发者审查”，避免把提交代码变更误读为自动合并。'
  },
  {
    source:'Anthropic', date:'2024-11-25', title:'Anthropic 开源模型上下文协议 MCP',
    link:'https://www.anthropic.com/news/model-context-protocol',
    material:'AI 助手需要从内容库、业务工具和开发环境中获取信息。以往每接入一个数据源，开发者往往都要单独实现对接。Anthropic 发布并开源 MCP，希望通过统一的协议简化 AI 应用与这些系统的连接。',
    brief:'Anthropic 开源 MCP，为 AI 助手连接外部数据和工具提供统一协议，减少重复对接。',
    guard:'保留“协议”这一概念，避免把连接方式误写成新模型或已经接通的数据源。'
  },
  {
    source:'Google', date:'2024-09-11', title:'NotebookLM 推出音频概览',
    link:'https://blog.google/innovation-and-ai/products/notebooklm-audio-overviews/',
    material:'Google 在 NotebookLM 中推出实验性音频概览。用户可以把提供的资料转成两位 AI 主持人的对谈，也可以下载音频。公告同时指出，大型笔记本可能需要几分钟才能生成音频，生成的讲解有时会出现不准确之处。',
    brief:'NotebookLM 可将用户资料转为双人 AI 对谈音频，支持下载。发布时 Google 提醒，讲解可能有误。',
    guard:'保留准确性限制，避免让读者误以为生成的内容已经核实。'
  }
];
const storyList=document.querySelector('#stories');
const sheet=document.querySelector('#sheet');
const statusLine=document.querySelector('#copy-status');
const switchButtons=document.querySelectorAll('[data-mode]');
let selected=0;
let mode='brief';
function render(){
  const story=stories[selected];
  statusLine.textContent='';
  Array.from(storyList.children).forEach((button,index)=>button.setAttribute('aria-pressed',index===selected));
  switchButtons.forEach(button=>button.setAttribute('aria-pressed',button.dataset.mode===mode));
  sheet.innerHTML=`
    <div class="mast"><b>AI BRIEF</b><span>样例　0${selected+1} / 03</span></div>
    <h3>${story.title}</h3>
    <p class="source">${story.source}　·　公告发布于 ${story.date}</p>
    ${mode==='compare'?`<div class="material"><strong>公告内容 · 中文转述</strong><p>${story.material}</p></div>`:''}
    <div class="summary"><strong>新闻要点</strong><p>${story.brief}</p></div>
    ${mode==='compare'?`<p class="guard"><b>取舍说明　</b>${story.guard}</p>`:''}
    <div class="bottom"><a href="${story.link}" target="_blank" rel="noopener noreferrer">查看官方原文 ↗</a><button id="copy">复制简报</button></div>`;
  document.querySelector('#copy').onclick=async()=>{
    const content=[story.title,story.brief,story.source+' · '+story.date,story.link].join('\n');
    try{
      await navigator.clipboard.writeText(content);
      if(story===stories[selected])statusLine.textContent='已复制这条简报，含发布时间与原文链接。';
    }catch{
      if(story!==stories[selected])return;
      const fallback=document.createElement('textarea');
      fallback.readOnly=true;
      fallback.value=content;
      fallback.setAttribute('aria-label','可手动复制的简报');
      statusLine.textContent='请手动复制下方已选中的简报。';
      statusLine.append(fallback);
      fallback.focus();
      fallback.select();
    }
  };
}
stories.forEach((story,index)=>{
  const button=document.createElement('button');
  button.innerHTML=`<span>0${index+1}</span><div><small>${story.source}　/　${story.date}</small><b>${story.title}</b></div>`;
  button.onclick=()=>{selected=index;render()};
  storyList.append(button);
});
switchButtons.forEach(button=>button.onclick=()=>{mode=button.dataset.mode;render()});
render();

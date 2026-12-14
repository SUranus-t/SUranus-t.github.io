const scenarios = [
  {
    prompt:'科研人员每天要检查大量地磁波形。我们只能先做一个功能：自动标出可疑片段，或直接重建异常数据。请从产品需求优先级的角度，说明你会先做哪个、为什么，以及什么情况下会改变选择。请区分资料依据和你的推断。',
    checks:['有没有考虑误改真实观测的代价？','有没有解释两个功能的依赖关系，而不只给出排序？','能否说清什么新证据会改变这个判断？']
  },{
    prompt:'地磁波形中有一个尖峰，既可能是设备异常，也可能是真实地磁活动。科研人员想快速处理，又担心改错。请设计一个尽量简短的人工复核流程，说明用户能看到什么、有哪些选择，以及误操作后怎么恢复。',
    checks:['是否能对照原始波形和建议结果？','证据不足时，用户能不能保留原值或暂缓处理？','是否保留修改记录，并允许撤销？']
  },{
    prompt:'我们准备让科研人员试用一个地磁异常复核工具。如何判断它比逐张检查波形更好？请设计一个小规模对照测试，说明样本怎么选、要记录哪些指标，以及怎样判断效率提升是否以质量为代价。没有实测数据时请勿编造结果。',
    checks:['对照组和试用组的任务难度是否可比？','有没有同时观察耗时、漏检和误改？','能否区分计划采集的数据与已经观察到的结果？']
  }
];
const tabs = Array.from(document.querySelectorAll('.tabs button'));
const question = document.querySelector('#question');
const feedback = document.querySelector('#feedback');
const drafts = scenarios.map(item=>item.prompt);
let current = 0;
function showScenario(index){
  current = index;
  tabs.forEach((tab,position)=>tab.setAttribute('aria-pressed',position===index));
  question.value=drafts[index];
  document.querySelector('#criteria').replaceChildren(...scenarios[index].checks.map(text=>{
    const item=document.createElement('li');item.textContent=text;return item;
  }));
  feedback.textContent='';
}
tabs.forEach((tab,index)=>tab.onclick=()=>showScenario(index));
question.oninput=()=>{drafts[current]=question.value;feedback.textContent=''};
document.querySelector('#reset').onclick=()=>{drafts[current]=scenarios[current].prompt;showScenario(current)};
document.querySelector('#copy').onclick=async()=>{
  const prompt=question.value.trim();
  if(!prompt){feedback.textContent='请先输入问题，或还原示例。';question.focus();return}
  try{
    await navigator.clipboard.writeText(prompt);
    feedback.textContent='已复制，请在个人助手中粘贴并发送。';
  }catch{
    question.focus();question.select();
    feedback.textContent='已选中问题，请手动复制后到个人助手中粘贴。';
  }
};
showScenario(0);

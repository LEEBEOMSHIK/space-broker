const Conversation=(()=>{
  const node=id=>document.getElementById(id);
  let queue=[],line=null,age=0,after=null;
  const expression={read:0,scan:0,assess:0,bid:0};
  let cue='',cueTime=0;
  // Time the price gesture to the spoken line, independently of idle motion.
  Object.defineProperty(expression,'bidAge',{get:()=>cue==='bid'?cueTime:undefined});
  function next(){
    if(!line)return;
    if(node('talkText').textContent!==line.text){
      age=line.text.length/38;node('talkText').textContent=line.text;return;
    }
    if(queue.length){display(queue.shift());return}
    line=null;node('talkNext').hidden=true;
    const callback=after;after=null;callback?.();
  }
  function display(entry){
    cue=entry.cue||'';cueTime=0;
    line=entry;age=0;node('talkSpeaker').textContent=entry.name;
    node('talkSpeaker').setAttribute('data-pilot',String(entry.pilot===true));
    node('fieldTalk').setAttribute('data-speaker',entry.pilot?'pilot':'local');
    node('talkRole').textContent=entry.pilot?'우주 정보상':entry.role;
    node('talkCopy').setAttribute('data-line',entry.text);
    node('talkText').textContent='';node('talkNext').hidden=false;
    node('talkNext').focus();
  }
  function say(lines,done){
    node('talkChoices').replaceChildren();queue=lines.slice(1);after=done;display(lines[0]);
  }
  function tick(dt){
    cueTime+=dt;
    const blend=1-Math.exp(-dt*6);
    for(const key of Object.keys(expression)){
      const target=key==='scan'?(cue==='read'?Math.min(1,Math.max(0,(cueTime-.6)/.55)):0):Number(cue===key);
      expression[key]+=(target-expression[key])*blend;
      if(Math.abs(expression[key]-target)<.001)expression[key]=target;
    }
    if(!line)return;
    age+=dt;
    node('talkText').textContent=line.text.slice(0,Math.floor(age*38));
    if(age>=line.text.length/38+Math.max(2,line.text.length*.075))next();
  }
  function choices(options){
    const list=node('talkChoices');list.replaceChildren();
    for(const [text,choose] of options){
      const button=document.createElement('button');button.textContent=text;
      button.onclick=()=>{if(list.children.length&&Array.from(list.children).includes(button))choose()};
      list.append(button);
    }
    list.children[0]?.focus();
  }
  function clear(){
    line=null;after=null;queue=[];cue='';cueTime=0;
    for(const key of Object.keys(expression))expression[key]=0;
    node('talkChoices').replaceChildren();
  }
  return {say,tick,next,choices,clear,expression};
})();

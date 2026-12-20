import {MODEL,safetyAnswer,referenceAnswer,promptFor,contextFrom,referenceFor} from './mechanic.mjs';
export function startMechanic(getState){
 const $=id=>document.getElementById(id);let worker=null,ready=false,locked=false,history=[],pending='',timer;
 const status=(text)=>$('mechanicStatus').textContent=text;
 function bubble(role,text,kind='',links=[]){
  const div=document.createElement('div');div.className='chat-bubble '+role;
  const name=document.createElement('strong');name.textContent=role==='user'?'You':kind;
  const body=document.createElement('p');body.textContent=text;div.append(name,body);
  for(const url of links){const a=document.createElement('a');a.href=url;a.rel='noopener noreferrer';a.target='_blank';a.textContent='Official reference';div.append(a);}
  $('mechanicThread').append(div);$('mechanicThread').scrollTop=$('mechanicThread').scrollHeight;
 }
 function unlock(){locked=false;$('mechanicSend').disabled=false;$('mechanicLoad').disabled=ready;}
 function terminate(message){clearTimeout(timer);worker?.terminate();worker=null;ready=false;if(pending){const ref=referenceAnswer(pending);bubble('assistant',ref.text,ref.kind,ref.links);pending='';}unlock();status(message);}
 $('mechanicLoad').onclick=()=>{
  if(locked||ready)return;locked=true;$('mechanicLoad').disabled=true;$('mechanicSend').disabled=true;
  status('Loading local model — first download approximately 388 MB, plus runtime. Keep this tab open.');
  try{worker=new Worker(new URL('./mechanic-worker.mjs',import.meta.url),{type:'module'});timer=setTimeout(()=>terminate('Model load timed out. Reference mode remains available.'),240000);
  worker.onmessage=({data:m})=>{
   if(m.type==='progress')status('Loading '+m.file+' · '+Math.round(m.progress||0)+'%');
   if(m.type==='ready'){clearTimeout(timer);ready=true;unlock();status('Local AI ready · SmolLM2 360M · answers generated on this device');}
   if(m.type==='answer'){clearTimeout(timer);const refs=referenceFor(pending);bubble('assistant',m.text+'\n\nAI-generated explanation; verify with manufacturer guidance or a mechanic.','Local AI · unverified');if(refs.length)bubble('assistant',refs.map(r=>r.text).join('\n\n'),'Reference notes',[...new Set(refs.map(r=>r.url))]);history.push({role:'user',content:pending},{role:'assistant',content:m.text});history=history.slice(-8);pending='';unlock();status('Local AI ready');}
   if(m.type==='error')terminate('Local model unavailable on this device. Reference mode available.');
  };
  worker.onerror=()=>terminate('Local model failed to start. Reference mode available.');worker.postMessage({type:'load'});
  }catch{terminate('Local model failed to start. Reference mode available.');}
 };
 $('mechanicStop').onclick=()=>terminate('Local AI stopped. Reference mode available.');
 $('mechanicForm').onsubmit=e=>{e.preventDefault();if(locked)return;const q=$('mechanicQuestion').value.trim().slice(0,800);if(!q)return;$('mechanicQuestion').value='';bubble('user',q);
  const ref=referenceAnswer(q);if(safetyAnswer(q)||!ready){bubble('assistant',ref.text,ref.kind,ref.links);history.push({role:'user',content:q},{role:'assistant',content:ref.text});history=history.slice(-8);return;}
  locked=true;pending=q;$('mechanicSend').disabled=true;status('Generating locally…');const s=getState();worker.postMessage({type:'ask',messages:promptFor(q,contextFrom(s.fields,s.checks),history)});timer=setTimeout(()=>terminate('Generation timed out. Reference mode available.'),120000);
 };
 $('mechanicClear').onclick=()=>{if(locked)return;history=[];$('mechanicThread').replaceChildren();bubble('assistant','Ask about a car symptom, a diagnostic code, maintenance, or buying a vehicle.','Garage Mechanic');};
 $('mechanicExamples').addEventListener('click',e=>{if(e.target.tagName==='BUTTON'){$('mechanicQuestion').value=e.target.textContent;$('mechanicQuestion').focus();}});
 $('mechanicClear').click();
}

import {MODEL} from './mechanic.mjs';
let model;let busy=false;
self.onmessage=async({data:m})=>{
 if(busy)return;busy=true;
 try{
  if(m.type==='load'){
   const {pipeline,env}=await import(MODEL.runtime);
   env.allowLocalModels=false;env.useBrowserCache=true;env.backends.onnx.wasm.numThreads=1;
   model=await pipeline('text-generation',MODEL.id,{device:'wasm',dtype:MODEL.dtype,revision:MODEL.revision,progress_callback:p=>{if(p.status==='progress')self.postMessage({type:'progress',file:p.file,progress:p.progress});}});
   self.postMessage({type:'ready'});
  }else if(m.type==='ask'){
   if(!model)throw Error('Model not loaded');
   const out=await model(m.messages,{max_new_tokens:120,do_sample:false});
   const generated=out?.[0]?.generated_text;
   const answer=Array.isArray(generated)?generated.at(-1)?.content:generated;
   if(typeof answer!=='string'||!answer.trim())throw Error('No model response');
   self.postMessage({type:'answer',text:answer.trim().slice(0,2400)});
  }
 }catch(e){self.postMessage({type:'error',message:String(e?.message||e).slice(0,200)});}
 finally{busy=false;}
};

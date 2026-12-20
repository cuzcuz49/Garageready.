// © Matthew Blake Ward / 918 Technologies
import {createGarageSquare,settings,PRICE} from './square.mjs';
import {readFileSync} from 'node:fs';
const json=(res,code,obj)=>send(res,code,JSON.stringify(obj),'application/json; charset=utf-8');
function send(res,code,body,type,extra={}){
 res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",...extra});res.end(body);
}
const fail=(status,message)=>Object.assign(Error(message),{status});
async function raw(req,limit=65536){let count=0;const chunks=[];for await(const c of req){count+=c.length;if(count>limit)throw fail(413,'Request too large');chunks.push(c)}return Buffer.concat(chunks);}
export function garageRoutes(db,cfg=settings(),api){
 const service=createGarageSquare(db,cfg,api), rate=new Map();
 let running=false;const job=setInterval(async()=>{if(running)return;running=true;try{await service.reconcile()}catch{}finally{running=false}},60000);job.unref();
 function limit(key,max=20){const now=Date.now(),a=rate.get(key)||{start:now,count:0};if(now-a.start>60000){a.start=now;a.count=0}a.count++;rate.set(key,a);for(const [k,v] of rate)if(now-v.start>60000)rate.delete(k);if(rate.size>4096||a.count>max)throw fail(429,'Please wait before retrying')}
 const html=readFileSync(new URL('./store.html',import.meta.url)),js=readFileSync(new URL('./store.js',import.meta.url)),css=readFileSync(new URL('./store.css',import.meta.url));
 async function handle(req,res,url){
  const p=url.pathname,m=req.method||'GET';
  if(!p.startsWith('/garage/'))return false;
  try{
   if(m==='GET'&&(p==='/garage/'||/^\/garage\/receipt\/[A-Za-z0-9_-]{43}$/.test(p)))send(res,200,html,'text/html; charset=utf-8');
   else if(m==='GET'&&p==='/garage/store.js')send(res,200,js,'text/javascript; charset=utf-8');
   else if(m==='GET'&&p==='/garage/store.css')send(res,200,css,'text/css; charset=utf-8');
   else if(m==='GET'&&p==='/garage/config')json(res,200,{mode:cfg.mode,amount:PRICE,currency:'USD',support:cfg.support||'',available:cfg.mode!=='disabled'});
   else if(m==='POST'&&p==='/garage/orders'){
    if(req.headers.origin!==cfg.origin)throw fail(403,'Same-origin checkout required');
    limit('orders:'+req.socket.remoteAddress,10);limit('orders-global',60);
    const bytes=await raw(req,2048);let data;try{data=JSON.parse(bytes)}catch{throw fail(400,'Invalid checkout request')}
    if(data?.sku!=='garage-ready-inspection-v1'||Object.keys(data).length!==1)throw fail(400,'Invalid product');
    json(res,201,await service.createOrder());
   }
   else if(m==='GET'&&p.startsWith('/garage/status/')){const t=p.split('/').at(-1);limit('status:'+req.socket.remoteAddress,120);json(res,200,await service.status(t));}
   else if(m==='GET'&&p.startsWith('/garage/download/')){limit('download:'+req.socket.remoteAddress,20);send(res,200,await service.delivery(p.split('/').at(-1)),'application/zip',{'Content-Disposition':'attachment; filename="GarageReady_Buyer_Workbook_v1.zip"'});}
   else if(m==='POST'&&p==='/garage/webhook/square'){const body=await raw(req);json(res,200,await service.webhook(body,req.headers['x-square-hmacsha256-signature']));}
   else json(res,404,{error:'Not found'});
  }catch(e){json(res,e.status||503,{error:e.status?e.message:'Verification service unavailable'})}
  return true;
 }
 return {handle,summary:service.summary,close:()=>clearInterval(job)};
}

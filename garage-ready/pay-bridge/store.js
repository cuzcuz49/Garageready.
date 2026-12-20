const $=id=>document.getElementById(id);
async function request(path,options){const r=await fetch(path,{cache:'no-store',...options});const d=await r.json();if(!r.ok)throw Error(d.error||'Verification unavailable');return d}
const path=location.pathname,receipt=path.startsWith('/garage/receipt/')?path.split('/').at(-1):null;
async function init(){
 const c=await request('/garage/config');$('mode').textContent=c.mode==='live'?'Square checkout':c.mode==='sandbox'?'SANDBOX · no real money':'Checkout not active';
 if(receipt){$('receipt').hidden=false;$('privateReceipt').href=location.pathname;$('refresh').onclick=check;await check();return;}
 $('shop').hidden=false;$('support').textContent=c.support?'Support: '+c.support:'Live support not configured.';
 if(!c.available){$('notice').textContent='Merchant activation required. No payment can be made here.';return;}
 $('buy').disabled=false;$('buy').onclick=async()=>{ $('buy').disabled=true;$('notice').textContent='Creating unique checkout…';try{const d=await request('/garage/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sku:'garage-ready-inspection-v1'})});sessionStorage.setItem('garage_receipt',d.receipt);location.assign(d.checkout);}catch(e){$('notice').textContent=e.message;$('buy').disabled=false}};
 const latest=sessionStorage.getItem('garage_receipt');if(latest){const a=document.createElement('a');a.textContent='Resume latest private receipt';try{const url=new URL(latest);if(url.origin===location.origin&&/^\/garage\/receipt\/[A-Za-z0-9_-]{43}$/.test(url.pathname)){$('notice').after(a);a.href=url.pathname}}catch{}}
}
let attempts=0,checking=false,timer;
async function check(){if(checking)return;clearTimeout(timer);checking=true;$('download').hidden=true;$('refresh').disabled=true;try{const d=await request('/garage/status/'+receipt);$('state').textContent=d.state==='paid'?(d.mode==='live'?'Payment verified. Your workbook is ready.':'Sandbox payment verified. No real funds moved.'):'Payment status: '+d.state+'. Download remains locked.';if(d.state==='paid'){$('download').href='/garage/download/'+receipt;$('download').hidden=false}else if(['pending','unavailable'].includes(d.state)&&++attempts<30)timer=setTimeout(check,5000);}catch(e){$('state').textContent=e.message}finally{checking=false;$('refresh').disabled=false}}
init().catch(e=>{$('notice').textContent=e.message});

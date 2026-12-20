// © Matthew Blake Ward / 918 Technologies. Square adapter; no card data handled.
import {createHash,createHmac,timingSafeEqual,randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
export const PRICE=999, CURRENCY='USD', SKU='garage-ready-inspection-v1', REFERENCE='https://square.link/u/4zGUlAPS';
const TITLE='GarageReady — Used Car Buyer Checklist and Ask A Mechanic AI';
const digest=b=>createHash('sha256').update(b).digest('hex'), random=()=>randomBytes(32).toString('base64url');
const err=(status,msg)=>Object.assign(Error(msg),{status});
const money=(m,n=PRICE)=>m?.amount===n&&m?.currency===CURRENCY;
const tokenOK=t=>typeof t==='string'&&/^[A-Za-z0-9_-]{43}$/.test(t);
const urlOK=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['square.link','checkout.square.site','squareupsandbox.com','squareup.com'].some(h=>u.hostname===h||u.hostname.endsWith('.'+h))}catch{return false}};
export function settings(e=process.env){
 const mode=e.GARAGE_SQUARE_MODE||'disabled';
 if(!['disabled','sandbox','live'].includes(mode))throw Error('Invalid Garage Square mode');
 if(mode==='disabled')return {mode};
 const origin=new URL(e.GARAGE_PAY_ORIGIN||'http://127.0.0.1:9180');
 if(origin.pathname!=='/'||origin.search||origin.hash||origin.username||origin.password||!['http:','https:'].includes(origin.protocol)||(mode==='live'&&origin.protocol!=='https:')||(origin.protocol==='http:'&&!['127.0.0.1','localhost','[::1]'].includes(origin.hostname)))throw Error('Valid HTTPS origin required (sandbox loopback exception)');
 if(!e.SQUARE_ACCESS_TOKEN||!e.SQUARE_LOCATION_ID||!e.SQUARE_WEBHOOK_SIGNATURE_KEY||!e.GARAGE_PRODUCT_PATH||!/^[a-f0-9]{64}$/.test(e.GARAGE_PRODUCT_SHA256||''))throw Error('Square credentials, location, signing key and pinned product are required');
 if(mode==='live'&&(e.GARAGE_LIVE_ACK!=='YES'||e.GARAGE_POLICY_ACK!=='YES'||e.GARAGE_PAYOUT_ACK!=='YES'||e.SECURE_COOKIES!=='1'||!e.ADMIN_PASSWORD||e.ADMIN_PASSWORD.length<16||!e.GARAGE_SUPPORT_EMAIL))throw Error('Live mode disabled until merchant, payout, policies, support and HTTPS setup confirmed');
 const cfg={mode,origin:origin.origin,access:e.SQUARE_ACCESS_TOKEN,location:e.SQUARE_LOCATION_ID,secret:e.SQUARE_WEBHOOK_SIGNATURE_KEY,product:e.GARAGE_PRODUCT_PATH,sha:e.GARAGE_PRODUCT_SHA256,support:e.GARAGE_SUPPORT_EMAIL||'',cashApp:e.GARAGE_CASH_APP_PAY==='YES'};
 if(digest(readFileSync(cfg.product))!==cfg.sha)throw Error('Product digest mismatch');return cfg;
}
export function signatureOK(secret,url,raw,signature){
 const expected=createHmac('sha256',secret).update(url).update(raw).digest();
 let provided;try{provided=Buffer.from(String(signature||''),'base64')}catch{return false}
 return provided.length===expected.length&&timingSafeEqual(expected,provided);
}
export function squareClient(cfg,fetcher=fetch){
 const host=cfg.mode==='live'?'https://connect.squareup.com':'https://connect.squareupsandbox.com';
 return async(path,body)=>{
  const response=await fetcher(host+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+cfg.access,'Square-Version':'2026-11-18','Content-Type':'application/json',Accept:'application/json'},body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw err(503,'Square verification unavailable');
  const data=await response.json();if(data.errors?.length)throw err(503,'Square verification unavailable');return data;
 };
}
export function createGarageSquare(db,cfg=settings(),api=cfg.mode==='disabled'?null:squareClient(cfg)){
 db.exec(`CREATE TABLE IF NOT EXISTS garage_square_orders(
 token_hash TEXT PRIMARY KEY, local_id TEXT NOT NULL UNIQUE, mode TEXT NOT NULL, sku TEXT NOT NULL,
 amount INTEGER NOT NULL, currency TEXT NOT NULL, product_sha TEXT NOT NULL,
 provider_order TEXT UNIQUE, provider_link TEXT UNIQUE, checkout_url TEXT, payment_id TEXT UNIQUE,
 state TEXT NOT NULL, created INTEGER NOT NULL, verified INTEGER, downloads INTEGER DEFAULT 0
 );CREATE TABLE IF NOT EXISTS garage_square_events(event_id TEXT PRIMARY KEY, created INTEGER NOT NULL);`);
 const table='garage_square_orders', moment=()=>Date.now(), row=t=>tokenOK(t)?db.prepare('SELECT * FROM '+table+' WHERE token_hash=? AND mode=?').get(digest(t),cfg.mode):null;
 const orderAPI=id=>api('/v2/orders/'+encodeURIComponent(id));
 let preflightAt=0,preflightPromise=null;
 async function preflight(){
  if(cfg.mode==='disabled')throw err(503,'Checkout is not enabled');
  if(cfg.mode==='sandbox')return true;
  if(preflightAt+300000>moment())return true;
  if(preflightPromise)return preflightPromise;
  preflightPromise=(async()=>{let cursor;for(let i=0;i<20;i++){
   const data=await api('/v2/online-checkout/payment-links?'+new URLSearchParams({limit:'100',...(cursor?{cursor}:{})}));
   const link=data.payment_links?.find(x=>x.url===REFERENCE);
   if(link?.order_id){const {order:o}=await orderAPI(link.order_id);
    if(o?.location_id!==cfg.location||!money(o.total_money))throw err(503,'Merchant reference link does not match configured location and price');
    preflightAt=moment();return true;
   }
   cursor=data.cursor;if(!cursor)break;
  }throw err(503,'Verified GarageReady reference link not found in merchant account');})();
  try{return await preflightPromise}finally{preflightPromise=null}
 }
 async function createOrder(){
  await preflight();
  const receipt=random(), local=random(), t=digest(receipt);
  db.prepare('INSERT INTO '+table+'(token_hash,local_id,mode,sku,amount,currency,product_sha,state,created) VALUES(?,?,?,?,?,?,?,?,?)').run(t,local,cfg.mode,SKU,PRICE,CURRENCY,cfg.sha,'creating',moment());
  try{
   const response=await api('/v2/online-checkout/payment-links',{idempotency_key:local,quick_pay:{name:TITLE,price_money:{amount:PRICE,currency:CURRENCY},location_id:cfg.location},checkout_options:{redirect_url:cfg.origin+'/garage/receipt/'+receipt,allow_tipping:false,ask_for_shipping_address:false,accepted_payment_methods:{cash_app_pay:cfg.cashApp,apple_pay:true,google_pay:true,afterpay_clearpay:false},...(cfg.support?{merchant_support_email:cfg.support}:{})}});
   const p=response.payment_link;
   if(!p?.order_id||!p.id||!urlOK(p.url)||p.order_id.length>200||p.id.length>200)throw err(503,'Unexpected Square checkout response');
   db.prepare('UPDATE '+table+" SET provider_order=?,provider_link=?,checkout_url=?,state='pending' WHERE token_hash=?").run(p.order_id,p.id,p.url,t);
   return {receipt:cfg.origin+'/garage/receipt/'+receipt,checkout:p.url,mode:cfg.mode};
  }catch{db.prepare('UPDATE '+table+" SET state='checkout_error' WHERE token_hash=?").run(t);throw err(503,'Checkout unavailable; no payment is claimed')}
 }
 async function verify(r){
  if(!r||!r.provider_order||r.mode!==cfg.mode||r.sku!==SKU||r.amount!==PRICE||r.currency!==CURRENCY)return 'unavailable';
  if(r.state==='refunded')return 'refunded';
  const commit=(state,pid=null)=>{
   try{db.prepare('UPDATE '+table+' SET state=?, payment_id=COALESCE(payment_id,?),verified=? WHERE token_hash=? AND state<>\'refunded\'').run(state,pid,moment(),r.token_hash);}
   catch{return 'mismatch'}
   return db.prepare('SELECT state FROM '+table+' WHERE token_hash=?').get(r.token_hash).state;
  };
  try{
   const {order:o}=await orderAPI(r.provider_order);
   if(o?.id!==r.provider_order||o.location_id!==cfg.location||!money(o.total_money)||o.state==='CANCELED')return commit('mismatch');
   const tenders=o.tenders||[];if(tenders.length===0)return commit('pending');
   if(tenders.length!==1||!tenders[0].payment_id)return commit('mismatch');
   const pid=tenders[0].payment_id;
   const {payment:p}=await api('/v2/payments/'+encodeURIComponent(pid));
   if(p?.id!==pid||p.order_id!==r.provider_order||p.location_id!==cfg.location||!money(p.amount_money)||!money(p.total_money)||r.payment_id&&r.payment_id!==pid)return commit('mismatch');
   if(p.refunded_money&&(!Number.isSafeInteger(p.refunded_money.amount)||p.refunded_money.amount<0||p.refunded_money.currency!==CURRENCY))return commit('mismatch');
   if(p.refunded_money?.amount>0)return commit('refunded',pid);
   if(p.status!=='COMPLETED')return commit('pending');
   // Completed payment alone is insufficient if a refund request is already pending.
   if(p.refund_ids?.length)return commit('refunded',pid);
   return commit('paid',pid);
  }catch{return 'unavailable'}
 }
 async function status(receipt){
  const r=row(receipt);if(!r)throw err(404,'Receipt not found');
  return {state:await verify(r),mode:cfg.mode,amount:PRICE,currency:CURRENCY,product:TITLE,downloadEligible:'Only verified paid orders'};
 }
 async function delivery(receipt){
  const r=row(receipt);if(!r)throw err(404,'Receipt not found');
  if(await verify(r)!=='paid')throw err(403,'Delivery requires a verified completed payment');
  const bytes=readFileSync(cfg.product);
  if(digest(bytes)!==r.product_sha||r.product_sha!==cfg.sha)throw err(503,'Product integrity check failed');
  // Refund events are monotonic within this ledger; check once more before releasing.
  const latest=row(receipt);if(latest?.state!=='paid')throw err(403,'Delivery unavailable');
  db.prepare('UPDATE '+table+' SET downloads=downloads+1 WHERE token_hash=?').run(r.token_hash);
  return bytes;
 }
 async function webhook(raw,sig){
  if(cfg.mode==='disabled')throw err(404,'Not enabled');
  if(!signatureOK(cfg.secret,cfg.origin+'/garage/webhook/square',raw,sig))throw err(403,'Invalid webhook signature');
  let e;try{e=JSON.parse(raw.toString('utf8'))}catch{throw err(400,'Invalid event')}
  if(typeof e.event_id!=='string'||e.event_id.length>200)throw err(400,'Invalid event ID');
  if(db.prepare('SELECT 1 FROM garage_square_events WHERE event_id=?').get(e.event_id))return {accepted:true,repeated:true};
  const obj=e.data?.object||{};let r;
  if(['payment.created','payment.updated'].includes(e.type)&&obj.payment?.order_id)r=db.prepare('SELECT * FROM '+table+' WHERE provider_order=? AND mode=?').get(obj.payment.order_id,cfg.mode);
  if(['refund.created','refund.updated'].includes(e.type)&&obj.refund?.payment_id){
   r=db.prepare('SELECT * FROM '+table+' WHERE payment_id=? AND mode=?').get(obj.refund.payment_id,cfg.mode);
   // A refund can arrive before the first payment event; retrieve its payment by trusted ID.
   if(!r){const {payment:p}=await api('/v2/payments/'+encodeURIComponent(obj.refund.payment_id));if(p?.order_id)r=db.prepare('SELECT * FROM '+table+' WHERE provider_order=? AND mode=?').get(p.order_id,cfg.mode);}
   if(r&&obj.refund.status!=='FAILED'&&obj.refund.status!=='REJECTED')db.prepare('UPDATE '+table+" SET state='refunded' WHERE token_hash=?").run(r.token_hash);
  }
  if(r&&await verify(rowByHash(r.token_hash))==='unavailable')throw err(503,'Retry verification');
  db.prepare('INSERT OR IGNORE INTO garage_square_events VALUES(?,?)').run(e.event_id,moment());return {accepted:true};
 }
 function rowByHash(t){return db.prepare('SELECT * FROM '+table+' WHERE token_hash=? AND mode=?').get(t,cfg.mode);}
 async function reconcile(){if(cfg.mode==='disabled')return;const rows=db.prepare("SELECT * FROM "+table+" WHERE mode=? AND state IN ('pending','paid','mismatch') ORDER BY COALESCE(verified,0),created LIMIT 30").all(cfg.mode);for(const r of rows)await verify(r);}
 function summary(){return {mode:cfg.mode,configured:cfg.mode!=='disabled',reference:REFERENCE,merchantReferenceVerified:cfg.mode==='live'&&preflightAt+300000>moment(),orders:db.prepare('SELECT state,COUNT(*) AS count,SUM(amount) AS catalog_cents FROM '+table+' WHERE mode=? GROUP BY state').all(cfg.mode),settlementVerified:false};}
 return {createOrder,status,delivery,webhook,reconcile,summary,preflight};
}

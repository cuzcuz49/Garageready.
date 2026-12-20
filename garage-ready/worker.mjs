export function createWorker(assets,fetcher=fetch){
const json=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
return {async fetch(req){
const u=new URL(req.url);
if(req.method!=='GET')return json(405,{error:'GET only'});
if(u.pathname==='/api/vin'||u.pathname==='/api/recalls'){
let upstream;
if(u.pathname==='/api/vin'){const vin=(u.searchParams.get('vin')||'').toUpperCase();if(!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin))return json(400,{error:'Enter a 17-character VIN.'});upstream='https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/'+vin+'?format=json';}
else{const make=u.searchParams.get('make'),model=u.searchParams.get('model'),year=u.searchParams.get('year');if(!make||!model||make.length>80||model.length>80||!/^\d{4}$/.test(year||'')||+year<1981||+year>2100)return json(400,{error:'Enter valid year, make and model.'});upstream='https://api.nhtsa.gov/recalls/recallsByVehicle?'+new URLSearchParams({make,model,modelYear:year});}
try{const r=await fetcher(upstream,{signal:AbortSignal.timeout(10000),headers:{Accept:'application/json'},redirect:'error'});if(!r.ok)throw Error();const d=await r.json();if(u.pathname==='/api/vin'){const x=d.Results?.[0];if(!x||!x.Make||!x.Model||!x.ModelYear)throw Error();return json(200,{make:x.Make,model:x.Model,year:x.ModelYear,trim:x.Trim,engine:x.EngineModel,warning:x.ErrorCode==='0'?'':x.ErrorText||'Verify VIN decode',source:upstream});}if(!Array.isArray(d.results))throw Error();return json(200,{results:d.results.map(x=>({id:x.NHTSACampaignNumber,component:x.Component,summary:x.Summary,remedy:x.Remedy})),source:upstream});}catch{return json(502,{error:'NHTSA lookup unavailable or incomplete. Verify manually; no result is not a clean record.'});}}
const asset=assets[u.pathname];if(!asset)return json(404,{error:'Not found'});
return new Response(asset.content,{headers:{'Content-Type':asset.type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
}};
}

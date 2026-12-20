import {validVin} from './engine.mjs';
export const VIN_URL='https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/';
export const RECALL_URL='https://api.nhtsa.gov/recalls/recallsByVehicle';
function vehicleParams(input){const make=String(input.make||'').trim(),model=String(input.model||'').trim(),year=String(input.year||'');if(!make||!model||make.length>80||model.length>80||!/^\d{4}$/.test(year)||+year<1981||+year>2100)throw Error('Enter valid year, make and model.');return {make,model,year}}
export function normalizeVin(data){const x=data?.Results?.[0];if(!x?.Make||!x?.Model||!x?.ModelYear)throw Error('No complete VIN decode');return {make:x.Make,model:x.Model,year:x.ModelYear,trim:x.Trim||'',engine:x.EngineModel||'',warning:x.ErrorCode==='0'?'':x.ErrorText||'Verify VIN decode'};}
export function normalizeRecalls(data){if(!Array.isArray(data?.results))throw Error('Invalid recall response');return {results:data.results.map(x=>({id:x.NHTSACampaignNumber,component:x.Component,summary:x.Summary,remedy:x.Remedy}))}}
export async function lookup(type,input,fetcher=fetch,now=()=>new Date().toISOString()){
let direct,proxy,normalize;if(type==='vin'){const vin=String(input.vin||'').trim().toUpperCase();if(!validVin(vin))throw Error('Enter a valid 17-character VIN.');direct=VIN_URL+vin+'?format=json';proxy='/api/vin?'+new URLSearchParams({vin});normalize=normalizeVin;}
else if(type==='recalls'){const p=vehicleParams(input);direct=RECALL_URL+'?'+new URLSearchParams({make:p.make,model:p.model,modelYear:p.year});proxy='/api/recalls?'+new URLSearchParams(p);normalize=normalizeRecalls;}else throw Error('Unknown lookup type');
const request=async url=>{const r=await fetcher(url,{cache:'no-store',signal:AbortSignal.timeout(12000),credentials:'omit'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
try{return {...normalize(await request(direct)),source:direct,retrievedAt:now(),transport:'direct'};}catch{}
try{if(typeof location!=='undefined'&&location.hostname.endsWith('.github.io'))throw Error('Static host has no proxy');const d=await request(proxy);if(type==='vin'&&(!d.make||!d.model||!d.year)||type==='recalls'&&!Array.isArray(d.results))throw Error('Invalid response');return {...d,source:direct,retrievedAt:now(),transport:'proxy'};}catch{throw Error('Live NHTSA lookup unavailable. Verify manually; unknown does not mean clear.');}
}

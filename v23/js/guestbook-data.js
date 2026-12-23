// One configuration point for the anonymous public exchange backend.
// Root deploy fills this URL. A missing/unreachable backend never simulates success.
export const API_URL = 'https://western-zhou-banquet-guestbook.monicazuo16.chatgpt.site';
export const MAX_LENGTH=120;
const CACHE_KEY='zhou-banquet-guestbook-shared-cache-v1';
const MAX_NOTES=120;
export function isNote(n){
  return n && typeof n.id==='string' && typeof n.text==='string' && n.text.trim() && typeof n.createdAt==='string' && !Number.isNaN(Date.parse(n.createdAt));
}
export function normalize(notes) {
  const clean=Array.isArray(notes)?notes.filter(isNote):[];
  return [...new Map(clean.map(n=>[n.id,{id:n.id,text:Array.from(n.text.trim()).slice(0,MAX_LENGTH).join(''),createdAt:n.createdAt}])).values()].sort((a,b)=>a.createdAt.localeCompare(b.createdAt)).slice(-MAX_NOTES);
}
export function readCache(){
  try{return normalize(JSON.parse(localStorage.getItem(CACHE_KEY)||'[]'))}catch{return []}
}
function saveCache(notes){try{localStorage.setItem(CACHE_KEY,JSON.stringify(normalize(notes)))}catch{}}
function endpoint(){
  if(!API_URL)throw new Error('Public guestbook service is not configured.');
  return API_URL.replace(/\/$/,'')+'/api/notes';
}
async function request(method,body){
  const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),12000);
  try{
    const options={method,credentials:'omit',cache:'no-store',signal:controller.signal};
    if(body){options.headers={'Content-Type':'application/json'};options.body=JSON.stringify(body)}
    const response=await fetch(endpoint(),options);
    if(!response.ok)throw new Error('Guestbook request failed: '+response.status);
    return await response.json();
  }finally{clearTimeout(timeout)}
}
export async function fetchNotes(){
  const result=await request('GET');
  if(!Array.isArray(result?.notes))throw new Error('Invalid public guestbook response');
  const notes=normalize(result.notes);saveCache(notes);return notes;
}
export async function postNote(text){
  text=Array.from(String(text).trim()).slice(0,MAX_LENGTH).join('');
  if(!text)throw new Error('Empty note');
  const result=await request('POST',{text});
  if(!isNote(result?.note))throw new Error('Invalid posted note');
  const note=normalize([result.note])[0];saveCache([...readCache(),note]);return note;
}

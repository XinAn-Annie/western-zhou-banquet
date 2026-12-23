// Anonymous public exchange backend, with private per-browser withdrawal capability.
export const API_URL = 'https://western-zhou-banquet-guestbook.monicazuo16.chatgpt.site';
export const MAX_LENGTH=120;
const CACHE_KEY='zhou-banquet-guestbook-shared-cache-v1';
const PRIVATE_TOKENS='zhou-banquet-guestbook-own-delete-v1';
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
function readTokens(){
  try{const parsed=JSON.parse(localStorage.getItem(PRIVATE_TOKENS)||'{}');return parsed&&typeof parsed==='object'&&!Array.isArray(parsed)?parsed:{}}
  catch{return {}}
}
function setToken(id,token){
  if(typeof id!=='string'||typeof token!=='string'||!token)return;
  try{const tokens=readTokens();tokens[id]=token;localStorage.setItem(PRIVATE_TOKENS,JSON.stringify(tokens))}
  catch{/* post is still real; no false ability to remove */}
}
function removeToken(id){
  try{const tokens=readTokens();delete tokens[id];localStorage.setItem(PRIVATE_TOKENS,JSON.stringify(tokens))}catch{}
}
export function canDeleteOwn(id){
  const tokens=readTokens();return Object.prototype.hasOwnProperty.call(tokens,id)&&typeof tokens[id]==='string'&&tokens[id].length>0;
}
function endpoint(id){
  if(!API_URL)throw new Error('Public guestbook service is not configured.');
  return API_URL.replace(/\/$/,'')+'/api/notes'+(id?'/'+encodeURIComponent(id):'');
}
async function request(method,body,id,token){
  const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),12000);
  try{
    const options={method,credentials:'omit',cache:'no-store',signal:controller.signal,headers:{}};
    if(body){options.headers['Content-Type']='application/json';options.body=JSON.stringify(body)}
    if(token)options.headers.Authorization='Bearer '+token;
    const response=await fetch(endpoint(id),options);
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
  const note=normalize([result.note])[0];
  setToken(note.id,result.deleteToken);
  saveCache([...readCache(),note]);return note;
}
export async function deleteOwnNote(id){
  if(!canDeleteOwn(id))throw new Error('Private delete capability is missing');
  const token=readTokens()[id], result=await request('DELETE',null,id,token);
  if(result?.deleted!==true)throw new Error('Deletion was not confirmed');
  removeToken(id);saveCache(readCache().filter(n=>n.id!==id));return true;
}

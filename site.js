const $=s=>document.querySelector(s),en=document.documentElement.lang==='en'
$('#theme-toggle').onclick=()=>{
 const root=document.documentElement
 root.dataset.theme=root.dataset.theme==='dark'?'light':'dark'
 try{localStorage.setItem('pref-theme',root.dataset.theme)}catch{}
}
if($('.tools')){
 const search=$('input'),year=$('select')
 $('.tools').oninput=()=>{
  let count=0
  const query=search.value.toLowerCase().trim()
  for(const row of document.querySelectorAll('.row')){
   row.hidden=!!((year.value&&row.dataset.year!==year.value)||!row.textContent.toLowerCase().includes(query))
   if(!row.hidden) count++
  }
  for(const d of document.querySelectorAll('details')){
   d.hidden=!d.querySelector('.row:not([hidden])')
   d.open=!d.hidden&&!!(query||year.value)
  }
  $('h2').hidden=!$('main>.row:not([hidden])')
  $('output').textContent=query||year.value?(en?'Results · ':'匹配论文 · ')+count:''
 }
}
for(const btn of document.querySelectorAll('.code button')){
 btn.onclick=async()=>{
  const code=btn.nextElementSibling
  try{await navigator.clipboard.writeText(code.textContent);btn.textContent=en?'Copied':'已复制'}
  catch{const r=document.createRange();r.selectNodeContents(code);getSelection().removeAllRanges();getSelection().addRange(r);btn.textContent=en?'Selected':'已选中'}
  setTimeout(()=>btn.textContent=en?'Copy':'复制',1600)
 }
}

// Only a successful unlock creates a tab session. Public pages also track inactivity.
{
 const slot='fan.private.v1', idle=30*60*1000
 const gate=$('#gate'), payload=gate?JSON.parse($('#data').textContent):null
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 let epoch=0,timer,session
 function hide(){
  epoch++
  if(!gate)return
  $('#doc').replaceChildren()
  $('#private').hidden=true
  gate.hidden=false
  $('form').reset()
  $('[role=alert]').textContent=''
 }
 function forget(){
  clearTimeout(timer)
  session=null
  try{sessionStorage.removeItem(slot)}catch{}
  hide()
 }
 function check(){
  if(!session)return false
  if(!Number.isFinite(session.until)||Date.now()>=session.until||
     (payload&&payload.salt!==session.salt)){
   forget()
   return false
  }
  clearTimeout(timer)
  timer=setTimeout(check,session.until-Date.now())
  return true
 }
 function remember(){
  session.until=Date.now()+idle
  try{sessionStorage.setItem(slot,JSON.stringify(session))}catch{}
  check()
 }
 function activity(){
  if(!session)return
  if(Date.now()>=session.until)forget()
  else if(session.until-Date.now()<idle-1000)remember()
 }
 for(const event of ['pointerdown','keydown','scroll','touchstart','wheel']){
  addEventListener(event,activity,{passive:true,capture:true})
 }
 addEventListener('focus',check)
 document.addEventListener('visibilitychange',check)
 addEventListener('pagehide',()=>{
  clearTimeout(timer)
  session=null
  hide()
 })
 async function unlock(password){
  const manual=password!==undefined
  if(manual)forget()
  const id=++epoch,alert=$('[role=alert]')
  if(!crypto.subtle){alert.textContent=en?'Use HTTPS or localhost':'请使用 HTTPS 或 localhost';return}
  alert.textContent='…'
  try{
   let keyBytes
   if(manual){
    const raw=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits'])
    keyBytes=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:bytes(payload.salt),iterations:payload.rounds,hash:'SHA-256'},raw,256))
   }else keyBytes=bytes(session.key)
   const key=await crypto.subtle.importKey('raw',keyBytes,'AES-GCM',false,['decrypt'])
   const html=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(payload.iv)},key,bytes(payload.secret))
   if(id!==epoch)return
   if(manual){
    session={salt:payload.salt,key:btoa(String.fromCharCode(...keyBytes))}
    remember()
   }else if(!check())return
   $('#doc').innerHTML=new TextDecoder().decode(html)
   alert.textContent=''
   gate.hidden=true
   $('#private').hidden=false
  }catch{
   if(id!==epoch)return
   forget()
   alert.textContent=en?'Unable to unlock. Check your password.':'解锁失败，请检查密码。'
  }
 }
 function fragment(){
  const params=new URLSearchParams(location.hash.slice(1))
  if(!params.has('password'))return
  history.replaceState(null,'',location.pathname+location.search)
  return params.get('password')
 }
 function restore(){
  if(gate){
   const password=fragment()
   if(password)return unlock(password)
  }
  try{session=JSON.parse(sessionStorage.getItem(slot))}catch{forget()}
  if(check()&&gate)return unlock()
 }
 if(gate){
  $('#lock').onclick=forget
  $('form').onsubmit=e=>{e.preventDefault();return unlock($('input').value)}
  addEventListener('hashchange',()=>{
   const password=fragment()
   if(password)return unlock(password)
  })
 }
 addEventListener('pageshow',event=>{if(event.persisted)return restore()})
 restore()
}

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
if($('#gate')){
 const p=JSON.parse($('#data').textContent),bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 let epoch=0
 function lock(){
  epoch++
  $('#doc').replaceChildren()
  $('#private').hidden=true
  $('#gate').hidden=false
  $('form').reset()
 }
 $('#lock').onclick=lock
 addEventListener('pagehide',lock)
 $('form').onsubmit=async e=>{
  e.preventDefault()
  const id=++epoch,alert=$('[role=alert]')
  if(!crypto.subtle){alert.textContent=en?'Use HTTPS or localhost':'请使用 HTTPS 或 localhost';return}
  alert.textContent='…'
  try{
   const raw=await crypto.subtle.importKey('raw',new TextEncoder().encode($('input').value),'PBKDF2',false,['deriveKey'])
   const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:bytes(p.salt),iterations:p.rounds,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['decrypt'])
   const html=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(p.iv)},key,bytes(p.secret))
   if(id!==epoch)return
   $('#doc').innerHTML=new TextDecoder().decode(html)
   $('form').reset()
   alert.textContent=''
   $('#gate').hidden=true
   $('#private').hidden=false
  }catch{alert.textContent=en?'Unable to unlock. Check your password.':'解锁失败，请检查密码。'}
 }
 function openFragment(){
  const params=new URLSearchParams(location.hash.slice(1))
  if(!params.has('password'))return
  const password=params.get('password')
  history.replaceState(null,'',location.pathname+location.search)
  if(!password)return
  lock()
  $('input').value=password
  $('form').requestSubmit()
  $('input').value=''
 }
 addEventListener('hashchange',openFragment)
 openFragment()
}

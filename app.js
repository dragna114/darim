const REPO=location.hostname==="dragna114.github.io"?"dragna114/darim-data":"" // owner/repo
const API="" // https://....workers.dev
const $=s=>document.querySelector(s),el=(tag,t)=>{let a=document.createElement(tag);a.textContent=t;return a}
const dlg=$('dialog'),form=$('form'),auth=$('#auth'),kid=$('#kid'),statusFilter=$('#status'),main=$('main'),note=$('#note'),local=!API&&!REPO
let items=[],version='0',token='',holiday=0,index=-1,editing=false,busy=false,ready=local
const encode=s=>btoa(unescape(encodeURIComponent(s)))
async function github(body){
 let r=await fetch('https://api.github.com/repos/'+REPO+'/contents/gifts.json',{method:body?'PUT':'GET',cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body&&JSON.stringify(body)})
 if(!r.ok)throw Error(r.status===409?'Обновите страницу, список изменился':'GitHub '+r.status+' — проверьте токен, доступ к репозиторию и файл gifts.json')
 return r.json()
}
async function worker(body){
 let r=await fetch(API,body?{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})
 let data=await r.json();if(!r.ok)throw Error(data);return data
}
async function refresh(){
 if(REPO){let d=await github();items=JSON.parse(decodeURIComponent(escape(atob(d.content))));version=d.sha}
 else if(API)({items,version}=await worker())
 else items=JSON.parse(localStorage.getItem('gifts')||'[]')
 ready=true;render()
}
async function commit(next){
 if(REPO){let s=encode(JSON.stringify(next));if(s.length>1350000)throw Error('Файл почти 1 МБ. Уменьшите число фото.');version=(await github({message:'Update gifts',content:s,sha:version})).content.sha}
 else if(API){await worker({items:next,version});return refresh()}
 else localStorage.setItem('gifts',JSON.stringify(next))
 items=next;render()
}
function render(){
 let edit=local||!!token
 auth.hidden=local;auth.textContent=edit?'Выйти':REPO?'Ввести токен':'Ввести ключ'
 $('#add').hidden=!edit||!ready
 let names=[...new Set(items.map(x=>x.child).filter(Boolean))],old=kid.value
 kid.replaceChildren(new Option('Все дети',''),...names.map(n=>new Option(n,n)));kid.value=names.includes(old)?old:''
 $('#kids').replaceChildren(...names.map(n=>new Option(n,n)))
 let done=items.filter(x=>x.done).length
 $('#count').textContent=ready?'Заказано '+done+' из '+items.length:REPO?'Войдите для просмотра списка':'Загрузка…'
 $('#bar').max=items.length||1;$('#bar').value=done
 main.replaceChildren()
 note.textContent=local?'Локальный режим · Список хранится только в этом браузере':REPO?'Хранилище GitHub · Токен действует в этой вкладке до перезагрузки':'Общий семейный список'
 if(!ready)return
 items.forEach((x,i)=>{
 if(holiday&&x.event!==holiday-1||kid.value&&kid.value!==x.child||statusFilter.selectedIndex&&+!!x.done!==statusFilter.selectedIndex-1)return
 let card=el('article',''),pic=el('figure','🎁'),link=el('a',x.url.includes('ozon.')?'Ozon ↗':'Wildberries ↗'),foot=el('footer',''),check=el('button',x.done?'✓ Заказано':'○ Нужно купить')
 if(/^(https:\/\/|data:image\/jpeg;base64,)/.test(x.img)){let img=new Image();img.referrerPolicy='no-referrer';img.onerror=()=>pic.textContent='🎁';img.src=x.img;pic.replaceChildren(img)}
 if(valid(x.url))link.href=x.url;link.target='_blank';link.rel='noopener noreferrer'
 check.disabled=!edit;check.className=x.done?'on':''
 check.onclick=()=>change(items.map(y=>y===x?{...x,done:!x.done}:y))
 foot.append(check)
 if(edit){let e=el('button','Изменить'),d=el('button','Удалить');e.onclick=()=>openForm(i);d.onclick=()=>{if(confirm('Удалить «'+x.name+'»?'))change(items.filter(y=>y!==x))};foot.append(e,d)}
 card.append(pic,el('small',(x.event?'🎂 День рождения':'🎄 Новый год')+(x.child?' · '+x.child:'')),el('h3',x.name),link,foot);main.append(card)
 })
 if(!main.children.length){let box=el('aside','');box.append(el('h2',items.length?'По этим фильтрам подарков нет':'Здесь пока нет подарков'),el('p',items.length?'Выберите другой фильтр':edit?'Нажмите «Добавить подарок» и вставьте ссылку на товар.':'Войдите, чтобы добавить подарок.'));main.append(box)}
}
async function change(next){if(busy)return;busy=true;try{await commit(next)}catch(e){alert(e.message)}finally{busy=false}}
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>{$('nav .on').className='';b.className='on';holiday=i;render()})
kid.onchange=statusFilter.onchange=render
function openForm(i,login=false){
 if(busy)return
 editing=!login;index=i;form.reset();$('#error').textContent=''
 $('#login').hidden=editing;$('#fields').hidden=login
 $('h2').textContent=login?(REPO?'Токен GitHub':'Вход'):i<0?'Новый подарок':'Изменить подарок'
 let x=items[i];$('#title').value=x?.name||'';$('#url').value=x?.url||'';$('#child').value=x?.child||kid.value;$('#event').selectedIndex=x?.event??Math.max(0,holiday-1)
 dlg.showModal()
}
auth.onclick=()=>{if(busy)return;if(token){token='';if(REPO){items=[];ready=false}render()}else openForm(-1,true)}
$('#add').onclick=()=>openForm(-1)
$('#cancel').onclick=()=>{if(!busy)dlg.close()}
dlg.oncancel=e=>{if(busy)e.preventDefault()}
dlg.onclose=()=>form.reset()
function valid(s){try{let u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&/(^|\.)(ozon\.ru|ozon\.com|wildberries\.ru|wb\.ru)$/.test(u.hostname)}catch{return false}}
async function resize(file){
 let b=await createImageBitmap(file),c=el('canvas',''),k=Math.min(1,480/Math.max(b.width,b.height));c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close();return c.toDataURL('image/jpeg',.74)
}
form.onsubmit=async e=>{
 e.preventDefault();if(busy)return;busy=true;$('#save').disabled=true;$('#error').textContent='Сохраняем…'
 try{
 if(!editing){token=$('#key').value.trim();if(!token)throw Error('Введите ключ');if(REPO)await refresh();else{await worker({action:'login'});render()}}
 else{
 let name=$('#title').value.trim(),url=$('#url').value.trim(),child=$('#child').value.trim(),event=$('#event').selectedIndex,file=$('#file').files[0],x=items[index]
 if(!name||!valid(url))throw Error('Введите название и HTTPS-ссылку на Ozon или Wildberries')
 let img=file?await resize(file):x?.url===url?x.img:''
 if(!img&&API&&!REPO)img=await worker({action:'photo',url}).catch(()=>'')
 if(!img&&new URL(url).hostname.includes('wildberries.')){
 let id=url.match(/catalog\/(\d+)/i)?.[1],v=Math.floor(id/100000),n=[143,287,431,719,1007,1061,1115,1169,1313,1601,1655,1919,2045,2189,2405,2621,2837,3053,3269,3485,3701,3917,4133,4349,4565,4781,4997,5213,5429,5645].findIndex(a=>v<=a)+1
 if(id&&n)img='https://basket-'+String(n).padStart(2,'0')+'.wbbasket.ru/vol'+v+'/part'+Math.floor(id/1000)+'/'+id+'/images/big/1.webp'
 }
 let next=items.slice(),gift={name,url,child,event,img,done:x?.done||false}
 if(x)next[index]=gift;else next.unshift(gift)
 await commit(next);kid.value='';statusFilter.selectedIndex=0;$('nav button').click()
 }
 dlg.close()
 }catch(err){if(!editing)token='';$('#error').textContent=err.message}finally{busy=false;$('#save').disabled=false}
}
render();if(!REPO)refresh().catch(e=>note.textContent=e.message)


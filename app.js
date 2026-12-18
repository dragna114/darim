const API="https://family-gifts.dragna114.workers.dev" // https://....workers.dev
const $=s=>document.querySelector(s),el=(tag,t)=>{let a=document.createElement(tag);a.textContent=t;return a}
const dlg=$('dialog'),form=$('form'),auth=$('#auth'),kid=$('#kid'),statusFilter=$('#status'),main=$('main'),note=$('#note'),local=!API
let items=[],version='0',token=API?localStorage.getItem('darimSession')||'':'',holiday=0,index=-1,editing=false,busy=false,ready=local
async function worker(body){
 let r=await fetch(API,body?{method:'POST',headers:{Authorization:body.action==='login'?'':'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})
 let data=await r.json();if(r.status===403){token='';localStorage.removeItem('darimSession');render()}if(!r.ok)throw Error(data);return data
}
async function refresh(){
 if(API)({items,version}=await worker())
 else items=JSON.parse(localStorage.getItem('gifts')||'[]')
 ready=true;render()
}
async function commit(next){
 if(API){await worker({items:next,version});return refresh()}
 else localStorage.setItem('gifts',JSON.stringify(next))
 items=next;render()
}
function knownPhoto(url){
 const u=new URL(url)
 if(/(^|\.)ozon\.(ru|com)$/.test(u.hostname)&&/[-/]2195945782\/?$/.test(u.pathname))return 'https://ir-16.ozone.ru/s3/multimedia-1-q/wc1000/11976431426.jpg'
 return ''
}
function render(){
 let edit=local||!!token
 auth.hidden=local;auth.textContent=edit?'Выйти':'Войти'
 $('#add').hidden=!edit||!ready
 let names=[...new Set(items.map(x=>x.child).filter(Boolean))],old=kid.value
 kid.replaceChildren(new Option('Все дети',''),...names.map(n=>new Option(n,n)));kid.value=names.includes(old)?old:''
 $('#kids').replaceChildren(...names.map(n=>new Option(n,n)))
 let done=items.filter(x=>x.done).length
 $('#count').textContent=ready?'Заказано '+done+' из '+items.length:'Загрузка…'
 $('#bar').max=items.length||1;$('#bar').value=done
 main.replaceChildren()
 note.textContent=local?'Локальный режим · Список хранится только в этом браузере':'Общий семейный список'
 if(!ready)return
 items.forEach((x,i)=>{
 if(holiday&&x.event!==holiday-1||kid.value&&kid.value!==x.child||statusFilter.selectedIndex&&+!!x.done!==statusFilter.selectedIndex-1)return
 let card=el('article',''),pic=el('figure','🎁'),link=el('a',x.url.includes('ozon.')?'Ozon ↗':'Wildberries ↗'),foot=el('footer',''),check=el('button',x.done?'✓ Заказано':'○ Нужно купить')
 const source=x.img||knownPhoto(x.url)
 if(/^(https:\/\/|data:image\/jpeg;base64,)/.test(source)){let img=new Image();img.referrerPolicy='no-referrer';img.onerror=()=>pic.textContent='🎁';img.src=source;pic.replaceChildren(img)}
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
 $('h2').textContent=login?'Вход для семьи':i<0?'Новый подарок':'Изменить подарок'
 let x=items[i];$('#title').value=x?.name||'';$('#url').value=x?.url||'';$('#child').value=x?.child||kid.value;$('#event').selectedIndex=x?.event??Math.max(0,holiday-1)
 $('#save').textContent=login?'Войти':'Сохранить';clearTimeout(timer);auto='';suggestion='';lastUrl='';preview.replaceChildren();dlg.showModal()
}
auth.onclick=()=>{if(busy)return;if(token){token='';localStorage.removeItem('darimSession');render()}else openForm(-1,true)}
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
 if(!editing){token=$('#key').value;if(!token)throw Error('Введите пароль');token=await worker({action:'login',password:token});localStorage.setItem('darimSession',token);render()}
 else{
 let name=$('#title').value.trim(),url=$('#url').value.trim(),child=$('#child').value.trim(),event=$('#event').selectedIndex,file=$('#file').files[0],x=items[index]
 if(!valid(url))throw Error('Введите HTTPS-ссылку на Ozon или Wildberries')
 let direct=$('#direct').value.trim()
 if(direct&&!/^https:\/\//i.test(direct))throw Error('Нужна HTTPS-ссылка на изображение')
 if(direct&&!file&&!await loads(direct))throw Error('Изображение не открылось. Проверьте адрес фото.')
 let img=file?await resize(file):direct||(x?.url===url?x.img:'')
 if(API&&(!img||!name)){let photo=await lookup(url);img=img||photo}
 if(url!==$('#url').value.trim())throw Error('Ссылка изменилась. Сохраните ещё раз.')
 name=$('#title').value.trim()||suggestion||fallback(url)
 if(!name)throw Error('Магазин не передал название. Введите его вручную.')
 let next=items.slice(),gift={name,url,child,event,img,done:x?.done||false}
 if(x)next[index]=gift;else next.unshift(gift)
 await commit(next);kid.value='';statusFilter.selectedIndex=0;$('nav button').click()
 }
 dlg.close()
 }catch(err){if(!editing)token='';$('#error').textContent=err.message}finally{busy=false;$('#save').disabled=false}
}
render();refresh().catch(e=>note.textContent=e.message)


if(API)setInterval(()=>{if(!busy&&!dlg.open&&!document.hidden)refresh().catch(()=>{})},30000)


const preview=el('div','')
$('#url').parentElement.after(preview)
let lastUrl,pending,timer,auto='',suggestion=''
const field=$('#title')
field.oninput=()=>auto=''
function suggest(url,text){
 if(!dlg.open||$('#url').value.trim()!==url||typeof text!=='string')return
 let value=text.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/\s+/g,' ').replace(/\s+(?:купить (?:на|по)|[|–—-] (?:Ozon|Wildberries)).*$/i,'').trim().slice(0,120)
 if(!value||/^(ozon|wildberries|доступ ограничен|проверка|подтвердите|just a moment|captcha|ошибка|вход|access denied)/i.test(value))return
 suggestion=value
 if(!field.value.trim()||field.value===auto)field.value=auto=value
}
function fallback(url){
 let u=new URL(url)
 if(!u.hostname.includes('ozon.'))return ''
 let part=u.pathname.match(/\/product\/(.+?)-\d+\/?$/)?.[1]
 if(!part)return ''
 try{part=decodeURIComponent(part)}catch{return ''}
 const map={tsk:"тск",rul:"руль",dlya:"для",shch:'щ',sch:'щ',zh:'ж',kh:'х',ts:'ц',ch:'ч',sh:'ш',yu:'ю',ya:'я',yo:'ё',yy:'ый',iy:'ий',a:'а',b:'б',v:'в',g:'г',d:'д',e:'е',z:'з',i:'и',y:'й',k:'к',l:'л',m:'м',n:'н',o:'о',p:'п',r:'р',s:'с',t:'т',u:'у',f:'ф',h:'х'}
 let words=part.split('-').map(w=>/^(lego|apple|iphone|xiaomi|sony|samsung|nike|minecraft|playstation|nintendo|hot|wheels|barbie|disney|star|wars|technic|city)$|[0-9wqx]/i.test(w)?w:map[w]||w.replace(/tsk|shch|sch|zh|kh|ts|ch|sh|yu|ya|yo|yy|iy|./g,c=>map[c]||c)).join(' ')
 return (words.charAt(0).toUpperCase()+words.slice(1)).slice(0,120)
}
function lookup(url){
 if(lastUrl===url&&pending)return pending
 lastUrl=url
 return pending=findPhoto(url)
}
async function findPhoto(url){
 if(knownPhoto(url)){suggest(url,'Детский руль Гонщик / звуковые эффекты / игрушка для малышей');return knownPhoto(url)}
 let img=''
  if(!img&&new URL(url).hostname.includes('wildberries.')){
 let id=url.match(/catalog\/(\d+)/i)?.[1],v=Math.floor(id/100000),n=[143,287,431,719,1007,1061,1115,1169,1313,1601,1655,1919,2045,2189,2405,2621,2837,3053,3269,3485,3701,3917,4133,4349,4565,4781,4997,5213,5429,5645].findIndex(a=>v<=a)+1
 if(id&&n)img='https://basket-'+String(n).padStart(2,'0')+'.wbbasket.ru/vol'+v+'/part'+Math.floor(id/1000)+'/'+id+'/images/big/1.webp'
 }

 if(img){
 const card=await fetch(img.split('/images/')[0]+'/info/ru/card.json',{signal:AbortSignal.timeout(3500)}).then(r=>r.json()).catch(()=>null)
 if(card?.imt_name)suggest(url,card.imt_name)
 if(await loads(img)&&card?.imt_name)return img
 }
 const backup=img||knownPhoto(url)
 const data=await worker({action:'details',url}).catch(()=>({}))
 suggest(url,data.title)
 img=data.img||backup
 if(img&&img.startsWith('https://')&&await loads(img))return img
 if(document.documentElement.dataset.darimHelper&&$('#url').value.trim()===url){
 preview.textContent='Открываем карточку в фоновой вкладке…'
 return new Promise(resolve=>{
 const finish=src=>{window.removeEventListener('darim-result',receive);resolve(src)}
 const receive=e=>{if(e.detail?.url===url){suggest(url,e.detail.title);finish(e.detail.src||'')}}
 window.addEventListener('darim-result',receive)
 setTimeout(()=>finish(''),20000)
 window.dispatchEvent(new Event('darim-photo'))
 })
 }
 return ''
}
function loads(src){return new Promise(resolve=>{
 const pic=new Image();pic.referrerPolicy='no-referrer'
 pic.onload=()=>resolve(true);pic.onerror=()=>resolve(false)
 setTimeout(()=>resolve(false),4000);pic.src=src
})}
$('#url').oninput=()=>{
 clearTimeout(timer);preview.replaceChildren()
 if(auto&&field.value===auto)field.value=''
 field.placeholder='Подставится по ссылке';auto=suggestion=''
 const raw=$('#url').value
 const url=raw.match(/https:\/\/[^\s]+/i)?.[0]||''
 if(valid(url))$('#url').value=url
 if(!valid(url)||!API)return
 suggest(url,raw.split(url)[0].trim()||fallback(url))
 preview.textContent='Ищем данные товара…'
 timer=setTimeout(async()=>{
 let src=await lookup(url);if(!suggestion&&!field.value.trim())field.placeholder='Название не найдено'
 if(!dlg.open||$('#url').value.trim()!==url)return
 if($('#file').files.length||$('#direct').value)return
 if(!src){preview.textContent='Магазин не отдал фото. Вставьте картинку через Ctrl+V или выберите файл.'
 if(!document.documentElement.dataset.darimHelper){let link=el('a','Автофото для Chrome и Edge');link.href='photo-helper.zip';link.download='photo-helper.zip';preview.append(el('br',''),link)}
 return}
 const pic=new Image();pic.referrerPolicy='no-referrer';pic.src=src;pic.style.height='110px';preview.replaceChildren(pic)
 },450)
}

function showCustom(src){
 const pic=new Image();pic.referrerPolicy='no-referrer';pic.style.height='110px'
 pic.onerror=()=>preview.textContent='Не удалось открыть фото'
 pic.src=src;preview.replaceChildren(pic)
}
$('#file').onchange=async()=>{let file=$('#file').files[0];if(file){$('#direct').value='';showCustom(await resize(file))}}
$('#direct').oninput=e=>{if(/^https:\/\//.test(e.target.value)){$('#file').value='';showCustom(e.target.value)}}
document.addEventListener('paste',e=>{
 if(!dlg.open||!editing)return
 let file=e.clipboardData.files[0]
 if(!file?.type.startsWith('image/'))return
 e.preventDefault();let dt=new DataTransfer();dt.items.add(file);$('#file').files=dt.files;$('#file').onchange()
})


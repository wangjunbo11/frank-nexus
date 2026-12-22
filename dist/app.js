'use strict';
const $=s=>document.querySelector(s), cats=['资料总览','Nexus综述','前沿文献','研究方法','数据资源','现实案例','政策报告','已核书目','待核文献'],icons=['◫','▤','⌕','⌘','▦','◎','▧','≡','◷'];let pool=[],limit=18;let data=[],notes=[],policyScope='全部政策',datasetScope='全部数据',category='资料总览',favorites=false;
const read=(key,defaultValue)=>{try{return JSON.parse(localStorage.getItem(key))||defaultValue}catch{return defaultValue}};let stars=new Set(read('frank-stars',[]));const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const url=x=>{try{const u=new URL(x);return ['https:','http:'].includes(u.protocol)?u.href:'#'}catch{return '#'}};const all=()=>data;
function download(){const b=new Blob([JSON.stringify(all(),null,2)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='catalog.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}

function options(id,items,label){
 const el=$('#'+id),old=el.value,counts=new Map();
 for(const x of items)counts.set(x,1+(counts.get(x)||0));
 const keys=[...counts.keys()];
 if(id==='year')keys.sort((a,b)=>Number(b)-Number(a));
 el.innerHTML='<option value="">'+label+'</option>'+keys.map(x=>'<option value="'+esc(x)+'">'+esc(x==='0'?'未标年份':x)+' · '+counts.get(x)+'</option>').join('');
 if(counts.has(old))el.value=old;
 return el.value;
}
const groupOf=x=>category==='研究方法'?x.families||['未分类']:category==='前沿文献'?x.themes||['未分类']:['已核书目','待核文献'].includes(category)?[x.auditStage||x.reviewQueue]:x.groups||x.themes||['未分类'];
function reset(){
 for(const id of ['year','group','search','topic','sort'])$('#'+id).selectedIndex=0;
 $('#search').value='';policyScope='全部政策';datasetScope='全部数据';limit=18;
}
function draw(list,card){
 $('#count').textContent=list.length+(category==='已核书目'?' 篇 · 仅核书目，主题据题名初分':category==='待核文献'?' 条 · 需复核':' 条资料');
 $('#results').innerHTML=list.slice(0,limit).map(card).join('')||'<p class="empty">暂无匹配结果，请调整筛选。</p>';
 $('#more').hidden=limit>=list.length;
 $('#more').textContent='加载更多 · 余 '+Math.max(0,list.length-limit)+' 条';
}
function render(more=false){
 if(more!==true)limit=18;
 const review=category==='Nexus综述',indexed=category==='已核书目',pending=indexed||category==='待核文献';
 for(const id of ['topic','sort','year'])$('#'+id).hidden=review;
 $('#more').hidden=true;$('#mapping').hidden=!indexed;
 $('#context').href=category==='现实案例'?'cases.html':category==='研究方法'?'research/index.html':'analysis.html';
 $('#context').textContent=category==='现实案例'?'案例时间线 ↗':category==='研究方法'?'研究方法与选题 ↗':'查看文献分析 ↗';
const a=all();$('#nav').innerHTML=cats.map((c,i)=>`<button data-cat="${c}" class="${c===category?'active':''}"><span>${icons[i]}</span>${c}<small>${c==='资料总览'?a.length:c==='Nexus综述'?notes.length:c==='已核书目'?pool.filter(x=>x.indexTopics).length:c==='待核文献'?pool.filter(x=>!x.indexTopics).length:a.filter(x=>x.categories.includes(c)).length}</small></button>`).join('');$('#chips').innerHTML=cats.filter(c=>c!=='Nexus综述').map(c=>`<button data-cat="${c}" class="${c===category?'active':''}">${c==='资料总览'?'全部资料':c}</button>`).join('');$('#crumb').textContent=category;$('#heading').textContent=favorites?'我的收藏':category==='资料总览'?'研究资料':category;$('#stats').innerHTML=[['收录文献',a.filter(x=>x.categories.some(c=>['前沿文献','研究方法'].includes(c))).length],['方法文献',a.filter(x=>x.categories.includes('研究方法')).length],['开放数据入口',a.filter(x=>x.categories.includes('数据资源')).length],['已核书目',pool.filter(x=>x.indexTopics).length]].map(([t,n])=>`<div class="stat"><strong>${n}<span> / </span></strong><span>${t}</span></div>`).join('');$('#policy-filters').hidden=category!=='政策报告';$('#dataset-filters').hidden=category!=='数据资源';document.querySelectorAll('[data-dataset]').forEach(b=>b.classList.toggle('active',b.dataset.dataset===datasetScope));document.querySelectorAll('[data-scope]').forEach(b=>b.classList.toggle('active',b.dataset.scope===policyScope));const q=$('#search').value.trim().toLowerCase();
 const base=(pending?pool.filter(x=>Boolean(x.indexTopics)===indexed):a).filter(x=>(pending||category==='资料总览'||x.categories.includes(category))&&(!favorites||stars.has(x.id)));
 const year=options('year',base.map(x=>String(x.year||0)),'全部年份');
 const group=options('group',review?notes.map(p=>p.title):base.flatMap(groupOf),review?'全部篇章':pending?'核验进度':category==='研究方法'?'方法家族':'全部分类');
 const topic=options('topic',base.flatMap(x=>x.tags),indexed?'题名主题':pending?'检索批次':'全部主题');

if(category==='Nexus综述'){const n=notes.filter(p=>(!group||group===p.title)&&JSON.stringify(p).toLowerCase().includes(q));$('#count').textContent=`${n.length} 个 Part · ${n.reduce((a,p)=>a+p.chapters.length,0)} 章`;$('#results').innerHTML=n.map(p=>`<article class="card part-card"><div class="meta">NEXUS REVIEW</div><h3><a href="reviews/${esc(p.id)}.html">${esc(p.title)}</a></h3><div class="chapter-list">${p.chapters.map(c=>`<a href="reviews/${esc(c.id)}.html"><span>第 ${c.number} 章</span><strong>${esc(c.title)}</strong><small>${c.sections.length} 节 ↗</small></a>`).join('')}</div><div class="cardbottom"><a href="reviews/${esc(p.id)}.html">浏览本 Part ↗</a></div></article>`).join('')||'<p class="empty">没有找到相关章节。</p>';return}

let list=base.filter(x=>(!year||String(x.year||0)===year)&&(!group||groupOf(x).includes(group))&&(!topic||x.tags.includes(topic))&&
 (category!=='数据资源'||datasetScope==='全部数据'||x.datasetType===datasetScope)&&
 (category!=='政策报告'||policyScope==='全部政策'||x.scope===policyScope)&&JSON.stringify(x).toLowerCase().includes(q));
if($('#sort').value!=='default')list.sort((a,b)=>$('#sort').value==='new'?b.year-a.year:a.year-b.year);if(indexed){
 const counts=new Map();
 for(const x of list)for(const t of x.indexTopics)counts.set(t,(counts.get(t)||0)+1);
 $('#mapping').innerHTML='<section class="panel" style="margin:0 0 18px"><h3>书目主题分布</h3><p>按题名关键词初分，同一篇可涉及多项主题。此处只统计已核书目，尚未纳入正式文献综合。点击主题可筛选。</p>'+
 [...counts].sort((a,b)=>b[1]-a[1]).map(([t,n])=>'<button class="bar" data-browse="'+esc(t)+'"><span>'+esc(t)+'</span><i style="width:'+n*100/list.length+'%"></i><b>'+n+' 篇</b></button>').join('')+'</section>';
}
if(pending)return draw(list,x=>`<article class="card"><div class="meta">${esc(x.auditStage||x.reviewQueue)} · ${x.year} · ${esc(x.tags.join(' / '))}</div><h3>${esc(x.title)}</h3><p>${esc(x.authors?.slice(0,3).join(", "))}${x.authors?.length>3?" 等":""}</p><div class="journal">${esc(x.journal)}</div><div class="cardbottom">${x.metadataSource?'<a href="'+esc(url(x.metadataSource))+'" target="_blank" rel="noopener">Crossref 书目 ↗</a>':'发现于 '+esc(x.discovered)} <a href="${esc(url(x.url))}" target="_blank" rel="noopener">查看 DOI ↗</a></div></article>`);
draw(list,x=>`<article class="card"><button class="star" data-star="${esc(x.id)}" aria-label="收藏 ${esc(x.title)}" aria-pressed="${stars.has(x.id)}">${stars.has(x.id)?'★':'☆'}</button><div class="meta"><span class="badge">${esc(x.categories.join(' · '))}${x.datasetType?' · '+esc(x.datasetType):''}${x.articleType?' · '+esc(x.articleType):''}</span><span>${x.year||'未标年份'}</span></div><h3>${esc(x.title)}</h3>${x.abstract?.text?`<details class="abstract" open><summary>摘要 · ${esc(x.abstract.kind||'中文概述')}</summary><p>${esc(x.abstract.text)}</p></details>`:`<p>${esc(x.summary)}</p>`}<div>${[...new Set([...groupOf(x),...x.tags])].map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div><div class="journal">${esc(x.journal)}</div><div class="cardbottom"><button data-detail="${esc(x.id)}">查看导读 ↗</button><a href="${esc(url(x.url))}" target="_blank" rel="noopener noreferrer">官方来源 ↗</a></div></article>`)}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.browse){$('#topic').value=b.dataset.browse;render()}if(b.dataset.dataset){datasetScope=b.dataset.dataset;render()}if(b.dataset.scope){policyScope=b.dataset.scope;render()}if(b.dataset.cat){category=b.dataset.cat;favorites=false;reset();render();$('#library').scrollIntoView()}if(b.dataset.star){stars.has(b.dataset.star)?stars.delete(b.dataset.star):stars.add(b.dataset.star);localStorage.setItem('frank-stars',JSON.stringify([...stars]));render()}if(b.dataset.detail){const x=all().find(x=>x.id===b.dataset.detail);$('#detailbody').innerHTML=`<p class="eyebrow">${esc(x.id)} · ${esc(x.categories.join(' / '))}</p><h2>${esc(x.title)}</h2><p>${esc(x.journal)} ${x.year||''}${x.articleType?' · '+esc(x.articleType):''}</p>${x.abstract?.text?`<section class="abstract-full"><h3>摘要 · ${esc(x.abstract.kind||'中文概述')}</h3><p>${esc(x.abstract.text)}</p></section>`:''}${x.analysis?Object.entries({background:'研究背景',methods:'研究方法',conclusions:'主要结论',implications:'研究启示'}).map(([k,t])=>`<section class="analysis-section"><h3>${t}</h3><p>${esc(x.analysis[k])}</p></section>`).join(''):`<h3>资料导读</h3><div class="reading">${esc(x.summary)}</div>`}${x.dataDetails?`<h3>${esc(x.datasetType||'数据说明')}</h3><dl class="data-details">${Object.entries(x.dataDetails).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`:''}${x.relatedDataIds?.length?`<p>关联数据：${x.relatedDataIds.map(id=>`<a href="data/${esc(id)}.html">${esc(all().find(r=>r.id===id)?.title||id)}</a>`).join('、')}</p>`:''}${x.relatedLiteratureIds?.length?`<p>关联文献：${x.relatedLiteratureIds.map(id=>`<a href="literature/${esc(id)}.html">${esc(all().find(r=>r.id===id)?.title||id)}</a>`).join('、')}</p>`:''}${x.scope?`<p>政策范围：${esc(x.scope)}</p>`:''}${x.datasetType?`<p><a href="data/${esc(x.id)}.html">打开数据说明页面 ↗</a></p>`:''}${x.id.startsWith('L')?`<p><a href="literature/${esc(x.id)}.html">打开独立精读页面 ↗</a></p>`:''}<a class="primary" href="${esc(url(x.url))}" target="_blank" rel="noopener noreferrer">访问官方来源 ↗</a>`;$('#detail').showModal()}if(b.classList.contains('close'))b.closest('dialog').close()});
$('#saved').onclick=()=>{favorites=!favorites;category='资料总览';reset();render()};$('#export').onclick=download;for(const id of ['search','topic','sort','year','group'])$('#'+id).addEventListener(id==='search'?'input':'change',render);

$('#reset').onclick=()=>{reset();render()};
$('#more').onclick=()=>{limit+=18;render(true)};
Promise.all([fetch('catalog.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('目录加载失败');return r.json()}),fetch('reviews.json',{cache:'no-cache'}).then(r=>r.json()),fetch('candidates.json',{cache:'no-cache'}).then(r=>r.json()).catch(()=>[])]).then(([a,n,c])=>{data=a;notes=n;pool=c.map(x=>({...x,tags:x.indexTopics||[x.batch||'早期检索']}));if(location.hash==='#bibliography')category='已核书目';if(location.hash==='#pending')category='待核文献';render();if(['#bibliography','#pending'].includes(location.hash))$('#library').scrollIntoView()}).catch(e=>{$('#results').innerHTML=`<p class="empty">${esc(e.message)}。请通过网站服务器访问，避免直接双击 HTML。</p>`});

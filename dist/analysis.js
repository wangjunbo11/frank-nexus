'use strict';
const by=id=>document.getElementById(id);
const safe=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const topics=[
 ['水资源与灌溉','灌溉效率提高，流域就一定省水吗？',[
 ['009 006','田间效率改善可以减少部分用水，但灌溉面积扩大、种植结构改变会抵消节水。考察流域净耗水时，还需追踪回归水和节余水去向。'],
 ['010 012','激励的效果因地而异。印度两个地区的施水量结果不同，中国西部水价研究则指向节余水再利用规则。两者的指标与制度不同，不能直接比较政策强度。'],
 ['042 044','干旱地区扩灌可能增加地下水压力。情景研究提示，限制超采时配合农业研发和降水管理，可能缓解粮价压力。历史关联与未来情景回答的是两个问题。']]],
 ['能源转型','农业和光伏怎样协同？',[
 ['003 013','养殖与发电共址有空间复用潜力，农地直接转用却可能减少作物产出。评价协同时，应先区分共址和土地替代。'],
 ['028 054','风光集中出力可能降低同类电源市场价值，灵活灌溉可把需求移向可再生电力充足时段。电价收益与模拟减排需分别检验。']]],
 ['粮食与农业','为什么仅预测平均产量还不够？',[
 ['034 055','美国作物研究观察到高温阈值以上的损失更陡。全球模型进一步显示贸易和生产转移会改变福利损失，因此单产变化不能直接换算为居民福利。'],
 ['016 039','收入分布会改变膳食需求预测，环境压力还取决于生产技术和损耗。需求变化不能按相同比例折算成用地或用水变化。']]],
 ['气候风险与适应','全球气候情景怎样转为地方方案？',[
 ['037 047','情景可帮助界定可行措施，路径规划则明确何时转换措施。制度条件和监测信号会影响行动顺序，案例路径不能直接照搬。'],
 ['034 042','热暴露和长期干旱分别影响作物产出、灌溉选择。适应可能缓解当期损失，也可能把风险转移到含水层。']]],
 ['碳排放与环境足迹','数据中心的影响该在哪里核算？',[
 ['046 036','美国服务器情景研究提示需要计入发电端间接用水。中国城市电力数据说明细尺度核算可能依赖模型估算。两者可用于设计核算边界，不能跨国直接拼接数值。'],
 ['023 038','水源分类和供应链约束都会影响环境归因。应分别报告绿水、蓝水和污染指标，并测试部门热点对情景设定的敏感性。']]],
 ['贸易与供应链','最终需求的环境代价落在哪里？',[
 ['001 018','消费与上游资源压力可能分处不同地区。省际分析提示供给地承担环境负担，供应链分解则帮助寻找干预部门。'],
 ['033 038','历史投入产出表可以追踪生产与消费联系。对未来结构施加不同约束时，部门热点排序可能改变，需同时给出基准表和情景范围。']]],
 ['政策与分配效应','平均效应掩盖了谁的负担？',[
 ['032 039','电网成本分摊研究揭示城乡负担差异，食品需求模型显示按收入分组会改变预测。分组分析很重要，但前者考察电费负担，后者模拟热量需求。'],
 ['043 044','作物间水资源边际价值差异提示配置空间。限制地下水开采也可能通过粮价影响消费者，效率和粮食可负担性应同时报告。']]],
 ['方法与基础数据','预测准确能否证明政策有效？',[
 ['036 051','城市电力估算和公众诉求文本研究提供了细尺度指标。拟合表现、指标有效性与政策效果是不同的检验对象。'],
 ['041 049','广义随机森林用于刻画异质性，多期双重差分适合分批实施的政策。应用前需分别说明识别条件与对照组，模型本身不提供政策效果证据。']]]
];
let papers=[], filters=new URLSearchParams(location.search);
const dims={themes:'主题',year:'年份',regions:'研究地区',families:'方法',journal:'期刊',depth:'精读状态',access:'配套数据'};
const values=(p,k)=>Array.isArray(p[k])?p[k]:[String(p[k]||'未标注')];
function tally(list,k){
 const out=new Map();
 for(const p of list)for(const v of values(p,k))out.set(v,1+(out.get(v)||0));
 return [...out].sort((a,b)=>b[1]-a[1]);
}
function apply(k,v){
 if(k==='reset')filters=new URLSearchParams();
 else if(v)filters.set(k,v);else filters.delete(k);
 history.replaceState(null,'',location.pathname+'?'+filters);
 show();
}
function hit(k,v,label){return '<button class="bar" data-key="'+k+'" data-val="'+safe(v)+'">'+label+'</button>'}
function rank(id,title,list,k,desc){
 const rows=tally(list,k);
 by(id).innerHTML='<h3>'+title+'</h3><p>'+desc+'</p>'+rows.slice(0,9).map(([v,n])=>hit(k,v,'<span>'+safe(v)+'</span><i style="width:'+100*n/rows[0][1]+'%"></i><b>'+n+' 篇</b>')).join('');
}
function show(){
 const matches=(p,skip)=>Object.keys(dims).every(k=>skip===k||!filters.get(k)||values(p,k).includes(filters.get(k)));
 const list=papers.filter(p=>matches(p));
 by('filters').innerHTML=Object.entries(dims).map(([k,label])=>{
 const options=tally(papers.filter(p=>matches(p,k)),k);
 if(k==='year')options.sort((a,b)=>b[0]-a[0]);
 if(filters.get(k)&&!options.some(([v])=>v===filters.get(k)))options.push([filters.get(k),0]);
 return '<select aria-label="'+label+'" data-key="'+k+'"><option value="">全部'+label+'</option>'+options.map(([v,n])=>'<option value="'+safe(v)+'" '+(filters.get(k)===v?'selected':'')+'>'+safe(v)+' · '+n+'</option>').join('')+'</select>'
 }).join('')+'<button data-key="reset">清除筛选</button><a href="#evidence">查看结论 ↓</a>';
 by('size').textContent='已选 '+list.length+' / '+papers.length+' 篇　·　精读 '+list.filter(p=>p.reading?.length).length+' 篇　·　关联数据 '+list.filter(p=>p.relatedDataIds?.length).length+' 篇';
 const ids=new Set(list.map(p=>p.id));
 let opened=false;
 by('claims').innerHTML=topics.map(([t,q,items])=>{
 if(filters.get('themes')&&filters.get('themes')!==t)return '';
 const notes=items.map(([s,text])=>{
 const refs=s.split(' ').map(x=>'L'+x);
 if(!refs.every(x=>ids.has(x)))return '';
 return '<p>'+text+'</p>'+refs.map(x=>'<a href="#'+x+'">'+x+' ↓</a>').join('');
 }).join('');
 if(!notes)return '';
 const open=opened?'':' open';opened=true;
 return '<details'+open+'><summary>'+t+'　·　'+q+'</summary>'+notes+'</details>'
 }).join('')||'<p>当前组合没有完整覆盖已整理的综合判断。请查看下方逐篇结论，或放宽筛选。</p>';
 const years=[...new Set(list.map(p=>p.year))].sort((a,b)=>b-a);
 const start=Math.min(...papers.map(p=>p.year)),end=Math.max(...papers.map(p=>p.year));
 const series=Array.from({length:end-start+1},(_,i)=>list.filter(p=>p.year===start+i).length);
 by('annual').innerHTML=series.map((n,i)=>'<button data-key="year" data-val="'+(start+i)+'" '+(n?'':'disabled')+' aria-label="'+(start+i)+' 年 '+n+' 篇"><b>'+(n||'')+'</b><i style="height:'+Math.max(1,n*105/Math.max(1,...series))+'px"></i><small>'+(start+i)+'</small></button>').join('');
 by('annual').scrollLeft=by('annual').scrollWidth;
 const rows=tally(list,'themes').map(([v,n])=>[v,n,years.map(y=>list.filter(p=>p.year===y&&p.themes.includes(v)).length)]);
 const max=Math.max(1,...rows.flatMap(r=>r[2]));
 by('matrix').innerHTML=!list.length?'暂无匹配文献':'<table><thead><tr><th>主题 / 年</th><th>合计</th>'+years.map(y=>'<th><button data-key="year" data-val="'+y+'">'+y+'</button></th>').join('')+'</tr></thead><tbody>'+rows.map(([t,n,counts])=>'<tr><th><button data-key="themes" data-val="'+safe(t)+'">'+safe(t)+'</button></th><td>'+n+'</td>'+counts.map((c,i)=>'<td>'+(c?'<button data-key="themes" data-val="'+safe(t)+'" data-year="'+years[i]+'" aria-label="'+safe(t)+' '+years[i]+'年 '+c+'篇" style="background:rgba(18,96,74,'+(.12+.88*c/max)+');color:'+(c/max>.52?'white':'#153d32')+'">'+c+'</button>':'·')+'</td>').join('')+'</tr>').join('')+'<tr><th>独立文献</th><td>'+list.length+'</td>'+years.map(y=>'<td>'+list.filter(p=>p.year===y).length+'</td>').join('')+'</tr></tbody></table>';
 const y=Math.max(...papers.map(p=>p.year));
 const periods=[y-5,y-2].map(start=>list.filter(p=>p.year>=start&&p.year<start+3));
 const [a,b]=periods;
 by('shift').innerHTML='<h3>主题占比变化</h3><p>'+(y-5)+'–'+(y-3)+' 年（'+a.length+' 篇） → '+(y-2)+'–'+y+' 年（'+b.length+' 篇）</p>'+
 (a.length&&b.length?rows.map(([t])=>{
 const [u,v]=periods.map(g=>100*g.filter(p=>p.themes.includes(t)).length/g.length);
 return [t,u,v,v-u]}).sort((x,y)=>y[3]-x[3]).map(([t,u,v,d])=>hit('themes',t,'<span>'+safe(t)+'</span><span>'+u.toFixed(0)+'% → '+v.toFixed(0)+'%</span><b style="color:'+(d<0?'#a5552d':'#20705d')+'">'+(d>0?'+':'')+d.toFixed(1)+'</b>')).join(''):'两个时段都需要样本才能比较。')+'<p>变化单位为百分点。基数较小，受本站选文和当年收录进度影响，仅描述库内构成。</p>';
 rank('methods','研究方法',list,'families','按方法家族多选计数，点击筛选。');
 rank('geo','研究国家与范围',list,'regions','依据研究对象标注，可重叠。未明确者单列，不推断作者国籍。');
 rank('journals','期刊分布',list,'journal','显示篇数前九位，全部期刊可在顶部筛选。');
 by('papers').innerHTML=list.slice().sort((a,b)=>b.year-a.year).map(p=>'<article class="paper" id="'+p.id+'"><div class="stamp">'+p.id+'　'+p.year+' · '+safe(p.journal)+' · '+p.depth+' · '+safe(p.status)+'</div><a href="literature/'+p.id+'.html">'+safe(p.title)+' ↗</a><p>'+safe(p.analysis.conclusions)+'</p><small>'+safe(p.analysis.implications)+'</small></article>').join('')||'暂无匹配结果';
}
document.addEventListener('change',e=>{if(e.target.dataset.key)apply(e.target.dataset.key,e.target.value)});
document.addEventListener('click',e=>{const b=e.target.closest('button[data-key]');if(!b)return;if(b.dataset.year)filters.set('year',b.dataset.year);apply(b.dataset.key,b.dataset.val);by('filters').scrollIntoView()});
fetch('catalog.json').then(r=>r.json()).then(a=>{
 papers=a.filter(p=>p.id.startsWith('L')).map(p=>({...p,themes:p.themes||['未标注'],depth:p.reading?.length?'有精读':'仅导读',access:p.relatedDataIds?.length?'有关联数据':'暂无关联数据'}));
 show();
}).catch(e=>by('size').textContent='加载失败，请刷新。'+e.message);

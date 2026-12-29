(() => {
'use strict';
const categories=["国内时政","国际局势","宏观经济","金融投资","产业发展","人工智能","软件研发","前沿科技","商业趋势"];
const date=document.getElementById('edition'), full=document.getElementById('full-edition'), news=document.getElementById('news'), filters=document.getElementById('filters'), count=document.getElementById('daily-count');
let active='全部', items=[], request=0;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const safeUrl=(value,base)=>{try{const u=new URL(value,base);return ['http:','https:'].includes(u.protocol)?u.href:null}catch{return null}};
function showFilters(){
  filters.replaceChildren();
  const names=['全部',...categories,...new Set(items.map(x=>x.category).filter(x=>!categories.includes(x)))];
  names.forEach(name=>{const b=el('button','filter',name);b.type='button';b.setAttribute('aria-pressed',String(active===name));b.append(el('span','',String(name==='全部'?items.length:items.filter(x=>x.category===name).length)));b.onclick=()=>{active=name;showFilters();render()};filters.append(b)});
}
function render(){
  news.replaceChildren();const list=active==='全部'?items:items.filter(x=>x.category===active);
  if(!list.length){news.append(el('p','empty',active==='全部'?'此日期暂未有入选新闻。':'该领域当日暂未有达到筛选门槛的新闻。'));return}
  list.forEach(item=>{
    const article=el('article'), meta=el('div','article-meta');meta.append(el('span','category',item.category));
    if(item.score)meta.append(el('span','score',item.score+'/10'));
    const h=el('h2'), a=el('a','',item.title);a.href=item.detail;h.append(a);article.append(meta,h);
    if(item.summary)article.append(el('p','summary',item.summary));
    const links=el('div','article-actions');const detail=el('a','','阅读分析');detail.href=item.detail;links.append(detail);
    if(item.original){const source=el('a','','原文');source.href=item.original;source.target='_blank';source.rel='noopener noreferrer';links.append(source)}
    article.append(links);news.append(article);
  });
}
function parseDigest(doc,url){
 const main=doc.querySelector('main#content, #content, .main-content');if(!main)return [];
 let category='其他资讯';const result=[];
 for(const heading of main.querySelectorAll('h2,h3')){
   if(heading.tagName==='H2'){category=heading.textContent.trim();continue}
   const link=heading.querySelector('a[href]');if(!link)continue;
   let anchor=heading.id;const prev=heading.previousElementSibling;if(prev){const before=prev.matches('a[id]')?prev:prev.querySelector('a[id]');if(before)anchor=before.id}
   const score=heading.textContent.match(/(?:⭐\uFE0F?\s*)?(\d+(?:\.\d+)?)\s*\/\s*10/);
   let summary='',sib=heading.nextElementSibling;
   while(sib&&!['H2','H3','HR'].includes(sib.tagName)){if(sib.tagName==='P'&&!/^(rss|github|hackernews|google_news|reddit|telegram)\s*·/i.test(sib.textContent.trim())){summary=sib.textContent.trim();if(summary)break}sib=sib.nextElementSibling}
   const detail=new URL(url,location.href);if(anchor)detail.hash=anchor;
   result.push({category,title:link.textContent.trim(),score:score?.[1],summary,detail:detail.href,original:safeUrl(link.getAttribute('href'),detail.href)});
 }return result;
}
async function load(){
 const token=++request;active='全部';items=[];filters.replaceChildren();
 if(!date.value){count.textContent='暂无日报';full.hidden=true;render();return}
 full.href=date.value;full.hidden=false;count.textContent='正在读取日报';news.replaceChildren(el('p','empty','正在读取新闻…'));
 try{const response=await fetch(date.value);if(!response.ok)throw Error('无法读取日报');const doc=new DOMParser().parseFromString(await response.text(),'text/html');if(token!==request)return;
 items=parseDigest(doc,response.url);const intro=doc.querySelector('#content blockquote, .main-content blockquote')?.textContent.trim();
 count.textContent=intro||('当日共 '+items.length+' 条入选新闻');showFilters();render();
 }catch{if(token!==request)return;count.textContent='读取失败';news.replaceChildren(el('p','empty','暂时无法读取该日期，请点击完整日报重试。'));showFilters()}
}
date.addEventListener('change',load);load();
})();

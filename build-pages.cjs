const fs=require('node:fs');
const {createHash}=require('node:crypto');
const assetUrl=file=>file+'?v='+createHash('sha256').update(fs.readFileSync('dist/'+file)).digest('hex').slice(0,12);
const {importWorkbook}=require('./scripts/import-content.cjs');
const cms=importWorkbook(process.env.SITE_CMS_WORKBOOK||undefined);
const features=require('./dist/news/features.json');
for(const feature of features){
  const i=cms.news.findIndex(item=>item.id===feature.id);
  if(i<0)cms.news.push(feature);
  else cms.news[i]={...feature,...cms.news[i]};
}
fs.writeFileSync('dist/cms-data.json',JSON.stringify(cms,null,2)+'\n');
fs.writeFileSync('dist/cms-data.js','window.SITE_CMS = '+JSON.stringify(cms,null,2)+';\n');
const pages=[['index','home','首页'],['about','about','团队概况'],['research','research','科研方向'],['news','news','新闻动态'],['people','people','导师'],['students','students','学生'],['staff','staff','实验室工作人员'],['alumni','alumni','毕业生'],['publications','publications','论文与著作'],['archive','archive','学术成果'],['member','member','个人学术主页'],['results','results','科研成果'],['awards','awards','科研奖项'],['platforms','platforms','实验平台'],['contact','contact','联系与加入']];
for(const id of ['converter','eaf','process','carbon','resources','jets'])pages.push(['research-'+id,'research-detail','科研方向',id]);
for(const p of cms.faculty)pages.push(['profile-'+p.id,'profile','学术履历',p.id]);
for(const person of [...cms.students,...cms.alumni,...cms.staff].filter(person=>!person.demo))pages.push(['member-'+person.id,'member',person.name.zh+' · 学术主页',person.id]);
for(const n of cms.news)pages.push(['news-'+n.id,'article','新闻详情',n.id]);
pages.push(['news-update','article','新闻详情']);
// Remove only obsolete generated detail pages after an item is hidden or deleted.
const wanted=new Set(pages.map(p=>p[0]+'.html'));
for(const file of fs.readdirSync('dist'))if(/^(profile-|news-|member-)[a-z0-9-]+\.html$/.test(file)&&!wanted.has(file)&&/data-page="(?:profile|article|member)"/.test(fs.readFileSync('dist/'+file,'utf8')))fs.unlinkSync('dist/'+file);
const link=(href,zh,en)=>`<a href="${href}.html" data-zh="${zh}" data-en="${en}">${zh}</a>`;

const navLink=(href,zh,en)=>`<a href="${href}" data-zh="${zh}" data-en="${en}">${zh}</a>`;
const navGroup=(zh,en,items)=>`<details class="primary-nav-group"><summary data-zh="${zh}" data-en="${en}">${zh}</summary><div class="primary-nav-panel">${items.map(item=>navLink(...item)).join('')}</div></details>`;
const navigation=[
 navLink('index.html','首页','Home'),
 navGroup('团队','Team',[
  ['about.html','团队概况','Team overview'],['about.html#organization','组织架构','Organization'],['contact.html#contact-details','联系我们','Contact us']
 ]),
 navGroup('科研','Research',[
  ['research.html','科研方向','Research areas'],['platforms.html','实验平台','Facilities']
 ]),
 navGroup('成果','Outputs',[
  ['archive.html','论文与著作','Papers & books'],['archive.html?view=patents','专利库','Patents'],['archive.html?view=network','合作网络','Network'],['results.html','科研成果','Research achievements'],['awards.html','科研奖项','Awards']
 ]),
 navGroup('人员','People',[
  ['people.html','导师','Faculty'],['students.html','学生','Students'],['staff.html','实验室工作人员','Lab staff'],['alumni.html','毕业生','Alumni']
 ]),
 navLink('news.html','新闻','News'),navLink('contact.html','加入我们','Join us')
].join('');
const cssUrl=assetUrl('multipage.css'), cmsUrl=assetUrl('cms-data.js'), newsUrl=assetUrl('news/views.js'), siteUrl=assetUrl('site.js');
for(const [file,page,title,id='']of pages){
const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#062d42"><meta name="description" content="北京科技大学朱荣院士团队，绿色低碳炼钢与喷射冶金研究。"><title>${title} · 朱荣院士团队</title><link rel="stylesheet" href="style.css"><link rel="stylesheet" href="${cssUrl}"><link rel="stylesheet" href="academic.css"></head><body data-page="${page}" data-id="${id}"><a class="skip" href="#main">跳转到正文 / Skip to content</a>
<header><div class="utility"><a href="https://www.ustb.edu.cn/" target="_blank" rel="noopener">北京科技大学 <span>UNIVERSITY OF SCIENCE AND TECHNOLOGY BEIJING</span></a><div>${link('platforms','实验平台','Facilities')}${link('contact','联系与合作','Connect')}<button id="language" aria-label="Switch language to English">EN</button></div></div><div class="nav-wrap"><a class="brand" href="index.html" aria-label="团队主页 / Team home"><svg viewBox="0 0 52 52" aria-hidden="true"><path d="M6 39V14L26 3l20 11v25L26 50Z"/><path d="m15 31 11 7 11-7M15 21l11 7 11-7M26 12v26"/></svg><div><strong data-zh="朱荣院士团队" data-en="ZHU RONG GROUP">朱荣院士团队</strong><small data-zh="绿色低碳炼钢 · 喷射冶金" data-en="GREEN STEELMAKING · JET METALLURGY">绿色低碳炼钢 · 喷射冶金</small></div></a><nav id="navigation" aria-label="Main navigation">${navigation}</nav><button class="menu" id="menu" aria-label="打开导航 / Open navigation" aria-expanded="false">☰</button></div></header>
<main id="main"></main><footer><div class="footer-main"><div><strong data-zh="朱荣院士团队" data-en="ZHU RONG GROUP">朱荣院士团队</strong><p data-zh="绿色低碳炼钢 · 北京科技大学" data-en="Green & Low-Carbon Steelmaking · USTB">绿色低碳炼钢 · 北京科技大学</p></div><div>${link('contact','联系与加入','Contact & join')}<a href="https://icn.ustb.edu.cn/" target="_blank" rel="noopener" data-zh="碳中和研究院" data-en="Institute for Carbon Neutrality">碳中和研究院</a><a href="mailto:zhurong1201@126.com">zhurong1201@126.com</a></div></div><div class="footer-bottom"><span>© 2026 <span data-zh="朱荣院士团队 · 主页设计雏形" data-en="Zhu Rong Group · Website prototype">朱荣院士团队 · 主页设计雏形</span></span><span data-zh="英文为工作译文" data-en="English text is a working translation">英文为工作译文</span></div></footer><script src="content.js"></script><script src="updates.js"></script><script src="${cmsUrl}"></script><script src="catalog.js"></script><script src="explorer.js"></script><script src="academic.js"></script><script src="publication-timeline.js"></script>${['home','news','article'].includes(page)?`<script src="${newsUrl}"></script>`:''}<script src="${siteUrl}"></script></body></html>`;
fs.writeFileSync('dist/'+file+'.html',html);
}console.log('Generated '+pages.length+' static pages');

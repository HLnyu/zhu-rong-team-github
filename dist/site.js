let lang=localStorage.getItem('zhu-team-language')==='en'?'en':'zh';
const page=document.body.dataset.page,main=document.getElementById('main');
const submittedArticle=page==='article'&&!document.body.dataset.id;
const requestedPost=submittedArticle?new URLSearchParams(location.search).get('id'):'';
const itemId=submittedArticle?'post-'+requestedPost:document.body.dataset.id;
let submittedArticleLoading=submittedArticle;
const cms=window.SITE_CMS;
if(cms){profiles.splice(0,profiles.length,...cms.faculty);staff.splice(0,staff.length,...cms.staff);newsItems.splice(0,newsItems.length,...cms.news);breakthroughs.splice(0,breakthroughs.length,...cms.results);teamAwards.splice(0,teamAwards.length,...cms.awards);teamOverview.splice(0,teamOverview.length,...cms.overview);}
if(typeof featuredNews!=='undefined') for(const feature of featuredNews)if(!newsItems.some(item=>item.id===feature.id))newsItems.push(feature);
function metric(id,fallback){const m=cms?.metrics.find(m=>m.id===id);return escapeHtml(m?.value??fallback);}
function metricLabel(id,zh,en){const m=cms?.metrics.find(m=>m.id===id);return m?copy(m.label):t(zh,en);}
function escapeHtml(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const t=(zh,en)=>lang==='zh'?zh:en;
const copy=v=>escapeHtml(typeof v==='string'?v:v?.[lang]);
const pageNames={archive:['学术成果','Publications'],publications:['论文与著作','Papers & books'],home:['首页','Home'],about:['团队概况','About'],research:['科研方向','Research'],news:['新闻动态','News'],people:['导师','Faculty'],students:['学生','Students'],staff:['实验室工作人员','Laboratory staff'],alumni:['毕业生','Alumni'],results:['科研成果','Research achievements'],awards:['科研奖项','Awards'],platforms:['实验平台','Facilities'],contact:['联系与加入','Contact & join']};
function titleBlock(kicker,zh,en,desc=''){return `<section class="page-heading section"><div class="breadcrumbs"><a href="index.html">${t('首页','Home')}</a><span>/</span><span>${t(zh,en)}</span></div><p class="eyebrow dark">${kicker}</p><h1>${t(zh,en)}</h1>${desc?`<p class="page-description">${desc}</p>`:''}</section>`;}
function heading(kicker,zh,en,href,label){return `<div class="section-heading"><div><p class="eyebrow dark">${kicker}</p><h2>${t(zh,en)}</h2></div>${href?`<a class="text-link" href="${href}">${label}</a>`:''}</div>`;}
function figure(file,zh,en){return `<figure class="evidence-figure"><button class="image-expand" data-image="${file}" data-caption="${escapeHtml(t(zh,en))}" aria-label="${t('放大图片：','Enlarge image: ')}${escapeHtml(t(zh,en))}"><img src="assets/${file}" alt="${escapeHtml(t(zh,en))}" loading="lazy"><span>${t('放大查看','Enlarge')}</span></button><figcaption>${t(zh,en)}</figcaption></figure>`;}
function list(items,ordered=true){return `<${ordered?'ol':'ul'} class="cv-list">${items.map(v=>`<li>${v.url?`<a href="${escapeHtml(v.url)}" target="_blank" rel="noopener">${copy(v)}</a>`:copy(v)}</li>`).join('')}</${ordered?'ol':'ul'}>`;}
function renderHomeVideos() {
 const videos = cms.homeVideos || [];
 if (!videos.length) return '';
 return `<section id="research-videos" class="section home-video-section" aria-labelledby="home-video-heading">
  <h2 id="home-video-heading">${t('影像科研 / 实验视频展播','Research & Experiment Videos')}</h2>
  <div class="home-video-grid">${videos.map(video => {
   const title = escapeHtml(copy(video.title));
   return `<article class="home-video-card">
    <h3>${title}</h3>
    <video controls playsinline preload="none" aria-label="${title}"${video.poster ? ' poster="' + escapeHtml(video.poster) + '"' : ''}>
     <source src="${escapeHtml(video.url)}" type="video/mp4">
    </video>
    <a href="${escapeHtml(video.url)}">${t('直接打开视频','Open video directly')}</a>
   </article>`;
  }).join('')}</div>
 </section>`;
}
function renderHome(){return `<section class="home-hero"><div class="home-hero-copy"><a class="home-lab-link" href="https://sklam.ustb.edu.cn/" target="_blank" rel="noopener" aria-label="${t("访问绿色低碳钢铁冶金全国重点实验室官网","Visit the National Key Laboratory of Green and Low-Carbon Iron and Steel Metallurgy")}"><img src="assets/lab-official-logo.png" width="704" height="80" alt="绿色低碳钢铁冶金全国重点实验室"><span>${t("实验室官网","Laboratory website")}</span></a><h1>${t('集智创新，<br>鼎力实践。','Collective innovation.<br>Dedicated practice.')}</h1><p class="home-hero-description">${t('朱荣院士领衔，深耕绿色低碳炼钢与喷射冶金，连接科学发现与工业实践。','Led by Academician Rong Zhu, advancing green steelmaking and jet metallurgy from discovery to industrial practice.')}</p><a class="button" href="profile-zhu.html"><span>${t('认识朱荣院士','Meet Academician Zhu')}</span><span></span></a><a class="hero-secondary" href="research.html">${t('探索科研方向','Explore our research')}</a></div><div class="home-portrait"><img src="${profiles.find(p=>p.id==='zhu')?.photo||'assets/zhu-rong.jpg'}" alt="${t('朱荣院士','Academician Rong Zhu')}"><div class="portrait-caption"><strong>${t('朱荣','Rong Zhu')}</strong><span>${t('中国工程院院士 · 北京科技大学终身教授','Academician, Chinese Academy of Engineering · USTB')}</span></div></div></section>
<section class="home-numbers"><div><strong>${metric('enterprises','200+')}</strong><p>${metricLabel('enterprises','钢铁企业推广应用','Steel enterprises reached')}</p></div><div><strong>${metric('papers','210+')}</strong><p>${metricLabel('papers','发表学术论文','Published papers')}</p></div><div><strong>${metric('national-awards','4')}</strong><p>${metricLabel('national-awards','国家科技进步二等奖','State S&T Progress Second Prizes')}</p></div><a href="about.html">${t('了解我们的团队','Discover our team')}</a></section>
${newsItems.length ? `<section class="section home-news">${heading('LATEST NEWS','新闻动态','Latest news','news.html',t('全部新闻','All news'))}${renderNewsBroadcast()}${renderNewsCarousel()}</section>` : ''}
<section class="section home-research">${heading('RESEARCH AREAS','探索六大科研方向','Explore our research','research.html',t('研究总览','Research overview'))}<div class="research-shortcuts research-visual-grid">${researchGroups.map((g,i)=>`<a href="research-${g.id}.html" class="research-visual-card" style="--reveal-delay:${i%3*90}ms"><img src="assets/research-${g.id}-photo.jpg" alt="" loading="lazy" width="520" height="340"><div class="research-visual-copy"><h3>${copy(g.title)}</h3><p>${copy(g.intro)}</p><span>${t('浏览研究方向','Explore this research')}</span></div></a>`).join('')}</div></section>
${renderHomeVideos()}
<section class="home-team section"><img src="assets/team.jpg" alt="${t('团队合影','Our team')}" loading="lazy"><div><p class="eyebrow dark">PEOPLE BEHIND THE SCIENCE</p><h2>${t('集智创新，<br>鼎力实践。','Shared ideas.<br>Practical impact.')}</h2><p>${t('认识我们的导师、学生和实验室工作人员，与团队一道探索绿色钢铁的更多可能。','Meet our faculty, students and laboratory staff, and explore the possibilities of greener steel.')}</p><a class="text-link" href="people.html">${t('走近团队','Meet our people')}</a></div></section>`;}
function renderAbout(){return titleBlock('OUR TEAM','团队概况','Team overview',t('厚德立人 · 集智创新 · 鼎力实践','Integrity · Collective innovation · Dedicated practice'))+`<section class="section page-body"><div class="overview-grid"><div class="overview-text">${teamOverview.map(p=>`<p>${copy(p)}</p>`).join('')}</div><figure class="team-photo"><img src="assets/team.jpg" alt="${t('团队合影','Team photograph')}"><figcaption>${t('绿色低碳炼钢团队 · 北京科技大学','Green & Low-Carbon Steelmaking Team · USTB')}</figcaption></figure></div><div class="about-center"><p class="eyebrow dark">METALLURGICAL LANCE RESEARCH CENTER</p><h2>${t('北京科技大学冶金喷枪研究中心','Metallurgical Lance Research Center, USTB')}</h2><p>${t('团队坚持喷射冶金特色，围绕超音速供气、底吹、喷粉及燃烧技术，促进钢铁碳中和、优特钢冶炼、智能检测控制与资源综合利用协同发展。','With a distinctive focus on jet metallurgy, the team develops supersonic gas supply, bottom blowing, powder injection and combustion technologies to advance carbon neutrality, special steel production, intelligent monitoring and resource utilization.')}</p></div><div class="organization" id="organization"><h3>${t('组织与科研依托','Research organizations')}</h3>${list(organizations,false)}</div><div class="related-links"><a href="people.html">${t('人员队伍','People')}</a><a href="platforms.html">${t('实验平台','Facilities')}</a><a href="contact.html">${t('联系与加入','Connect')}</a></div></section>`;}
function researchSubnav(){return `<nav class="subnav" aria-label="${t('科学研究栏目','Research sections')}"><a href="research.html" ${page.includes('research')?'aria-current="page"':''}>${t('科研方向','Research areas')}</a><a href="archive.html">${t('学术成果','Publications')}</a><a href="results.html" ${page==='results'?'aria-current="page"':''}>${t('科研成果','Achievements')}</a><a href="awards.html" ${page==='awards'?'aria-current="page"':''}>${t('科研奖项','Awards')}</a><a href="platforms.html" ${page==='platforms'?'aria-current="page"':''}>${t('实验平台','Facilities')}</a></nav>`;}
function renderResearch(){return titleBlock('OUR RESEARCH','科研方向','Research areas',t('以喷射冶金为特色，连接基础研究、工艺创新与工程应用。','Connecting fundamental science, process innovation and engineering through jet metallurgy.'))+researchSubnav()+`<section class="section page-body"><div class="research-directory">${researchGroups.map((g,i)=>`<a href="research-${g.id}.html" class="research-directory-card"><span class="directory-index">0${i+1}</span><h2>${copy(g.title)}</h2><p>${copy(g.intro)}</p><ul>${g.topics.map(s=>`<li>${escapeHtml(s[lang==='zh'?0:1])}</li>`).join('')}</ul><span class="text-link">${t('进入研究方向','Explore this area')}</span></a>`).join('')}</div></section>`;}
function renderResearchDetail(){const g=researchGroups.find(g=>g.id===itemId);return titleBlock('RESEARCH AREA',g.title.zh,g.title.en,copy(g.intro))+researchSubnav()+`<section class="section page-body research-detail-layout"><aside class="research-sidebar"><h2>${t('科研方向','Research areas')}</h2>${researchGroups.map(x=>`<a href="research-${x.id}.html" ${g.id===x.id?'aria-current="page"':''}>${copy(x.title)} <span></span></a>`).join('')}</aside><div>${renderResearchTimeline(g)}<div class="research-topic-header"><h2>${t('研究子方向','Research topics')}</h2><p>${t('从具体工艺与技术问题出发，探索绿色冶金新路径。','Exploring greener metallurgy through specific process and technology questions.')}</p></div>${g.topics.map((s,i)=>`<details class="research-topic" open><summary><span>0${i+1}</span><h3>${escapeHtml(s[lang==='zh'?0:1])}</h3><b>−</b></summary><p>${escapeHtml(s[lang==='zh'?2:3])}</p></details>`).join('')}<div class="related-links"><a href="publications.html?theme=${g.id}">${t('相关论文','Related publications')}</a><a href="results.html">${t('相关科研成果','Research achievements')}</a><a href="platforms.html">${t('实验平台','Facilities')}</a></div></div></section>`;}
function peopleNav(){const cats=[['people','导师','Faculty'],['students','学生','Students'],['staff','实验室工作人员','Laboratory staff'],['alumni','毕业生','Alumni']];return `<nav class="subnav people-subnav" aria-label="${t('人员分区','People categories')}">${cats.map(([id,zh,en])=>`<a href="${id}.html" ${(page===id||page==='profile'&&id==='people')?'aria-current="page"':''}>${t(zh,en)}</a>`).join('')}</nav>`;}
function profileContact(p){return `${p.phone||p.email||p.office?.zh?`<section class="profile-contact" aria-label="${t('联系方式','Contact information')}"><h2>${t('联系方式','Contact')}</h2><dl>${p.phone?`<div><dt>${t('电话','Phone')}</dt><dd><a href="tel:${escapeHtml(p.phone.replace(/[^+0-9]/g,''))}">${escapeHtml(p.phone)}</a></dd></div>`:''}${p.email?`<div><dt>${t('邮箱','Email')}</dt><dd><a href="mailto:${escapeHtml(p.email)}">${escapeHtml(p.email)}</a></dd></div>`:''}${p.office?.zh?`<div><dt>${t('办公地点','Office')}</dt><dd>${copy(p.office)}</dd></div>`:''}</dl></section>`:''}`;}
function renderProfile(){const p=profiles.find(p=>p.id===itemId),additional=[['代表性专利','Selected patents',p.patents],['科研项目','Research projects',p.projects],['荣誉与奖励','Honors & awards',p.awards]];

 const biography=`${p.intro.zh?`<section class="cv-section profile-introduction"><h2>${t('个人简介','Biography')}</h2>${p.affiliation?.zh?`<p class="cv-affiliation">${copy(p.affiliation)}</p>`:''}<p class="cv-intro">${copy(p.intro)}</p></section>`:''}`;
 const experience=`${p.fields.length?`<section class="cv-section"><h3>${t('研究领域','Research interests')}</h3>${list(p.fields,false)}${p.students?.zh?`<p class="profile-discipline"><strong>${t('招生专业：','Postgraduate disciplines: ')}</strong>${copy(p.students)}</p>`:''}</section>`:''}${p.experience.length?`<section class="cv-section"><h3>${t('教育与工作经历','Education & appointments')}</h3>${list(p.experience,false)}</section>`:''}`;
 const archive=archiveProfileRecords(p);
 const otherRecords=`${additional.filter(x=>x[2]?.length).map(([zh,en,items])=>`<section class="cv-section"><h3>${t(zh,en)}</h3>${list(items)}</section>`).join('')}`;
 const official=`${p.websites?.length?`<section class="profile-official-sources"><h3>${t('官方个人主页','Official faculty pages')}</h3>${facultyWebLinks(p)}</section>`:''}`;
 return titleBlock('FACULTY PROFILE',p.name.zh,p.name.en)+peopleNav()+`<section class="section page-body profile-layout refreshed-profile${profileLayoutClass(p)}"><aside class="profile-photo-column"><img src="${p.photo}" alt="${copy(p.name)}" class="profile-large-photo">${profileContact(p)}<p>${copy(p.role)}</p><div class="profile-websites">${facultyWebLinks(p)}</div><a href="people.html" class="text-link"> ${t('返回导师队伍','Back to faculty')}</a></aside><article class="profile-cv">${biography+experience+otherRecords+official+archive}</article></section>`;
}
function renderArticle(){const n=articleRecord();
if(n?.links) return renderFeaturedArticle();
if(!n)return titleBlock('NEWS & STORIES','新闻动态','News & stories')+`<section class="section page-body"><p role="status">${submittedArticleLoading?t('正在读取新闻…','Loading story…'):t('该新闻未发布或已撤下。','This story is unavailable.')}</p><a class="text-link" href="news.html">${t('返回新闻列表','Back to news')}</a></section>`;
return `<section class="article-header section"><div class="breadcrumbs"><a href="news.html">${t('新闻动态','News')}</a><span>/</span><span>${copy(n.kind)}</span></div><p class="eyebrow dark">${copy(n.kind)}</p><h1>${copy(n.title)}</h1><p class="article-meta"><time datetime="${n.date}">${n.date}</time><span>${copy(n.source)}</span></p></section><article class="news-article section"><img src="${n.image}" class="article-cover" alt="${copy(n.title)}"><p class="article-lead">${copy(n.summary)}</p>${n.paragraphs.map(p=>`<p>${copy(p)}</p>`).join('')}${n.gallery?.length?`<div class="submitted-gallery">${n.gallery.map((url,i)=>`<img src="${escapeHtml(url)}" alt="${t('现场照片','Event photo')} ${i+1}" loading="lazy">`).join('')}</div>`:''}${n.submitted?'':`<p class="article-source-note">${t('根据所提供的原始报道截图整理，发布日期保留原文记录。','Adapted from the supplied original report screenshot; publication date follows the source.')}</p>`}${n.screenshot?`<details class="source-screenshot"><summary>${t('查看原始报道截图','View the original report screenshot')}</summary><img src="${n.screenshot}" alt="${t('原始报道长截图','Original report screenshot')}" loading="lazy"></details>`:''}<a class="text-link" href="news.html"> ${t('返回新闻列表','Back to news')}</a></article>`;}
function renderResults(){const metrics=(cms?.metrics||[]).filter(m=>m.id!=='national-awards').map(m=>[escapeHtml(m.value),copy(m.label)]);return titleBlock('RESEARCH & IMPACT','科研成果','Research achievements')+researchSubnav()+`<section class="section page-body"><div class="metrics-grid">${metrics.map(m=>`<div><strong>${m[0]}</strong><span>${m[1]}</span></div>`).join('')}</div><div class="breakthroughs">${breakthroughs.map((b,i)=>`<article class="breakthrough"><div class="breakthrough-index">0${i+1}</div><div><h2>${copy(b.title)}</h2>${b.image?`<img class="managed-result-image" src="${b.image}" alt="${copy(b.title)}" loading="lazy">`:''}<p>${copy(b.body)}</p><span class="result-metric">${copy(b.metric)}</span></div></article>`).join('')}</div>${figure('projects.png','近年来承担的项目及企业合作情况','Recent projects and industry collaborations')}</section>`;}
function renderCompetitionAwards() {
 const awards=teamAwards.filter(award=>award.certificate);
 if(!awards.length)return '';
 return `<section class="competition-awards" aria-labelledby="competition-awards-heading">
  <h2 id="competition-awards-heading">${t('竞赛与展览获奖','Competition and exhibition awards')}</h2>
  <ul class="competition-awards-grid">${awards.map(award=>`<li id="${escapeHtml(award.id)}">
    <a class="competition-certificate" href="${escapeHtml(award.certificate)}" target="_blank" rel="noopener" aria-label="${t('查看证书','View certificate')} · ${copy(award)}"><img src="${escapeHtml(award.certificate)}" alt="${t('获奖证书','Award certificate')} · ${copy(award)}" loading="lazy" decoding="async"></a>
    <div class="competition-award-caption">${award.date?`<time datetime="${escapeHtml(award.date)}">${escapeHtml(award.date)}</time>`:''}<h3>${copy(award)}</h3>
    ${award.project.zh?`<p>${copy(award.project)}</p>`:''}</div>
  </li>`).join('')}</ul>
 </section>`;
}
function renderAwards(){return titleBlock('RECOGNITION','科研奖项','Awards & recognition')+researchSubnav()+`<section class="section page-body"><div class="awards-lead"><strong>${metric('national-awards','4')}<span>${t('项','awards')}</span></strong><div><h2>${t('国家科技进步二等奖','State Science and Technology Progress Award · Second Prize')}</h2><p>${t('三项排名第一','Ranked first in three award-winning achievements')}</p></div></div><p class="awards-summary">${t('团队还获得何梁何利科学与技术进步奖、全国创新争先奖、省部级特等奖1项、一等奖8项。','Further honors include the Ho Leung Ho Lee Science and Technology Progress Award, the National Innovation Award, one provincial or ministerial Special Prize and eight First Prizes.')}</p><ol class="award-list">${teamAwards.filter(a=>!a.certificate).map((a,i)=>`<li><span>0${i+1}</span><p>${copy(a)}</p></li>`).join('')}</ol>${figure('awards.png','近年来团队获得奖项','Recent awards received by the team')}${renderCompetitionAwards()}<div class="related-links"><a href="news-gold-award.html">${t('2026年全国发明展览会金奖报道','2026 National Invention Exhibition Gold Award story')}</a></div></section>`;}
function renderPlatforms(){return titleBlock('RESEARCH FACILITIES','实验平台','Research facilities',t('连接实验室研究、中试验证与工业实践。','Connecting laboratory research, pilot validation and industrial practice.'))+researchSubnav()+`<section class="section page-body">${platforms.map(p=>`<article class="platform-article"><p class="eyebrow dark">${copy(p.location)}</p><h2>${copy(p.title)}</h2><p>${copy(p.body)}</p><img src="${p.image}" alt="${copy(p.title)}" loading="lazy"></article>`).join('')}</section>`;}
function renderContact(){return titleBlock('CONNECT WITH US','联系与加入','Contact & join')+`<section class="section page-body contact-grid"><div><h2>${t('共同探索绿色钢铁的未来','Explore the future of greener steel')}</h2><p>${t('欢迎开展学术交流、产学研合作与研究生培养方面的联系。','We welcome academic exchange, university–industry collaboration and inquiries about postgraduate study.')}</p><h3>${t('研究生专业方向','Postgraduate disciplines')}</h3><p>${t('冶金工程；部分导师招收材料科学与工程方向学生。','Metallurgical Engineering; Materials Science and Engineering is also offered by selected supervisors.')}</p><a class="text-link" href="people.html">${t('查看导师及研究领域','Explore faculty research interests')}</a></div><div class="contact-card" id="contact-details"><p class="eyebrow dark">CONTACT</p><h3>${t('朱荣老师','Prof. Rong Zhu')}</h3><a href="mailto:zhurong1201@126.com">zhurong1201@126.com</a><p>${t('北京科技大学 · 北京','University of Science and Technology Beijing · Beijing')}</p></div></section>`;}
function render(){document.documentElement.lang=lang==='zh'?'zh-CN':'en';document.querySelectorAll('[data-zh][data-en]').forEach(el=>el.innerHTML=el.dataset[lang]);document.getElementById('language').innerHTML=lang==='zh'?'EN <span></span>':'中文 <span></span>';document.getElementById('language').setAttribute('aria-label',lang==='zh'?'Switch language to English':'切换为中文');
const views={home:renderHome,about:renderAbout,research:renderResearch,'research-detail':renderResearchDetail,publications:renderPublicationExplorer,archive:renderArchive,member:renderAcademicMember,people:renderPeopleDirectory,students:renderPeopleDirectory,staff:renderPeopleDirectory,alumni:renderPeopleDirectory,profile:renderProfile,news:()=>renderNews(),article:renderArticle,results:renderResults,awards:renderAwards,platforms:renderPlatforms,contact:renderContact};main.innerHTML=views[page]();if(page==="home")bindNewsCarousel();bindExplorer();bindResearchMotion();bindArchive();let label=pageNames[page]?.[lang==='zh'?0:1]||(page==='member'?(academicPerson(itemId || academicQuery.get('id'))?.name[lang]||t('学术人物','Academic profile')):page==='profile'?profiles.find(p=>p.id===itemId).name[lang]:page==='article'?(newsItems.find(n=>n.id===itemId)?.title[lang]||t('新闻动态','News')):researchGroups.find(g=>g.id===itemId).title[lang]);document.title=label+' · '+t('朱荣院士团队','Zhu Rong Group');
markActiveNavigation();
}
function markActiveNavigation() {
 const section = {
  home:'index', publications:'archive', profile:'people', member:page === 'member' ? academicGroup(academicPerson(itemId || academicQuery.get('id')) || {}) : 'people',
  'research-detail':'research', article:'news'
 }[page] || page;
 const view = new URLSearchParams(location.search).get('view');
 const fragment = location.hash || '';
 const current = page === 'archive' && ['patents','network'].includes(view) ? 'archive.html?view=' + view
   : (page === 'about' && fragment === '#organization') || (page === 'contact' && fragment === '#contact-details')
     ? section + '.html' + fragment : section + '.html';
 document.querySelectorAll('#navigation a').forEach(link => {
  if (link.getAttribute('href') === current) link.setAttribute('aria-current','page');
  else link.removeAttribute('aria-current');
 });
}
const menu = document.getElementById('menu');
const nav = document.getElementById('navigation');
const navGroups = [...nav.querySelectorAll('details')];
function setMobileMenu(open) {
 nav.classList.toggle('open',open);
 menu.setAttribute('aria-expanded',String(open));
 menu.textContent = open ? '×' : '☰';
 if (!open) navGroups.forEach(group => { group.open = false; });
}
menu.addEventListener('click',()=>setMobileMenu(!nav.classList.contains('open')));
navGroups.forEach(group => group.querySelector('summary').addEventListener('click',() => {
 navGroups.filter(other => other !== group).forEach(other => { other.open = false; });
}));
nav.addEventListener('click',event=>{
 if (event.target.closest('a')) setMobileMenu(false);
});
document.addEventListener('click',event=>{
 if (!nav.contains(event.target) && !menu.contains(event.target)) setMobileMenu(false);
});
document.addEventListener('keydown',event=>{
 if (event.key !== 'Escape') return;
 const group = navGroups.find(item=>item.open);
 if (group) {
  group.open = false;
  group.querySelector('summary').focus();
 } else if (nav.classList.contains('open')) {
  setMobileMenu(false);
  menu.focus();
 }
});
window.addEventListener('hashchange',markActiveNavigation);
document.getElementById('language').addEventListener('click',()=>{lang=lang==='zh'?'en':'zh';localStorage.setItem('zhu-team-language',lang);render();});
const imageDialog=document.createElement('dialog');imageDialog.className='image-dialog';imageDialog.setAttribute('aria-label','图片预览 / Image preview');imageDialog.innerHTML='<button class="close" aria-label="关闭 / Close">×</button><img alt=""><p></p>';document.body.append(imageDialog);imageDialog.querySelector('.close').addEventListener('click',()=>imageDialog.close());imageDialog.addEventListener('click',e=>{if(e.target===imageDialog){const r=imageDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)imageDialog.close();}});document.addEventListener('click',e=>{const b=e.target.closest('[data-image]');if(!b)return;imageDialog.querySelector('img').src='assets/'+b.dataset.image;imageDialog.querySelector('img').alt=b.dataset.caption;imageDialog.querySelector('p').textContent=b.dataset.caption;imageDialog.showModal();});
const legacy={people:'people',research:'research',about:'about',impact:'results',awards:'awards',news:'news',contact:'contact',focus:'research'};if(page==='home'&&legacy[location.hash.slice(1)])location.replace(legacy[location.hash.slice(1)]+'.html');else render();

async function loadSubmittedNews(){
  if(!['home','news'].includes(page)&&!submittedArticle)return;
  const validId=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  try{
    if(submittedArticle&&!validId.test(requestedPost||''))return;
    const endpoint='/api/collection/feed'+(submittedArticle?'/'+requestedPost:'');
    const response=await fetch(endpoint,{cache:'no-store'});
    if(!response.ok)return;
    const data=await response.json();
    if(submittedArticle){
      if(data.id===itemId)newsItems.push(data);
    }else if(Array.isArray(data.news)&&data.news.length){
      newsItems.push(...data.news);
      newsItems.sort((a,b)=>b.date.localeCompare(a.date));
      render();
    }
  }catch{
    // The published Excel-backed site is available without the submission service.
  }finally{
    if(submittedArticle){submittedArticleLoading=false;render();}
  }
}
loadSubmittedNews();

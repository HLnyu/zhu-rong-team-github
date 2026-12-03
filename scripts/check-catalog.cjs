const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),data=JSON.parse(fs.readFileSync(path.join(root,'dist/cms-data.json'))),p=data.publications;
const catalogModule={exports:{}};
const catalogScript=vm.compileFunction(fs.readFileSync(path.join(root,'dist/catalog.js'),'utf8'),['module'],{filename:'catalog.js'});
catalogScript(catalogModule);
const catalog=catalogModule.exports;
assert.equal(data.publicationCategories.length,6);assert(p.length>=18);
assert.deepEqual(catalog.filter(p,{q:'CO2'}).map(p=>p.id),catalog.filter(p,{q:'CO₂'}).map(p=>p.id));assert(catalog.filter(p,{q:'CO2'}).length>0);
assert(catalog.filter(p,{q:'Steel Research International',year:2014}).every(p=>p.year===2014&&p.journal==='Steel Research International'));
assert(catalog.filter(p,{view:'high'}).every(p=>p.featured));assert.equal(catalog.filter(p,{cover:true}).length,0);assert.equal(catalog.filter(p,{q:'no-such-publication-xyz'}).length,0);
for(const c of data.publicationCategories)assert(catalog.filter(p,{theme:c.id}).every(p=>p.categories.includes(c.id)));
for(const who of data.faculty)assert(catalog.filter(p,{person:who.id}).every(p=>p.personIds.includes(who.id)));
assert(catalog.filter(p,{theme:'carbon',person:'zhu',year:2014}).length>0);
const sorted=catalog.filter(p);assert(sorted.every((x,i)=>!i||Number(sorted[i-1].year)>=Number(x.year)));
function render(page,language='zh',search=''){
 const nodes=new Map();const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',hidden:false,setAttribute(){},scrollIntoView(){},querySelector:()=>null});return nodes.get(id);};
 const detailId=page==='profile'?(search||'zhu'):page==='member'?(new URLSearchParams(search).get('id')||''):'converter';
 const document={body:{dataset:{page,id:detailId}},documentElement:{},getElementById:node,querySelectorAll:()=>[]};
 const context=vm.createContext({clearInterval(){},console,URL,URLSearchParams,PublicationCatalog:catalog,document,localStorage:{getItem:()=>language},location:{search:page==='profile'?'':search,href:'https://example.test/'+page+'.html'+search},history:{replaceState(){}}});context.window=context;
 for(const file of ['content.js','updates.js','cms-data.js','explorer.js','academic.js','publication-timeline.js','news/views.js'])vm.runInContext(fs.readFileSync(path.join(root,'dist',file),'utf8'),context,{filename:file});
 const site=fs.readFileSync(path.join(root,'dist/site.js'),'utf8');vm.runInContext(site.slice(0,site.indexOf("const menu=document.getElementById('menu')")),context,{filename:'site.js'});
 vm.runInContext('render()',context);return {context,nodes,main:node('main').innerHTML};
}
for(const language of ['zh','en'])for(const page of ['home','about','research','research-detail','publications','people','students','staff','alumni','profile','results','awards','platforms','contact']){const r=render(page,language);assert(r.main.length>100);assert(!r.main.includes('undefined'));}
assert(render('archive').main.includes('compact-publications'));
assert(render('member','zh','?id=student-001').main.includes('academic-records'));
assert(render('research-detail').main.includes('id="development"'));
assert(p.every(paper=>(paper.url&&paper.personIds.length)||(paper.userConfirmed&&paper.scholarUrl)));
const r=render('publications','en','?theme=carbon&person=zhu&year=2014');assert(r.nodes.get('paper-list').innerHTML.includes('paper-001'));assert(!r.nodes.get('paper-list').innerHTML.includes('paper-014'));assert(r.nodes.get('paper-count').textContent.includes('Found '+catalog.filter(p,{theme:'carbon',person:'zhu',year:2014}).length));
r.nodes.get('paper-search').oninput({target:{value:'nonexistent'}});assert(r.nodes.get('paper-list').innerHTML.includes('No matching papers'));
r.nodes.get('paper-reset').onclick();assert(r.nodes.get('paper-count').textContent.includes('Found '+p.length));
r.nodes.get('paper-cover').onchange({target:{checked:true}});assert(r.nodes.get('paper-count').textContent.includes('Found 0'));
const people=render('people');assert(people.main.includes('group-leader'));assert.equal((people.main.match(/data-member-open=/g)||[]).length,data.faculty.length-1);assert(people.main.includes('profile-dong.html'));assert(people.main.includes('publications.html?person=zhu'));
assert.equal((render('staff').main.match(/data-member-open=/g)||[]).length,data.staff.length);assert.equal((render('students').main.match(/class="compact-portrait"/g)||[]).length,data.students.length);assert(!render('students').main.includes('演示照片'));assert(!render('students').main.includes('<img'));assert(render('students').main.includes('2026级'));assert(render('students').main.includes('博士研究生'));assert(render('students').main.includes('硕士研究生'));assert.equal(data.students.length,69);assert(data.students.every(p=>!p.photo&&!p.demo));
const alumni=render('alumni').main;
const formalAlumni=data.alumni.filter(person=>!person.demo);
if(formalAlumni.length){
 assert.equal((alumni.match(/data-alumni=/g)||[]).length,formalAlumni.length);
 assert(!alumni.includes('演示照片'));
 assert(formalAlumni.every(person=>!person.phone&&!person.email&&!person.wechat));
 assert.equal((alumni.match(/class="alumni-portrait"/g)||[]).length,formalAlumni.filter(person=>person.photo).length);
}else if(data.alumni.some(person=>person.demo)){
 assert(alumni.includes('演示照片'));
}
assert(render('home').main.includes('https://sklam.ustb.edu.cn/'));assert(render('home').main.includes('lab-official-logo.png'));assert(render('profile').main.includes('archive.html?paper='));
const escaped=vm.runInContext(`publicationRow({id:'safe',title:{zh:'<script>alert(1)</script>',en:'safe'},authors:'<img src=x>',journal:'J',citation:'<b>text</b>',categories:[],year:2026,abstract:{zh:''}})`,people.context);assert(!escaped.includes('<script>'));assert(escaped.includes('&lt;script&gt;'));
for(const file of fs.readdirSync(path.join(root,'dist')).filter(x=>x.endsWith('.html'))){const html=fs.readFileSync(path.join(root,'dist',file),'utf8');for(const match of html.matchAll(/(?:src|href)="([^"#?]+)(?:[?#][^"]*)?"/g)){if(/^(?:https?:|mailto:)/.test(match[1]))continue;assert(fs.existsSync(path.join(root,'dist',match[1])),file+' references missing '+match[1]);}}
for(const paper of p){assert(paper.scholarUrl.startsWith('https://scholar.google.com/scholar?q='));assert.equal(new URL(paper.scholarUrl).searchParams.get('q'),'"'+paper.title.en+'"');}
const external=vm.runInContext(`publicationRow({...cms.publications[0],url:'https://example.org/paper'})`,people.context);assert(external.includes('https://example.org/paper'));assert(external.includes('Google Scholar'));assert(external.includes('target="_blank"'));
for(const who of ['zhu','dong','wei','feng','liu-fuhai','zhao-fei']){const html=render('profile','zh',who).main;assert(html.includes('mailto:'));assert(html.includes('profile-contact'));assert(html.includes('个人简介'));assert(html.includes('官方个人主页'));assert(html.includes('个人主页'));if(['dong','wei'].includes(who))assert(!html.includes('tel:'));else assert(html.includes('tel:'));}assert(!render('profile','zh','liu-runzao').main.includes('profile-contact'));
const shen=data.faculty.find(p=>p.id==='shen-hanlin');assert(shen);assert(!data.staff.some(p=>p.id==='shen-hanlin'));assert.equal(shen.papers.length,p.filter(paper=>paper.personIds.includes(shen.id)).length);assert(shen.papers.length>0);assert.equal(shen.email,'shenhanlin@ustb.edu.cn');assert(people.main.includes('class="faculty-portrait-link" href="profile-shen-hanlin.html"'));assert(people.main.includes('faculty-hover-copy'));assert(!people.main.includes('portrait-action'));assert(!people.main.includes('查看完整履历'));for(const id of ['converter','eaf','process','carbon','resources','jets'])assert(fs.existsSync(path.join(root,'dist/assets/research-'+id+'-photo.jpg')));assert.equal((render('home').main.match(/class="research-visual-card"/g)||[]).length,6);assert(!render('home').main.includes('↗'));assert(data.students.every(p=>p.name.en&&p.name.en!==p.name.zh));assert(data.students.filter(p=>p.affiliation?.zh).every(p=>p.affiliation.en&&p.affiliation.en!==p.affiliation.zh));assert(render('member','en','?id=student-001').main.includes('academic-records'));
console.log('Passed search, filters, bilingual rendering, alumni data, member links, escaping and page dependencies.');

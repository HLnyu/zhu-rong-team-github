const members = ['faculty','students','staff','alumni'].flatMap(group => window.SITE_CMS[group]).filter(member=>!member.demo);
const form = document.getElementById('profile-designer-form');
const memberInput = document.getElementById('designer-person');
const layout = document.getElementById('designer-layout');
const introZh = document.getElementById('designer-bio-zh');
const introEn = document.getElementById('designer-bio-en');
const order = document.getElementById('designer-order');
const panel = document.getElementById('designer-preview');
const status = document.getElementById('designer-status');
const language = document.getElementById('designer-language');
const sectionsLabel = {bio:['个人简介','Biography'],experience:['团队与教育工作经历','Team history & experience'],records:['学术档案','Academic record']};
const byId = new Map(members.map(member => [member.id,member]));
let member;
let sections;
let english = false;

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function translated(data) { return data?.[english?'en':'zh'] || data?.zh || ''; }
function text(zh,en) { return english?en:zh; }
function memberPath(person) { return `${person.group==='导师'?'profile':'member'}-${encodeURIComponent(person.id)}.html`; }

function renderOrder(focus) {
  order.replaceChildren(...sections.map((key,i)=>{
    const entry = element('li');
    entry.append(element('span',sectionsLabel[key][0]));
    for (const [step,label] of [[-1,'上移'],[1,'下移']]) {
      const button = element('button',label);
      button.type = 'button';
      button.disabled = key==='records' || i+step<0 || i+step>=sections.length-1;
      button.setAttribute('aria-label',label+sectionsLabel[key][0]);
      button.addEventListener('click',()=>{
        [sections[i],sections[i+step]]=[sections[i+step],sections[i]];
        renderOrder({key,step});
        renderPreview();
      });
      entry.append(button);
    }
    return entry;
  }));
  if (focus) {
    const buttons=order.children[sections.indexOf(focus.key)].querySelectorAll('button');
    (Array.from(buttons).find(b=>!b.disabled&&b.textContent===(focus.step<0?'上移':'下移')) || Array.from(buttons).find(b=>!b.disabled))?.focus();
  }
}

function renderPreview() {
  panel.lang = english?'en':'zh-CN';
  const preview = element('div','',`draft-preview${layout.value==='stacked'?' draft-preview-stacked':''}`);
  const aside = element('aside');
  if (member.photo) {
    const photo = element('img','','draft-preview-portrait');
    photo.src=member.photo;
    photo.alt='';
    aside.append(photo);
  }
  aside.append(element('h3',translated(member.name)));
  for (const value of [member.role,member.affiliation]) if (value?.zh) aside.append(element('p',translated(value)));
  const article = element('article');
  for (const key of sections) {
    const section = element('section');
    section.append(element('h4',sectionsLabel[key][Number(english)]));
    if (key==='bio') {
      const bio = introZh.value.trim() && ((english&&introEn.value.trim())||introZh.value.trim());
      if (!bio) continue;
      section.append(element('p',bio));
    } else if (key==='experience') {
      const details = [];
      if (member.entryYear) details.push(text(`${member.entryYear} 年入学`, `Enrolled ${member.entryYear}`));
      if (member.teamEntry) details.push(text(`${member.teamEntry} 加入团队`, `Joined ${member.teamEntry}`));
      if (member.teamExit) details.push(text(`${member.teamExit} 离开团队`, `Left ${member.teamExit}`));
      details.push(...[...member.experience,...(member.education||[]),...(member.workExperience||[]),...member.fields].map(translated));
      if (!details.length) continue;
      details.slice(0,4).forEach(record=>section.append(element('p',record)));
    } else {
      const count = window.SITE_CMS.publications.filter(p=>p.personIds.includes(member.id)).length;
      section.append(element('p',text(`已入库论文与著作 ${count} 项`, `${count} catalogued papers and books`)));
      const original = element('a',text('查看现有学术档案','View current academic record'));
      original.href=memberPath(member)+'#academic-records';
      section.append(original);
    }
    article.append(section);
  }
  preview.append(aside,article);
  panel.replaceChildren(preview);
}

function selectMember() {
  introEn.setCustomValidity('');
  member=byId.get(memberInput.value);
  layout.value=member.profileLayout||'sidebar';
  sections=[...(member.profileSections||['bio','experience','records']).filter(key=>key!=='records'),'records'];
  introZh.value=member.intro.zh;
  introEn.value=member.intro.en===member.intro.zh?'':member.intro.en;
  document.getElementById('designer-back').href=memberPath(member);
  document.getElementById('designer-back').textContent='返回个人主页';
  status.textContent='';
  renderOrder();
  renderPreview();
}

for (const group of [...new Set(members.map(member=>member.group))]) {
  const options=element('optgroup');
  options.label=group;
  const people=members.filter(member=>member.group===group).sort((a,b)=>a.name.zh.localeCompare(b.name.zh,'zh-CN-u-co-pinyin'));
  for (const person of people) {
    const option=element('option',`${person.name.zh} · ${person.id}`);
    option.value=person.id;
    options.append(option);
  }
  memberInput.append(options);
}
const requested=new URLSearchParams(location.search).get('id');
if (byId.has(requested)) memberInput.value=requested;
selectMember();
memberInput.addEventListener('change',selectMember);
for(const input of [layout,introZh,introEn]) input.addEventListener('input',()=>{
  introEn.setCustomValidity('');
  renderPreview();
});
language.addEventListener('click',()=>{
  english=!english;
  language.textContent=english?'中文':'English';
  renderPreview();
});
form.addEventListener('submit',event=>{
  event.preventDefault();
  const bio={zh:introZh.value.trim(),en:introEn.value.trim()};
  if (!bio.zh&&bio.en) {
    introEn.setCustomValidity('填写英文简介时也请填写中文简介。');
    introEn.reportValidity();
    return;
  }
  const draft={version:1,personId:member.id,layout:layout.value,sections};
  if (bio.zh!==member.intro.zh || bio.en!==(member.intro.en===member.intro.zh?'':member.intro.en)) draft.bio=bio;
  const url=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)+'\n'],{type:'application/json'}));
  const link=element('a');
  link.href=url;
  link.download=`profile-${member.id}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  status.textContent='草稿已下载。请把文件交给网站管理员。';
});

/* Shared archive views consume the existing CMS records. */
const academicQuery = new URLSearchParams(location.search);
const academicPeople = () => allMembers().filter(person => !person.demo);
const academicPerson = id => academicPeople().find(person => person.id === id);
const academicHref = person => profiles.some(p => p.id === person.id)
  ? `profile-${encodeURIComponent(person.id)}.html`
  : `member-${encodeURIComponent(person.id)}.html`;
const academicPersonLink = person => `<a href="${academicHref(person)}">${copy(person.name)}</a>`;
const academicLinks = ids => [...new Set(ids)].map(academicPerson).filter(Boolean).map(academicPersonLink).join(' · ');
const academicGroup = person => profiles.includes(person) ? 'people' : person.group === '学生' ? 'students' : person.group === '毕业生' ? 'alumni' : 'staff';
const academicPaperLink = paper => `archive.html?paper=${encodeURIComponent(paper.id)}`;

// Topic assignments were reviewed against the titles in the source profiles.
const patentDirections = {
  'ZL202211569281.3':['eaf'], 'ZL202310631308.5':['eaf','jets'],
  'ZL202310170606.9':['eaf','jets'], 'ZL202211403816.X':['eaf','carbon','jets'],
  'ZL202211395767.X':['eaf','process'], 'US11788160B2':['converter','carbon'],
  'ZL202411359250.4':['converter'], 'ZL202411011348.0':['converter','carbon'],
  'ZL202411412231.3':['carbon','resources'], 'ZL202411359213.3':['converter','carbon'],
  'ZL202311646173.6':['converter','process'], 'ZL202310025825.8':['jets'],
  'ZL202211548126.3':['jets','process'], 'ZL202210239070.7':['converter','resources'],
  'ZL201810174520.2':['converter','process'], 'ZL201810541654.3':['jets'],
  'ZL202410872618.0':['resources'], 'ZL202311126109.5':['resources'],
  'ZL202110098327.7':['resources'], 'JP7664653':['resources']
};

function archivePatents() {
  return [...(cms?.archivePatents || [])].sort((a,b) => b.date.localeCompare(a.date) || a.number.localeCompare(b.number));
}

function archiveNav(active) {
  const items = [
    ['publications','archive.html','论文','Publications'],
    ['patents','archive.html?view=patents','专利库','Patents'], ['network','archive.html?view=network','Network','Network'],
    ['research','research.html','科研方向','Research areas']
  ];
  return `<nav class="subnav academic-nav" aria-label="${t('学术成果栏目','Publications sections')}">${items.map(([id,href,zh,en]) => `<a href="${href}" ${active===id?'aria-current="page"':''}>${t(zh,en)}</a>`).join('')}</nav>`;
}

function archivePatentLink(patent) {
  return `<a href="archive.html?view=patents#${escapeHtml(patent.number)}">${lang === 'zh' ? escapeHtml(patent.title) : copy(patent.entry)}</a>`;
}

function archiveTopicLinks(ids) {
  return ids.map(id => researchGroups.find(group => group.id === id)).filter(Boolean)
    .map(group => `<a href="research-${group.id}.html#development">${copy(group.title)}</a>`).join('');
}

function archiveRecordList(records, renderRecord) {
  return `<ul class="academic-records">${records.map(record => `<li>${renderRecord(record)}</li>`).join('')}</ul>`;
}

function archivePaperItem(paper) {
  return `<a href="${academicPaperLink(paper)}">${copy(paper.title)}</a><span>${escapeHtml(paper.journal)}${paper.year ? ` · ${paper.year}` : ''}</span>`;
}

function archiveSupervisorNames(person) {
  return [person.advisor, person.coAdvisor].map(name => name?.zh?.trim()).filter(Boolean);
}

function archiveTree() {
  const labels = [['people','导师','Faculty'],['students','在读学生','Students'],['alumni','毕业生','Alumni'],['staff','实验室工作人员','Lab staff']];
  return `<div class="academic-tree"><strong>${t('朱荣院士团队','Zhu Rong Group')}</strong><ul>${labels.map(([id,zh,en]) => {
    const members = academicPeople().filter(person => academicGroup(person) === id);
    const memberLinks = people => people.map(person => `<li>${academicPersonLink(person)}</li>`).join('');
    const cohorts = new Map();
    if (id === 'students' || id === 'alumni') {
      for (const person of members) {
        const year = String(id === 'students' ? person.entryYear : person.graduationYear || person.teamExit).match(/^\d{4}/)?.[0] || '';
        if (!cohorts.has(year)) cohorts.set(year,[]);
        cohorts.get(year).push(person);
      }
    }
    const cohortLabel = id === 'students' ? t('入学','enrolled') : t('毕业或离队','graduated or left');
    const branches = cohorts.size ? [...cohorts].sort(([a],[b]) => b.localeCompare(a)).map(([year,people]) =>
      `<li><details><summary>${year ? `${year} · ${cohortLabel}` : t('年份待补录','Year pending')} <span>${people.length}</span></summary><ul>${memberLinks(people)}</ul></details></li>`).join('') : memberLinks(members);
    return `<li><details ${id === 'people' ? 'open' : ''}><summary>${t(zh,en)} <span>${members.length}</span></summary><p><a href="${id}.html">${t('查看名录','Open directory')}</a></p><ul>${branches}</ul></details></li>`;
  }).join('')}</ul></div>`;
}

function archiveNetwork(person) {
  const papers = allPublications().filter(paper => paper.personIds.includes(person.id));
  const patents = archivePatents().filter(patent => patent.inventorIds.includes(person.id));
  const supervision = academicPeople().filter(other => other !== person && (
    archiveSupervisorNames(person).includes(other.name.zh) || archiveSupervisorNames(other).includes(person.name.zh)
  ));
  const branches = academicPeople().filter(other => other !== person).map(other => ({
    other, papers: papers.filter(paper => paper.personIds.includes(other.id)),
    patents: patents.filter(patent => patent.inventorIds.includes(other.id))
  })).filter(branch => branch.papers.length || branch.patents.length)
    .sort((a,b) => b.papers.length + b.patents.length - a.papers.length - a.patents.length);
  return `<div class="academic-tree"><strong>${academicPersonLink(person)}</strong><ul>
    <li><details open><summary>${t('指导关系','Supervision')}</summary><div class="academic-tree-content">${supervision.length ? supervision.map(academicPersonLink).join(' · ') : t('现有资料暂未记录可关联的指导关系。','No linked supervision records are available yet.')}</div></details></li>
    <li><details open><summary>${t('共同成果','Joint work')} <span>${branches.length}</span></summary>${branches.length ? `<ul>${branches.map(branch => `<li><details><summary>${copy(branch.other.name)} <span>${branch.papers.length} ${t('篇论文','papers')} · ${branch.patents.length} ${t('项专利','patents')}</span></summary><div class="academic-tree-content">${academicPersonLink(branch.other)}${archiveRecordList(branch.papers,archivePaperItem)}${archiveRecordList(branch.patents,archivePatentLink)}</div></details></li>`).join('')}</ul>` : `<p class="academic-tree-content">${t('现有资料暂未关联共同成果。','No joint work is linked in the current records.')}</p>`}</details></li>
  </ul></div>`;
}

function archiveProfileRecords(person) {
  const papers = allPublications().filter(paper => paper.personIds.includes(person.id)).sort((a,b) => (b.year || 0) - (a.year || 0));
  const patents = archivePatents().filter(patent => patent.personIds.includes(person.id));
  const tabs = [
    ['author-papers', `${t('论文','Publications')} · ${papers.length}`, papers.length ? publicationYearGroups(papers) : `<p>${t('成果待补录。','Publication records are pending.')}</p>`],
    ['fingerprint', 'Fingerprint', authorFingerprint(person,papers)],
    ['network', 'Network', authorNetwork(person,papers)]
  ];
  return `<section class="academic-profile-records author-academic-records" id="academic-records"><h2>${t('学术成果','Research outputs')}</h2>
    <div class="author-section-links" role="tablist" aria-label="${t('学术成果','Research outputs')}">${tabs.map(([id,label],index) => `<button type="button" role="tab" id="tab-${id}" aria-controls="${id}" aria-selected="${index===0}" tabindex="${index===0 ? 0 : -1}">${label}</button>`).join('')}</div>
    <div class="author-tab-content">${tabs.map(([id,,body],index) => `<section class="author-tab-panel" role="tabpanel" id="${id}" aria-labelledby="tab-${id}" tabindex="0" ${index ? 'hidden' : ''}>${body}</section>`).join('')}</div>
    ${patents.length ? `<details class="author-panel"><summary>${t('专利','Patents')} · ${patents.length}</summary>${archiveRecordList(patents,archivePatentLink)}</details>` : ''}</section>`;
}

function profileEditorHref(person) {
  return `people-editor.html?id=${encodeURIComponent(person.id)}`;
}

function profileLayoutClass(person) {
  return person.profileLayout==='stacked' ? ' profile-layout-stacked' : '';
}

function orderedProfileSections(person, defaults, sections) {
  return [...(person.profileSections || defaults).filter(key=>key!=='records'),'records'].map(key=>sections[key]).join('');
}

function renderAcademicMember() {
  const person = academicPerson(itemId || academicQuery.get('id'));
  if (!person) return titleBlock('ACADEMIC PROFILE','未找到成员','Member not found') + peopleNav() + `<section class="section page-body"><a href="people.html">${t('浏览人员队伍','Browse team members')}</a></section>`;
  const startYear=String(person.entryYear||person.teamEntry||'').slice(0,4);
  const endYear=String(person.teamExit||person.graduationYear||'').slice(0,4);
  const teamPeriod=[startYear,endYear].filter(Boolean).join('–');
  const teamHistory=[copy(person.role),teamPeriod].filter(Boolean).join(' · ');
  const supervision = [[t('导师','Supervisor'),person.advisor],[t('副导师','Co-supervisor'),person.coAdvisor]].filter(([,value])=>value?.zh);
  const experience = [[t('教育经历','Education'),person.education],[t('工作经历','Work experience'),person.workExperience],[t('研究兴趣','Research interests'),person.fields],[t('教育与工作经历','Education & appointments'),person.experience]];
  const sections = {
    bio: `<section class="member-biography" data-profile-field="intro" ${person.intro?.zh?'':'hidden'}><h2>${t('个人简述','Biography')}</h2><p>${copy(person.intro)}</p></section>`,
    experience: `${teamHistory?`<section class="member-team-history"><h2>${t('团队经历','Team history')}</h2><p>${teamHistory}</p></section>`:''}
      ${supervision.length ? `<dl class="alumni-facts">${supervision.map(([label,value])=>`<div><dt>${label}</dt><dd>${copy(value)}</dd></div>`).join('')}</dl>` : ''}
      ${experience.map(([label,items],index) => `<section ${index<2?`data-profile-field="${index===0?'education':'workExperience'}"`:''} ${items?.length?'':'hidden'}><h3>${label}</h3>${items?.length?list(items,false):''}</section>`).join('')}`,
    records: archiveProfileRecords(person)
  };
  return titleBlock('ACADEMIC PROFILE',person.name.zh,person.name.en||person.name.zh,copy(person.role))+peopleNav()+`<section class="section page-body academic-member-layout${profileLayoutClass(person)}">
    <aside>${person.photo ? `<img class="profile-large-photo" src="${escapeHtml(person.photo)}" alt="${copy(person.name)}">` : ''}${profileContact(person)}${person.affiliation?.zh ? `<p>${copy(person.affiliation)}</p>` : ''}${facultyWebLinks(person)}<p><a href="${academicGroup(person)}.html">${t('返回人员名录','Back to directory')}</a></p></aside>
    <article>${orderedProfileSections(person,['bio','experience','records'],sections)}</article></section>`;
}

function renderResearchTimeline(group) {
  const years = new Map();
  for (const paper of allPublications().filter(paper => paper.year && paper.categories.includes(group.id))) {
    if (!years.has(paper.year)) years.set(paper.year, []);
    years.get(paper.year).push(paper);
  }
  return `<section class="academic-timeline" id="development"><h2>${t('研究发展时间轴','Research timeline')}</h2>
    <ol class="research-wave">${[...years].sort(([a],[b]) => a-b).map(([year,papers]) => `
      <li class="research-wave-year"><div class="research-wave-entry"><time datetime="${year}">${year}</time>
        <ul>${papers.map(paper => `<li><a href="${academicPaperLink(paper)}">${copy(paper.title)}</a></li>`).join('')}</ul>
      </div></li>`).join('')}</ol></section>`;
}

function renderArchive() {
  if (publicationTimelineActive()) return renderPublicationExplorer();
  const view = academicQuery.get('view');
  const person = academicPerson(academicQuery.get('person'));
  const paper = allPublications().find(record => record.id === academicQuery.get('paper'));
  if (paper) return titleBlock('ACADEMIC ARCHIVE','论文详情','Publication record') + archiveNav('publications') +
    `<section class="section page-body academic-paper">${publicationRow(paper)}<div class="academic-links">${archiveTopicLinks(paper.categories)}</div></section>`;
  if (academicQuery.has('paper')) return titleBlock('ACADEMIC ARCHIVE','论文记录暂不可查看','Publication record unavailable') + archiveNav('publications') +
    `<section class="section page-body"><a href="publications.html">${t('查找已核验论文','Browse verified papers')}</a></section>`;

  let body;
  if (view === 'patents') {
    const patents = archivePatents().filter(patent => !person || patent.personIds.includes(person.id));
    body = `<h2>${person ? `${copy(person.name)} · ` : ''}${t('专利库','Patents')} · ${patents.length}</h2>
      ${person ? `<p>${academicPersonLink(person)} · <a href="archive.html?view=patents">${t('查看全部专利','Show all patents')}</a></p>` : ''}
      <label class="academic-control">${t('检索专利','Search patents')}<input id="archive-patent-search" type="search" placeholder="${t('专利号、标题或姓名','Number, title or name')}"></label>
      <p id="archive-patent-count" aria-live="polite"></p>
      ${patents.map(patent => `<article class="academic-patent" id="${escapeHtml(patent.number)}" data-patent><p class="academic-range">${escapeHtml(patent.number)} · ${escapeHtml(patent.date || t('日期待核验','Date pending'))}</p><h3>${lang === 'zh' ? escapeHtml(patent.title) : copy(patent.entry)}</h3><p>${copy(patent.entry)}</p>
      <p>${t('资料关联成员','Members linked in the source')} · ${academicLinks(patent.personIds)}</p><div class="academic-links">${archiveTopicLinks(patent.categories)}</div></article>`).join('')}`;
  } else if (view === 'network') {
    body = `<h2>Network</h2><p style="font-size:12px;color:#62747d"><a href="network-analysis.html" target="_blank" rel="noopener">全屏查看</a></p><iframe title="Network · 论文与专利合作网络" src="network-analysis.html" style="width:100%;height:1600px;border:0" loading="lazy"></iframe>`;
  } else {
    body = `<div class="academic-entry"><a href="publications.html"><strong>${allPublications().length}</strong>${t('论文与著作','Papers & books')}</a><a href="archive.html?view=patents"><strong>${archivePatents().length}</strong>${t('专利库','Patents')}</a><a href="archive.html?view=network"><strong>${academicPeople().length}</strong>${t('Network','Network')}</a></div>
      <div class="academic-split"><section><h2>${t('科研方向与发展轨迹','Research areas & timelines')}</h2><div class="academic-tree"><strong>${t('科研方向','Research areas')}</strong><ul>${researchGroups.map(group => {
        const records = allPublications().filter(paper => paper.categories.includes(group.id));
        return `<li><a href="research-${group.id}.html#development">${copy(group.title)}</a><small>${records.length} ${t('项已入库论文与著作','catalogued papers & books')}</small></li>`;
      }).join('')}</ul></div></section><section><h2>${t('团队成员','Team members')}</h2>${archiveTree()}</section></div>`;
  }
  return titleBlock('ACADEMIC ARCHIVE','学术成果','Publications') + archiveNav(view || 'archive') + `<section class="section page-body academic-workspace">${body}</section>`;
}

function bindArchive() {
  const tabs = [...document.querySelectorAll('.author-section-links [role="tab"]')];
  if (tabs.length) {
    const activate = (selected, updateUrl) => {
      tabs.forEach(tab => {
        const active = tab === selected;
        tab.setAttribute('aria-selected', active);
        tab.tabIndex = active ? 0 : -1;
        document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
      });
      if (updateUrl) history.replaceState(null,'','#'+selected.getAttribute('aria-controls'));
    };
    const syncHash = () => activate(tabs.find(tab => tab.getAttribute('aria-controls') === location.hash.slice(1)) || tabs[0], false);
    window.addEventListener('hashchange', syncHash);
    syncHash();
    tabs.forEach((tab,index) => {
      tab.addEventListener('click', () => activate(tab,true));
      tab.addEventListener('keydown', event => {
        const offset = {ArrowLeft:-1,ArrowRight:1}[event.key];
        const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs.at(-1) : offset ? tabs[(index+offset+tabs.length)%tabs.length] : null;
        if (next) { event.preventDefault(); activate(next,true); next.focus(); }
      });
    });
  }
  const wave = page === 'research-detail' ? document.querySelector?.('.research-wave') : null;
  if (wave && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => entries.forEach(({target,isIntersecting}) => {
      if (isIntersecting) { target.classList.add('is-visible'); observer.unobserve(target); }
    }), {rootMargin:'0px 0px -35px'});
    wave.classList.add('research-wave-motion');
    wave.querySelectorAll('.research-wave-year').forEach(year => observer.observe(year));
  }
  const search = page === 'archive' && academicQuery.get('view') === 'patents'
    ? document.getElementById('archive-patent-search') : null;
  if (search) {
    const records = [...document.querySelectorAll('[data-patent]')];
    const update = () => {
      const terms = search.value.normalize('NFKC').toLowerCase().trim().split(/\s+/).filter(Boolean);
      records.forEach(record => { record.hidden = !terms.every(term => record.textContent.normalize('NFKC').toLowerCase().includes(term)); });
      document.getElementById('archive-patent-count').textContent = `${t('检索结果','Results')} · ${records.filter(record => !record.hidden).length}`;
    };
    search.addEventListener('input',update);
    update();
  }
  if (['archive','research-detail'].includes(page) && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

/* Publication colors and author signatures derive from catalogued records. */
const researchColors = {converter:'#b25442',eaf:'#267b93',process:'#a77821',carbon:'#478660',resources:'#805d99',jets:'#387f79'};
const researchColor = id => researchColors[id] || '#647786';
const publicationTimelineActive = () => page === 'publications' || (page === 'archive' && !academicQuery.get('view') && !academicQuery.has('paper'));
const authorNameKey = value => String(value).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');

function timelineAuthors(paper) {
  const people = (paper.personIds || []).map(academicPerson).filter(Boolean);
  return String(paper.authors || '').split(/[,;，；]+/).map(name => name.trim()).filter(Boolean).map(name => {
    const person = people.find(person => Object.values(person.name).some(alias => authorNameKey(alias) === authorNameKey(name)));
    return person ? `<a href="${academicHref(person)}#academic-records">${escapeHtml(name)}</a>` : escapeHtml(name);
  }).join(', ');
}

function archiveTimelinePaper(paper) {
  return `<article class="paper-row timeline-paper" id="${escapeHtml(paper.id)}" style="--topic-color:${researchColor(paper.categories?.[0])}">
    <div class="timeline-paper-title"><span class="timeline-paper-name">${copy(paper.title)}</span></div>
  </article>`;
}

function timelinePaper(paper) {
  const categories = paper.categories || [];
  return `<article class="paper-row timeline-paper" id="${escapeHtml(paper.id)}" style="--topic-color:${researchColor(categories[0])}">
    <div class="timeline-paper-title"><a href="${escapeHtml(paperTarget(paper))}" target="_blank" rel="noopener noreferrer">${copy(paper.title)}</a><span class="timeline-topic-dots">${categories.map(id => {
      const topic = cms.publicationCategories.find(topic => topic.id === id);
      return topic ? `<a href="publications.html?theme=${encodeURIComponent(id)}" style="--topic-color:${researchColor(id)}" aria-label="${copy(topic.title)}" title="${copy(topic.title)}"></a>` : '';
    }).join('')}</span></div>
    <p class="timeline-paper-meta"><span>${escapeHtml(paper.journal)}</span>${timelineAuthors(paper)}</p>
  </article>`;
}

function publicationYearGroups(papers, renderPaper = archiveTimelinePaper) {
  const groups = new Map();
  for (const paper of papers) {
    const year = paper.year || t('待补录','Undated');
    if (!groups.has(year)) groups.set(year,[]);
    groups.get(year).push(paper);
  }
  return [...groups].map(([year,records]) => `<section class="paper-year-group"><h2 class="paper-year-heading">${escapeHtml(year)}</h2><div>${records.map(renderPaper).join('')}</div></section>`).join('');
}

function authorFingerprint(person, papers) {
  if (!papers.length) return `<p class="signature-empty">${t('论文记录待补充。','Publication records are pending.')}</p>`;
  const years = [...new Set(papers.map(paper => paper.year).filter(Boolean))].sort((a,b) => a-b);
  const topics = cms.publicationCategories.map(topic => ({...topic, papers:papers.filter(paper => paper.categories.includes(topic.id))})).filter(topic => topic.papers.length);
  return `<p class="signature-caption">${t('已入库论文的主题分布','Topics in catalogued publications')} · ${papers.length}</p>
    <div class="fingerprint-bars">${topics.map(topic => `<a href="publications.html?person=${encodeURIComponent(person.id)}&amp;theme=${topic.id}" style="--topic-color:${researchColor(topic.id)}"><span>${copy(topic.title)}</span><i style="--share:${topic.papers.length / papers.length * 100}%"></i><b>${topic.papers.length}</b></a>`).join('')}</div>
    <div class="fingerprint-scroll"><div class="fingerprint-matrix" style="--year-count:${years.length}"><span></span>${years.map(year => `<span class="fingerprint-year">${year}</span>`).join('')}${topics.map(topic => `<span class="fingerprint-topic" title="${copy(topic.title)}" style="--topic-color:${researchColor(topic.id)}">${copy(topic.title)}</span>${years.map(year => {
      const count = topic.papers.filter(paper => paper.year === year).length;
      return count ? `<a class="fingerprint-cell" href="publications.html?person=${encodeURIComponent(person.id)}&amp;theme=${topic.id}&amp;year=${year}" style="--topic-color:${researchColor(topic.id)};--cell-opacity:${Math.min(.3 + count * .2,1)}" aria-label="${copy(topic.title)} · ${year} · ${count}"><span>${count}</span></a>` : '<span class="fingerprint-cell empty"></span>';
    }).join('')}`).join('')}</div></div>`;
}

function authorNetwork(person, papers) {
  const peers = academicPeople().filter(peer => peer.id !== person.id).map(peer => ({peer,shared:papers.filter(paper => paper.personIds.includes(peer.id))})).filter(row => row.shared.length).sort((a,b) => b.shared.length-a.shared.length || a.peer.id.localeCompare(b.peer.id));
  if (!peers.length) return `<p class="signature-empty">${t('共同署名记录待补充。','Coauthorship records are pending.')}</p>`;
  const shown = peers.slice(0,10);
  const points = shown.map((row,index) => ({...row,x:320+222*Math.cos(index*2*Math.PI/shown.length-Math.PI/2),y:206+142*Math.sin(index*2*Math.PI/shown.length-Math.PI/2)}));
  return `<p class="signature-caption">${t('共同署名','Coauthorship')} · ${peers.length} ${t('位成员','members')}</p>
    <svg class="author-network" viewBox="0 0 640 420" role="img" aria-label="${copy(person.name)} · ${t('共同署名网络','Coauthorship network')}">
    ${points.map(row => `<line x1="320" y1="206" x2="${row.x}" y2="${row.y}" stroke="${researchColor(row.shared[0].categories[0])}" stroke-width="${Math.min(1+row.shared.length*.6,6)}" opacity=".4"/>`).join('')}
    <circle cx="320" cy="206" r="36" fill="#062d42"/><text x="320" y="210" text-anchor="middle" class="network-center">${copy(person.name)}</text>
    ${points.map(row => `<a href="${academicHref(row.peer)}#network"><title>${copy(row.peer.name)} · ${row.shared.length} ${t('篇共同论文','shared papers')}</title><circle cx="${row.x}" cy="${row.y}" r="${Math.min(8+row.shared.length,20)}" fill="${researchColor(row.shared[0].categories[0])}"/><text x="${row.x}" y="${row.y+35}" text-anchor="middle">${copy(row.peer.name)}</text><text x="${row.x}" y="${row.y+51}" text-anchor="middle" class="network-count">${row.shared.length}</text></a>`).join('')}</svg>
    <div class="network-records">${peers.map(row => `<details><summary>${copy(row.peer.name)} <span>${row.shared.length}</span></summary><p>${academicPersonLink(row.peer)}</p>${archiveRecordList(row.shared,archivePaperItem)}</details>`).join('')}</div>`;
}

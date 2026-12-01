function networkData(cms) {
  const clean = value => String(value || '').replace(/[<>&"']/g, char => ({'<':'‹','>':'›','&':'＆','"':'＂',"'":'’'}[char]));
  const roster = [...cms.faculty,...cms.students,...cms.alumni,...cms.staff].filter(person => !person.demo);
  const students = new Set(cms.students.map(person => person.id));
  const alumni = new Set(cms.alumni.map(person => person.id));
  const faculty = new Set(cms.faculty.map(person => person.id));
  const peopleById = new Map(roster.map(person => [person.id,person]));
  const repeated = new Set(roster.filter((person,index) => roster.findIndex(other => other.name.zh === person.name.zh) !== index).map(person => person.name.zh));
  const name = person => clean(person.name.zh + (repeated.has(person.name.zh) ? ` (${person.id})` : ''));
  const topics = new Map(cms.publicationCategories.map(topic => [topic.id,topic.title.zh]));
  function item(record, patent) {
    const members = (patent ? record.inventorIds : record.personIds).map(id => peopleById.get(id)).filter(Boolean);
    const title = clean(patent ? record.title : record.title.zh);
    const institutions = patent ? [] : networkAffiliations[(record.doi || '').toLowerCase()] || [];
    const advisors = members.filter(person => faculty.has(person.id));
    const campus = institutions.some(org => org.type === '校外高校/科研院所');
    const company = institutions.some(org => org.type === '校外企业合作');
    const coopAttr = campus && company ? '校外高校及企业合作' : institutions[0]?.type || '未记录合作单位';
    return {id:record.id || record.number, title, year:record.year, lang:/[\u4e00-\u9fa5]/.test(title)?'中文':'英文',
      journal:clean(record.journal || (patent ? '发明专利' : '')), firstAuthor:'', allAuthors:members.map(name).join('; '),
      internalAdvisors:advisors.map(name).join('; '), externalAdvisors:'',
      advisorMode:advisors.length ? (institutions.length ? '本组导师与校外单位' : '本组导师署名') : '未关联本组导师',
      coopAttr, institutions, org:institutions.map(org => org.name).join(' · '), citations:0, itemType:patent?'专利':'论文', doi:clean(record.doi || record.number),
      area:clean(record.categories.map(id=>topics.get(id)).filter(Boolean).join(' · '))};
  }
  return {papers:cms.publications.map(paper=>item(paper,false)),patents:cms.archivePatents.map(patent=>item(patent,true)),
    monographs:[],people:roster.map(person=>({name:name(person),role:person.id==='zhu'?'院士':faculty.has(person.id)?'导师':students.has(person.id)?'学生':alumni.has(person.id)?'毕业生':'实验室工作人员',org:clean(person.affiliation?.zh)}))};
}

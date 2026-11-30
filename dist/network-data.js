function networkData(cms) {
  const clean = value => String(value || '').replace(/[<>&"']/g, char => ({'<':'‹','>':'›','&':'＆','"':'＂',"'":'’'}[char]));
  const roster = [...cms.faculty,...cms.students,...cms.alumni,...cms.staff];
  const faculty = new Set(cms.faculty.map(person => person.id));
  const peopleById = new Map(roster.map(person => [person.id,person]));
  const repeated = new Set(roster.filter((person,index) => roster.findIndex(other => other.name.zh === person.name.zh) !== index).map(person => person.name.zh));
  const name = person => clean(person.name.zh + (repeated.has(person.name.zh) ? ` (${person.id})` : ''));
  const topics = new Map(cms.publicationCategories.map(topic => [topic.id,topic.title.zh]));
  function item(record, patent) {
    const members = (patent ? record.inventorIds : record.personIds).map(id => peopleById.get(id)).filter(Boolean);
    const title = clean(patent ? record.title : record.title.zh);
    return {id:record.id || record.number, title, year:record.year, lang:/[\u4e00-\u9fa5]/.test(title)?'中文':'英文',
      journal:clean(record.journal || (patent ? '发明专利' : '')), firstAuthor:'', allAuthors:members.map(name).join('; '),
      internalAdvisors:members.filter(person=>faculty.has(person.id)).map(name).join('; '), externalAdvisors:'',
      advisorMode:'', coopAttr:'', org:'', citations:0, itemType:patent?'专利':'论文', doi:clean(record.doi || record.number),
      area:clean(record.categories.map(id=>topics.get(id)).filter(Boolean).join(' · '))};
  }
  return {papers:cms.publications.map(paper=>item(paper,false)),patents:cms.archivePatents.map(patent=>item(patent,true)),
    monographs:[],people:roster.map(person=>({name:name(person),role:person.id==='zhu'?'院士核心':faculty.has(person.id)?'内部导师':'内部学生/成员',org:clean(person.affiliation?.zh)}))};
}

function bindNetworkMotion() {
  document.querySelectorAll('.author-network').forEach(svg => {
    if (svg.dataset.interactive) return;
    svg.dataset.interactive = 'true';
    let timer;
    let current = '';
    function draw(id) {
      const person = academicPerson(id);
      if (!person || current === id) return;
      current = id;
      const papers = allPublications().filter(p => p.personIds.includes(id));
      const container = document.createElement('div');
      container.innerHTML = authorNetwork(person,papers);
      const fresh = container.querySelector('svg');
      if (!fresh) return;
      svg.innerHTML = fresh.innerHTML;
      svg.querySelectorAll('line').forEach((line,index) => {
        const x1=+line.getAttribute('x1'), y1=+line.getAttribute('y1'), x2=+line.getAttribute('x2'), y2=+line.getAttribute('y2');
        const path=document.createElementNS('http://www.w3.org/2000/svg','path');
        path.setAttribute('d',`M ${x1} ${y1} Q ${(x1+x2)/2+(y2-y1)*.22} ${(y1+y2)/2-(x2-x1)*.22} ${x2} ${y2}`);
        for(const key of ['stroke','stroke-width','opacity']) path.setAttribute(key,line.getAttribute(key));
        path.setAttribute('fill','none');
        path.style.animationDelay=`${index*35}ms`;
        line.replaceWith(path);
      });
      svg.querySelectorAll('a').forEach(node => {
        const href=node.getAttribute('href');
        const peer=academicPeople().find(p=>href.startsWith(academicHref(p)+'#'));
        if (!peer) return;
        node.setAttribute('tabindex','0');
        node.addEventListener('pointerenter',()=>{clearTimeout(timer);timer=setTimeout(()=>draw(peer.id),550);});
        node.addEventListener('pointerleave',()=>clearTimeout(timer));
        node.addEventListener('focus',()=>{clearTimeout(timer);timer=setTimeout(()=>draw(peer.id),800);});
        node.addEventListener('blur',()=>clearTimeout(timer));
      });
      const center=svg.querySelector('.network-center');
      if(center) {
        center.parentElement.setAttribute('aria-label',person.name.zh);
        center.innerHTML=`<a href="${academicHref(person)}">${copy(person.name)}</a>`;
      }
      const panel=svg.closest('.author-panel') || svg.parentElement;
      const caption=panel.querySelector('.signature-caption');
      if(caption) caption.textContent=person.name[lang]+' · '+t('共同署名网络','Coauthorship network');
      const records=panel.querySelector('.network-records');
      const nextRecords=container.querySelector('.network-records');
      if(records&&nextRecords) records.innerHTML=nextRecords.innerHTML;
    }
    const initial = academicQuery.get('person') || itemId || 'zhu';
    draw(initial);
  });
}

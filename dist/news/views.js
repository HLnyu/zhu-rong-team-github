const recentNews = () => [...newsItems].sort((a, b) => b.date.localeCompare(a.date));
const articleRecord = () => newsItems.find(item => item.id === itemId);

function newsCards(items) {
  if (!items.length) return `<p class="content-empty">${t('暂无新闻','No news published yet.')}</p>`;
  return `<div class="news-grid">${items.map(item => `
    <a href="${escapeHtml(item.href || ("news-"+item.id+".html"))}" class="news-card">
      ${item.image ? `<div class="news-photo"><img src="${escapeHtml(item.image)}" alt="" loading="lazy"></div>` : ''}
      <div class="news-card-copy">
        <p class="news-meta"><span>${copy(item.kind)}</span><time datetime="${escapeHtml(item.date)}">${escapeHtml(item.date)}</time></p>
        <h3>${copy(item.title)}</h3><p>${copy(item.summary)}</p>
      </div>
    </a>`).join('')}</div>`;
}

function renderNews() {
  const items = recentNews();
  const categories = [...new Set(items.map(item => item.kind.zh))];
  const selected = new URLSearchParams(location.search).get('category');
  const filtered = categories.includes(selected);
  const categoryLinks = categories.map(category => {
    const item = items.find(entry => entry.kind.zh === category);
    return `<a href="news.html?category=${encodeURIComponent(category)}"${selected === category ? ' aria-current="page"' : ''}>${copy(item.kind)}</a>`;
  }).join('');
  return titleBlock('NEWS','新闻动态','News') + `
    <section class="section page-body news-archive">
      <nav class="subnav" aria-label="${t('新闻分类','News categories')}">
        <a href="news.html"${filtered ? '' : ' aria-current="page"'}>${t('全部新闻','All news')}</a>
        ${categoryLinks}
      </nav>
      <h2>${filtered ? copy(items.find(item => item.kind.zh === selected).kind) : t('新闻归档','News archive')}</h2>
      ${newsCards(filtered ? items.filter(item => item.kind.zh === selected) : items)}
    </section>`;
}

function renderFeaturedArticle() {
  const item = articleRecord();
  const back = `<a class="text-link" href="news.html">${t('返回新闻列表','Back to news')}</a>`;
  if (!item) return titleBlock('NEWS','新闻未找到','Article unavailable') + `<section class="section page-body">${back}</section>`;
  return `
    <article class="news-story">
      <header class="article-header section">
        <div class="breadcrumbs"><a href="news.html">${t('新闻动态','News')}</a><span>/</span><span>${copy(item.kind)}</span></div>
        <p class="eyebrow dark">${copy(item.kind)}</p>
        <h1>${copy(item.title)}</h1>
        <p class="article-meta"><time datetime="${escapeHtml(item.date)}">${escapeHtml(item.date)}</time>${item.source ? `<span>${t('来源：','Source: ')}${copy(item.source)}</span>` : ''}</p>
      </header>
      <div class="news-article section">
        <p class="article-lead">${copy(item.summary)}</p>
        ${item.image ? `<figure><img src="${escapeHtml(item.image)}" class="article-cover" alt="${copy(item.imageAlt || item.title)}">${item.caption ? `<figcaption>${copy(item.caption)}</figcaption>` : ''}</figure>` : ''}
        ${item.paragraphs.map(paragraph => `<p>${copy(paragraph)}</p>`).join('')}
        ${(item.gallery || []).map(photo => `<figure><img src="${escapeHtml(photo.image)}" class="article-cover" alt="${copy(photo.alt || photo.caption)}" loading="lazy">${photo.caption ? `<figcaption>${copy(photo.caption)}</figcaption>` : ''}</figure>`).join('')}
        ${item.screenshot ? `<details class="source-screenshot"><summary>${t('查看原始报道截图','View the original report screenshot')}</summary><img src="${escapeHtml(item.screenshot)}" alt="${t('原始报道长截图','Original report screenshot')}" loading="lazy"></details>` : ''}
        ${item.links?.length ? `<ul class="news-source-links">${item.links.map(link => `<li><a class="text-link" href="${escapeHtml(link.url)}" target="_blank" rel="noopener">${copy(link.label)}</a></li>`).join('')}</ul>` : ''}
        ${back}
      </div>
    </article>`;
}

function renderNewsBroadcast() {
  const feature = newsItems.find(item => item.id === 'da-xiansheng');
  return `<aside class="news-broadcast news-feature" aria-label="${t('北京卫视节目专题','Beijing Satellite TV feature')}">
    <div class="news-feature-copy">
      <p class="eyebrow">${t('北京卫视 · 科学文化节目','Beijing Satellite TV · Science and culture')}</p>
      <h3>${copy(feature.title)}</h3>
      <p>${copy(feature.summary)}</p>
      ${feature.trailerFile ? `<video class="news-feature-player" controls playsinline preload="metadata" poster="${escapeHtml(feature.image)}" aria-label="${t('《大先生》节目预告','Da Xiansheng trailer')}"><source src="${escapeHtml(feature.trailerFile)}" type="video/mp4"></video>` : ''}
      <div class="news-feature-links">
        <a class="button" href="${escapeHtml(feature.links[0].url)}" target="_blank" rel="noopener">${copy(feature.links[0].label)}</a>
        <a class="text-link" href="news-da-xiansheng.html">${t('阅读节目专题','Read the feature')}</a>
      </div>
    </div>
    <div class="news-feature-channel">
      <strong>${t('北京卫视观看入口','Watch Beijing Satellite TV')}</strong>
      <span>${t('《大先生》· 12月1日','Da Xiansheng · December 1')}</span>
      <a href="https://www.btime.com/btv/btvws_index" target="_blank" rel="noopener">${t('前往北京时间频道','Open the official channel')}</a>
      <a href="https://weibo.com/7814162087/5370898708169710" target="_blank" rel="noopener">${t('查看微博节目原帖','Open the Weibo post')}</a>
    </div>
  </aside>`;
}

function renderNewsCarousel() {
  const items = recentNews().slice(0, 4);
  if (!items.length) return newsCards(items);
  return `<div class="news-carousel" tabindex="0" role="region" aria-label="${t('近期新闻轮播，使用方向键切换','Recent news carousel, use arrow keys to navigate')}">
    ${items.map((item, i) => `<div class="news-slide"${i ? ' hidden' : ''}>${newsCards([item])}</div>`).join('')}
    <div class="news-carousel-progress" aria-hidden="true">${items.map((_, i) => `<span${i ? '' : ' class="active"'}></span>`).join('')}</div>
  </div>`;
}

let newsCarouselTimer;
function bindNewsCarousel() {
  clearInterval(newsCarouselTimer);
  const carousel = main.querySelector('.news-carousel');
  if (!carousel) return;
  const slides = [...carousel.querySelectorAll('.news-slide')];
  const markers = [...carousel.querySelectorAll('.news-carousel-progress span')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointerThreshold = 70;
  let index = 0;
  let pointerStart;
  let touchStart;

  function show(step) {
    slides[index].hidden = true;
    markers[index].classList.remove('active');
    index = (index + step + slides.length) % slides.length;
    slides[index].dataset.direction = step > 0 ? 'next' : 'previous';
    slides[index].hidden = false;
    markers[index].classList.add('active');
  }

  carousel.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') pointerStart = event.clientY;
  });
  carousel.addEventListener('pointerleave', () => { pointerStart = undefined; });
  carousel.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || pointerStart === undefined || carousel.matches(':focus-within')) return;
    const distance = event.clientY - pointerStart;
    if (Math.abs(distance) < pointerThreshold) return;
    pointerStart = event.clientY;
    show(Math.sign(distance));
  });
  carousel.addEventListener('touchstart', event => {
    touchStart = event.changedTouches[0];
  }, { passive: true });
  carousel.addEventListener('touchend', event => {
    if (!touchStart) return;
    const end = event.changedTouches[0];
    const horizontal = end.clientX - touchStart.clientX;
    const vertical = end.clientY - touchStart.clientY;
    touchStart = undefined;
    if (Math.abs(horizontal) >= 50 && Math.abs(horizontal) > Math.abs(vertical)) show(-Math.sign(horizontal));
  }, { passive: true });
  carousel.addEventListener('touchcancel', () => { touchStart = undefined; });
  carousel.addEventListener('keydown', event => {
    const steps = {ArrowUp:-1, ArrowLeft:-1, ArrowDown:1, ArrowRight:1};
    if (!(event.key in steps)) return;
    event.preventDefault();
    if (event.target !== carousel) carousel.focus({preventScroll:true});
    show(steps[event.key]);
  });
  newsCarouselTimer = setInterval(() => {
    if (!reducedMotion.matches && !document.hidden && !carousel.matches(':hover, :focus-within')) show(1);
  }, 6500);
}

const featuredNews = [
  {
    "id": "hbis-workstation",
    "date": "2026-11-19",
    "kind": {
      "zh": "团队动态",
      "en": "Team news"
    },
    "title": {
      "zh": "朱荣院士河北省（河钢）工作站揭牌成立",
      "en": "Academician Rong Zhu’s Hebei (HBIS) Workstation inaugurated"
    },
    "summary": {
      "zh": "11月17日，朱荣院士河北省（河钢）工作站在河钢集团张宣科技揭牌。工作站将推进钢铁绿色低碳技术联合攻关与工程化应用。",
      "en": "The workstation was inaugurated at HBIS Zhangxuan Technology on November 17 to advance joint research and industrial applications in low-carbon steelmaking."
    },
    "source": {
      "zh": "北京科技大学科研院",
      "en": "USTB Office of Scientific Research"
    },
    "paragraphs": [
      {
        "zh": "北京科技大学校长吕昭平、中国工程院院士朱荣、河钢集团党委书记兼董事长刘键等出席成立大会。揭牌前，吕昭平一行调研了张宣科技氢冶金示范项目，并参观了工作站实验室。",
        "en": "USTB President Zhaoping Lü, Academician Rong Zhu and HBIS Chairman Jian Liu attended the inauguration. Before the ceremony, the USTB delegation visited the hydrogen metallurgy demonstration project and workstation laboratory."
      },
      {
        "zh": "工作站将围绕氢冶金、低碳电弧炉冶炼、二氧化碳资源化利用和高端特种钢材研发开展校企联合攻关，并推进人才联合培养。",
        "en": "USTB and HBIS will collaborate on hydrogen metallurgy, low-carbon electric arc furnace steelmaking, carbon dioxide utilization and advanced specialty steels, as well as joint training."
      }
    ],
    "links": [
      {
        "url": "https://research.ustb.edu.cn/xwdt/036d18195a034cbd8ccf284cd45b0820.htm",
        "label": {
          "zh": "北京科技大学科研院报道",
          "en": "USTB report"
        }
      },
      {
        "url": "http://css.hebei.gov.cn/2026-11/23/content_9583998.htm",
        "label": {
          "zh": "河北省政府网站相关链接",
          "en": "Hebei government link"
        }
      },
      {
        "url": "http://m.article.reader.club/ycbnews/1127/257505.shtml",
        "label": {
          "zh": "相关媒体链接",
          "en": "Related media link"
        }
      }
    ],
    "image": "news/assets/hbis-workstation.jpg",
    "imageAlt": {
      "zh": "朱荣院士河北省（河钢）工作站成立大会现场",
      "en": "Inauguration of the Academician Rong Zhu Hebei (HBIS) Workstation"
    },
    "caption": {
      "zh": "工作站成立大会现场。图片来源：所提供的报道 PDF。",
      "en": "Workstation inauguration. Photo from the supplied report."
    },
    "gallery": [
      {
        "image": "news/assets/hbis-workstation-visit.jpg",
        "caption": {
          "zh": "与会人员现场调研。图片来源：所提供的报道 PDF。",
          "en": "Attendees during a site visit. Photo from the supplied report."
        }
      }
    ]
  },
  {
    "id": "da-xiansheng",
    "date": "2026-12-01",
    "kind": {
      "zh": "视频专题",
      "en": "Video feature"
    },
    "title": {
      "zh": "《大先生》｜走近朱荣院士",
      "en": "Da Xiansheng | In conversation with Academician Rong Zhu"
    },
    "summary": {
      "zh": "废钢如何炼成高品质钢材？跟随北京卫视科学文化节目《大先生》，从朱荣院士的研究出发，了解钢铁冶金如何迈向低碳。",
      "en": "How can scrap become high-quality steel? This feature introduces Academician Rong Zhu’s research on low-carbon steelmaking alongside Beijing Satellite TV’s science programme."
    },
    "paragraphs": [
      {
        "zh": "朱荣院士长期从事炼钢与喷射冶金研究。他带领团队开发的电弧炉复合吹炼技术已在钢铁企业实现产业化应用。以废钢为主要原料的电炉短流程，是理解钢铁行业如何降低碳排放的一条技术路径。",
        "en": "Rong Zhu has long worked on steelmaking and jet metallurgy. His team’s combined blowing technology for electric arc furnaces has been adopted by steel producers. Short-route electric arc furnace steelmaking based on scrap offers one way to understand how the industry can reduce emissions."
      }
    ],
    "links": [
      {
        "url": "https://weixin.qq.com/sph/A4aiIImb59",
        "label": {
          "zh": "在微信视频号观看预告",
          "en": "Watch the trailer on WeChat Channels"
        }
      },
      {
        "url": "https://haokan.baidu.com/v?pd=wisenatural&vid=9828726172635155313",
        "label": {
          "zh": "好看视频观看入口",
          "en": "Watch on Haokan Video"
        }
      },
      {
        "url": "https://mp.weixin.qq.com/s/jOvSVZ607YgBD6D2lbAltA",
        "label": {
          "zh": "微信公众号报道",
          "en": "WeChat article"
        }
      },
      {
        "url": "https://news.ustb.edu.cn/info/1241/75290.htm",
        "label": {
          "zh": "延伸阅读｜为钢铁冶金行业降碳赋能",
          "en": "Further reading: Lowering emissions in steelmaking"
        }
      }
    ],
    "image": "assets/zhu-rong.jpg",
    "imageAlt": {
      "zh": "朱荣院士肖像",
      "en": "Portrait of Academician Rong Zhu"
    }
  }
];

import qrGenerator from './qrcodegen.js';
import { contactGroups, forms, newsFields } from './fields.js';
import { api, el, groupFields, message, photoCard } from './ui.js';

const byId = id => document.getElementById(id);
const login = byId('login');
const workspace = byId('workspace');
const filters = byId('filters');
const review = byId('review');
const reviewForm = byId('review-form');
const serviceMessage = byId('service-message');
const reviewMessage = byId('review-message');
const statusNames = { pending: '待处理', archived: '已归档', published: '已发布' };
const tableColumns = {
  contact: ['姓名', '年级', '工作单位', '电话', '近照', '状态', '操作'],
  news: ['新闻标题', '活动日期', '主办方', '照片', '状态', '操作']
};
let token = '';
let kind = 'contact';
let service = {};
let next;
let loaded = 0;
let listRequest = 0;
let activeRecord;
let temporaryUrls = [];

function secure(path, options = {}) {
  return api('admin/' + path, {
    ...options,
    headers: { ...options.headers, Authorization: 'Bearer ' + token }
  });
}

function recordPath(id) {
  return 'records/' + id;
}

function lock(form, value) {
  for (const control of form.elements) control.disabled = value;
}

function resetFilters() {
  filters.reset();
  byId('search').placeholder = kind === 'contact' ? '姓名、年级、工作单位或电话' : '标题或主办方';
  byId('status-filter').replaceChildren(new Option('全部状态', ''),
    ...Object.entries(statusNames).filter(([key]) => kind === 'news' || key !== 'published')
      .map(([key, label]) => new Option(label, key)));
  byId('records-caption').textContent = forms[kind].title;
  byId('table-head').replaceChildren(...tableColumns[kind].map(text => el('th', { scope: 'col' }, text)));
  byId('export').hidden = kind !== 'contact';
}

function rowFor(record) {
  const row = el('tr');
  const d = record.data;
  const values = kind === 'contact'
    ? [d.name, d.cohort, d.employer, d.phone, record.photoCount ? '已上传' : '']
    : [d.title || '海报投稿', d.date, d.organizer, String(record.photoCount) + ' 张'];
  for (const value of values) row.append(el('td', {}, value || '—'));
  const status = el('td');
  status.append(el('span', { className: 'badge' }, statusNames[record.status]));
  row.append(status);
  const actions = el('td');
  actions.append(el('button', {
    type: 'button', className: 'plain', onclick: () => openReview(record.id)
  }, '查看'));
  row.append(actions);
  return row;
}

async function loadRecords(append = false) {
  const request = ++listRequest;
  const params = new URLSearchParams(new FormData(filters));
  if (append && next) Object.entries(next).forEach(([key, value]) => params.set(key, value));
  const result = await (await secure(kind + '?' + params)).json();
  if (request !== listRequest) return;
  if (!append) {
    byId('records').replaceChildren();
    loaded = 0;
  }
  byId('records').append(...result.records.map(rowFor));
  next = result.next;
  loaded += result.records.length;
  byId('results').textContent = loaded ? '已显示 ' + loaded + ' 条记录' : '暂无符合条件的记录';
  byId('more').hidden = !next;
}

async function refresh(append = false) {
  message(serviceMessage, '');
  byId('more').disabled = true;
  if (!append) {
    byId('records').replaceChildren();
    byId('more').hidden = true;
    byId('results').textContent = '正在读取记录…';
  }
  try {
    await loadRecords(append);
  } catch (error) {
    if (error.status === 401) logout();
    message(serviceMessage, error.message, true);
    byId('results').textContent = '读取失败';
  } finally {
    byId('more').disabled = false;
  }
}

function logout() {
  ++listRequest;
  token = '';
  if (review.open) review.close();
  if (byId('qr').open) byId('qr').close();
  workspace.hidden = true;
  login.hidden = false;
  login.reset();
  byId('records').replaceChildren();
  message(serviceMessage, '');
}

login.addEventListener('submit', async event => {
  event.preventDefault();
  token = login.elements.token.value.trim();
  lock(login, true);
  message(serviceMessage, '');
  try {
    resetFilters();
    await loadRecords();
    login.reset();
    login.hidden = true;
    workspace.hidden = false;
  } catch (error) {
    token = '';
    message(serviceMessage, error.message, true);
  } finally {
    lock(login, false);
  }
});
byId('logout').addEventListener('click', logout);
filters.addEventListener('submit', event => { event.preventDefault(); refresh(); });
byId('more').addEventListener('click', () => refresh(true));
workspace.querySelectorAll('[data-kind]').forEach(button => {
  button.addEventListener('click', () => {
    if (kind === button.dataset.kind) return;
    kind = button.dataset.kind;
    workspace.querySelectorAll('[data-kind]').forEach(tab => tab.setAttribute('aria-pressed', String(tab === button)));
    resetFilters();
    refresh();
  });
});

function showQr() {
  const target = new URL('./index.html?form=' + kind, location.href);
  const qr = qrGenerator.QrCode.encodeText(target.href, qrGenerator.QrCode.Ecc.MEDIUM);
  const canvas = byId('qr-image');
  const quiet = 4;
  const step = 10;
  canvas.width = canvas.height = (qr.size + quiet * 2) * step;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000';
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      if (qr.getModule(x, y)) ctx.fillRect((x + quiet) * step, (y + quiet) * step, step, step);
    }
  }
  byId('qr-title').textContent = forms[kind].title + '二维码';
  byId('qr-note').textContent = /^(localhost|127\.)/.test(target.hostname)
    ? '当前是本机预览地址。部署后请在正式网址重新生成可分享的二维码。'
    : '用微信或手机相机扫码进入表单。';
  byId('qr-download').href = canvas.toDataURL('image/png');
  byId('qr-download').download = kind === 'contact' ? '团队通讯录收集二维码.png' : '团队新闻投稿二维码.png';
  byId('open-form').href = target.href;
  byId('qr-url').value = target.href;
  byId('qr').showModal();
}

byId('show-qr').addEventListener('click', showQr);
document.querySelectorAll('[data-close]').forEach(button => {
  button.addEventListener('click', () => byId(button.dataset.close).close());
});
byId('export').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    const response = await secure('contacts.csv');
    const url = URL.createObjectURL(await response.blob());
    el('a', { href: url, download: '团队通讯录.csv' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) {
    message(serviceMessage, error.message, true);
  } finally {
    button.disabled = false;
  }
});

function clearReview() {
  reviewForm.hidden = true;
  activeRecord = undefined;
  temporaryUrls.forEach(url => URL.revokeObjectURL(url));
  temporaryUrls = [];
}
review.addEventListener('close', clearReview);

function action(value, text, primary = false) {
  return el('button', { value, type: 'submit', className: primary ? 'primary' : 'secondary' }, text);
}

function populate(record) {
  activeRecord = record;
  const { kind, data, status, live } = record;
  byId('review-title').textContent = kind === 'contact' ? data.name : data.title || '海报投稿';
  byId('review-meta').replaceChildren(statusNames[status] + ' · ' + new Date(record.created_at).toLocaleString('zh-CN'));
  if (live) byId('review-meta').append(' · ', el('a', {
    href: '../news-update.html?id=' + record.id, target: '_blank', rel: 'noopener'
  }, '查看官网'));
  if (kind === 'contact') byId('review-meta').append(' · 官网授权：' +
    ({ yes: '同意审核后展示', no: '仅限内部' }[data.publicConsent] || '未取得'));
  const fields = byId('review-fields');
  fields.replaceChildren(...(kind === 'contact'
    ? contactGroups.map(([label, items]) =>
      groupFields(items.map(field => ({ ...field, required: field.key === 'name' })), data, label))
    : [groupFields(newsFields, data)]));
  const buttons = byId('review-actions');
  buttons.replaceChildren(action('save', '保存修改', kind === 'contact'));
  if (status === 'archived') {
    buttons.append(action('restore', '恢复记录'));
  } else {
    if (kind === 'news') buttons.append(action('publish', live ? '更新官网' : '批准发布', true));
    if (live) buttons.append(action('unpublish', '从官网撤下'));
    buttons.append(action('archive', '归档'));
  }
  const showRecognition = kind === 'news' && data.poster && record.photoCount > 0;
  byId('recognition-actions').hidden = !showRecognition || !service.recognition;
  message(byId('recognition-message'), showRecognition && !service.recognition ? '海报识别尚未配置，可手动补齐。' : '');
  byId('review-photos').replaceChildren();
  reviewForm.hidden = false;
}

async function openReview(id) {
  clearReview();
  byId('review-title').textContent = '正在读取…';
  byId('review-meta').textContent = '';
  message(reviewMessage, '');
  review.showModal();
  try {
    const record = await (await secure(recordPath(id))).json();
    if (!review.open) return;
    populate(record);
    const imageResults = await Promise.allSettled(Array.from({ length: record.photoCount }, (_, i) =>
      secure(recordPath(id) + '/photos/' + i).then(response => response.blob())));
    if (!review.open || activeRecord?.id !== id) return;
    imageResults.forEach((result, i) => {
      if (result.status !== 'fulfilled') {
        byId('review-photos').append(el('p', {}, '照片 ' + (i + 1) + '读取失败'));
        return;
      }
      const url = URL.createObjectURL(result.value);
      temporaryUrls.push(url);
      const card = photoCard(url, i, record.kind === 'news', i === record.cover, null,
        () => window.open(url, '_blank', 'noopener'));
      byId('review-photos').append(card);
    });
  } catch (error) {
    byId('review-title').textContent = '无法读取资料';
    byId('review-meta').textContent = error.message;
  }
}

function selectedCover(record) {
  return Number(new FormData(reviewForm).get('cover') ?? record.cover);
}

reviewForm.addEventListener('submit', async event => {
  event.preventDefault();
  const record = activeRecord;
  const action = event.submitter?.value || 'save';
  if (!record) return;
  if (['unpublish', 'archive'].includes(action) && record.live &&
    !window.confirm('此操作将从官网撤下这条新闻。继续吗？')) return;
  const data = Object.fromEntries(new FormData(reviewForm));
  data.poster = Boolean(record.data.poster);
  const cover = selectedCover(record);
  lock(reviewForm, true);
  message(reviewMessage, '正在处理…');
  try {
    const response = await secure(recordPath(record.id), {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, cover, data, version: record.version })
    });
    const updated = await response.json();
    review.close();
    await refresh();
    const messageText = action === 'publish' ? '已更新官网新闻。' : action === 'unpublish' ? '已从官网撤下。' :
      updated.status === 'archived' ? '记录已归档。' : '记录已保存。';
    message(serviceMessage, messageText);
  } catch (error) {
    message(reviewMessage, error.message, true);
  } finally {
    lock(reviewForm, false);
  }
});

byId('recognize').addEventListener('click', async event => {
  const record = activeRecord;
  if (!record) return;
  const feedback = byId('recognition-message');
  const button = event.currentTarget;
  button.disabled = true;
  message(feedback, '正在读取海报…');
  try {
    const response = await secure(recordPath(record.id) + '/recognize/' + selectedCover(record), { method: 'POST' });
    const suggestion = await response.json();
    if (!review.open || activeRecord?.id !== record.id) return;
    let applied = 0;
    for (const key of ['title', 'date', 'organizer', 'summary']) {
      if (suggestion[key] && !reviewForm.elements[key].value.trim()) {
        reviewForm.elements[key].value = suggestion[key];
        applied++;
      }
    }
    message(feedback, applied ? '已填入 ' + applied + ' 个空白字段。请核对识别结果并补充正文。' :
      '未填入新字段。已填写的内容保留，请手动补齐所需信息。');
  } catch (error) {
    message(feedback, error.message, true);
  } finally {
    button.disabled = false;
  }
});

try {
  service = await (await api('status')).json();
  if (service.local) message(serviceMessage, '本地试运行。后台只显示本机测试记录。');
  else if (!service.configured) message(serviceMessage, '收集服务尚未部署完成。', true);
} catch (error) {
  message(serviceMessage, error.message, true);
}

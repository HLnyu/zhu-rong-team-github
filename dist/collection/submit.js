import { contactGroups, forms, maxPhotoBytes, newsFields, photoLimits } from './fields.js';
import { api, el, groupFields, message, photoCard } from './ui.js';

const kind = new URLSearchParams(location.search).get('form') === 'news' ? 'news' : 'contact';
const form = document.getElementById('submission');
const picker = document.getElementById('picker');
const submit = document.getElementById('submit-button');
const feedback = document.getElementById('form-message');
const photos = document.getElementById('photos');
const fields = document.getElementById('fields');
const title = forms[kind];
const limit = photoLimits[kind];
const uploads = [];
let cover = 0;
let ready = false;
let busy = false;
let requestId;
let poster;

document.title = title.title + ' · 朱荣院士团队';
document.getElementById('form-title').textContent = title.title;
document.getElementById('form-description').textContent = title.description;
document.getElementById('photo-label').textContent = title.photoLabel;
document.getElementById('photo-help').textContent =
  '最多 ' + limit + ' 张。手机照片会尝试转换为 JPEG 并压缩，上传后单张不超过 3 MB。';
document.getElementById('consent-label').textContent = title.consent;
document.getElementById('restart').search = '?form=' + kind;
document.querySelector('[data-kind="' + kind + '"]').setAttribute('aria-current', 'page');

if (kind === 'contact') {
  fields.append(...contactGroups.map(([label, items]) => groupFields(items, {}, label)));
  const permission = el('fieldset', { className: 'permission' });
  permission.append(el('legend', {}, '官网展示授权'));
  const select = el('select', { name: 'publicConsent', required: true });
  select.append(new Option('请选择', ''), new Option('同意审核后展示列出的资料', 'yes'),
    new Option('仅用于团队内部通讯录', 'no'));
  const label = el('label', { className: 'field' });
  label.append(el('span', {}, '请选择是否同意'), select);
  permission.append(el('p', { className: 'help' },
    '可展示姓名、学位、照片、团队起止时间、现工作单位、教育和工作经历、个人主页和简介、导师和副导师。现任职务、电话、邮箱和微信号仅供内部使用。'), label);
  form.querySelector('.form-bottom').prepend(permission);
} else {
  poster = el('input', { type: 'checkbox', name: 'poster', value: 'yes' });
  const label = el('label', { className: 'check poster-toggle' });
  label.append(poster, '我提交的是活动海报，可由管理员补齐新闻稿');
  fields.append(label, groupFields(newsFields));
  picker.multiple = true;
  const toggle = () => {
    form.elements.title.required = !poster.checked;
    form.elements.body.required = !poster.checked;
  };
  poster.addEventListener('change', toggle);
  toggle();
}

function refreshPhotos() {
  photos.replaceChildren(...uploads.map((upload, i) => photoCard(upload.url, i, kind === 'news', i === cover, () => {
    URL.revokeObjectURL(upload.url);
    uploads.splice(i, 1);
    if (cover > i) cover--;
    else if (cover === i) cover = 0;
    refreshPhotos();
  })));
  picker.disabled = busy || uploads.length >= limit;
  document.getElementById('picker-label').hidden = uploads.length >= limit;
}

photos.addEventListener('change', event => { cover = Number(event.target.value); });

async function loadImage(file) {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function compress(file) {
  try {
    const image = await loadImage(file);
    const scale = Math.min(1, 1920 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = el('canvas', {
      width: Math.max(1, Math.round(image.naturalWidth * scale)),
      height: Math.max(1, Math.round(image.naturalHeight * scale))
    });
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [.88, .74, .58]) {
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (blob && blob.size <= maxPhotoBytes) return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
    }
  } catch {
    // Some mobile browsers cannot decode HEIC. Accept the supported original when possible.
  }
  if (/^image\/(jpeg|png|webp)$/.test(file.type) && file.size <= maxPhotoBytes) return file;
  throw new Error('有照片无法处理。请换用 JPEG、PNG 或 WebP，单张不超过 3 MB。');
}

picker.addEventListener('change', async () => {
  busy = true;
  submit.disabled = true;
  const selected = Array.from(picker.files);
  picker.disabled = true;
  message(feedback, '');
  const problems = [];
  if (selected.length > limit - uploads.length) problems.push('已按本表单的照片数量上限选取。');
  for (const file of selected.slice(0, limit - uploads.length)) {
    try {
      const prepared = await compress(file);
      uploads.push({ file: prepared, url: URL.createObjectURL(prepared) });
    } catch (error) {
      problems.push(error.message);
    }
  }
  picker.value = '';
  busy = false;
  refreshPhotos();
  message(feedback, [...new Set(problems)].join(' '), Boolean(problems.length));
  submit.disabled = !ready;
});

form.addEventListener('input', () => { if (!busy) requestId = undefined; });
photos.addEventListener('click', () => { if (!busy) requestId = undefined; });

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy || !ready) return;
  if (poster?.checked && !uploads.length) {
    message(feedback, '请先上传一张海报。', true);
    return;
  }
  busy = true;
  submit.disabled = true;
  submit.textContent = '正在提交…';
  message(feedback, '');
  try {
    requestId ||= crypto.randomUUID();
    const body = new FormData(form);
    body.set('requestId', requestId);
    body.set('cover', String(cover));
    uploads.forEach(upload => body.append('photos', upload.file));
    fields.inert = photos.inert = true;
    picker.disabled = true;
    form.elements.consent.disabled = true;
    const response = await api('submit/' + kind, { method: 'POST', body });
    const result = await response.json();
    uploads.forEach(upload => URL.revokeObjectURL(upload.url));
    document.getElementById('receipt-id').textContent = result.id;
    form.hidden = true;
    const receipt = document.getElementById('receipt');
    receipt.hidden = false;
    receipt.focus();
  } catch (error) {
    message(feedback, error.message, true);
  } finally {
    busy = false;
    fields.inert = photos.inert = false;
    form.elements.consent.disabled = false;
    picker.disabled = uploads.length >= limit;
    submit.disabled = false;
    submit.textContent = '提交表单';
  }
});

try {
  const service = await (await api('status')).json();
  ready = service.configured;
  if (service.local) message(document.getElementById('connection'), '本地试运行，请使用测试资料。');
  else if (!ready) message(document.getElementById('connection'), '收集服务尚未启用。', true);
  submit.disabled = !ready;
} catch (error) {
  message(document.getElementById('connection'), error.message, true);
}

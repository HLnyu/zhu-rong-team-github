import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import qrGenerator from '../dist/collection/qrcodegen.js';
import { createLocalEnvironment } from '../collection/local.mjs';
import worker from '../collection/worker.mjs';

const dataRoot = await mkdtemp(join(tmpdir(), 'zhu-collection-'));
const { env, close } = await createLocalEnvironment(dataRoot);
try {
  const key = env.COLLECTION_ADMIN_TOKEN;
  const origin = 'http://127.0.0.1:4174';
  const call = async (path, expected, options = {}) => {
    const response = await worker.fetch(new Request(origin + path, options), env);
    assert.equal(response.status, expected, path + ' expected ' + expected + ': ' +
      (response.status === expected ? '' : await response.text()));
    return response;
  };
  const api = (path, ...args) => call('/api/collection/' + path, ...args);
  const admin = (path, expected, options = {}) => api('admin/' + path, expected, {
    ...options, headers: { ...options.headers, Authorization: 'Bearer ' + key }
  });
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRswAAAAASUVORK5CYII=', 'base64');
  function form(fields, count) {
    const body = new FormData();
    for (const [field, value] of Object.entries({ requestId: crypto.randomUUID(), consent: 'yes', ...fields })) {
      body.set(field, value);
    }
    for (let i = 0; i < count; i++) body.append('photos', new Blob([png], { type: 'image/png' }), 'photo.png');
    return body;
  }
  async function update(record, action, expected, data = record.data) {
    return (await admin('records/' + record.id, expected, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version: record.version, action, data, cover: record.cover })
    })).json();
  }

  const health = await (await api('status', 200)).json();
  assert.equal(health.configured, true);
  await call('/collection/index.html?form=contact', 200);
  await call('/collection/admin.html', 200);
  await call('/news-update.html', 200);
  await api('admin/contact', 401);
  await api('admin/contacts.csv', 401);
  const bad = form({ name: '表单测试' }, 0);
  await api('submit/contact', 400, { method: 'POST', body: bad });

  const contact = form({
    name: '通讯录测试', degree: '硕士、博士', advisor: '测试导师', coAdvisor: '测试副导师',
    education: '测试学校', website: 'unused', homepage: 'https://example.org/profile', bio: '测试简介',
    employer: '测试单位', position: '测试岗位', phone: '010-12345678', email: 'test@example.org',
    wechat: '=private-wechat', joined: '2010-05', left: '2015-06', publicConsent: 'no'
  }, 1);
  const privateId = (await (await api('submit/contact', 201, { method: 'POST', body: contact })).json()).id;
  await api('submit/contact', 200, { method: 'POST', body: contact });
  const privateRow = (await (await admin('contact?q=测试单位', 200)).json()).records[0];
  assert.equal(privateRow.id, privateId);
  assert.equal(privateRow.data.coAdvisor, '测试副导师');
  assert.equal(privateRow.data.homepage, 'https://example.org/profile');
  assert.equal(privateRow.data.website, undefined);
  assert.equal(privateRow.data.publicConsent, 'no');
  const updatedPrivate = await update(privateRow, 'save', 200, { ...privateRow.data, publicConsent: 'yes' });
  assert.equal(updatedPrivate.data.publicConsent, 'no');
  await update(updatedPrivate, 'publish', 400);
  await api('feed/' + privateId, 404);
  await api('media/' + privateId + '/0', 404);
  const image = await admin('records/' + privateId + '/photos/0', 200);
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), png);
  const csv = await (await admin('contacts.csv', 200)).text();
  assert.match(csv, /官网展示授权/);
  assert.match(csv, /测试副导师/);
  assert.match(csv, /010-12345678/);
  assert.match(csv, /'=private-wechat/);

  const news = form({ title: '实验新闻', date: '2026-11-29', body: '审核后的内容。', cover: '1' }, 2);
  const newsId = (await (await api('submit/news', 201, { method: 'POST', body: news })).json()).id;
  await api('feed/' + newsId, 404);
  await api('media/' + newsId + '/0', 404);
  const pending = await (await admin('records/' + newsId, 200)).json();
  const live = await update(pending, 'publish', 200);
  assert.equal(live.status, 'published');
  const listing = (await (await api('feed', 200)).json()).news;
  assert.equal(listing.length, 1);
  assert.equal(listing[0].href, 'news-update.html?id=' + newsId);
  assert.ok(!JSON.stringify(listing).includes('private-wechat'));
  assert.equal((await (await api('feed/' + newsId, 200)).json()).gallery.length, 1);
  await api('media/' + newsId + '/1', 200, { method: 'HEAD' });
  const draft = await update(live, 'save', 200, { ...live.data, title: '修改后的标题' });
  assert.equal((await (await api('feed/' + newsId, 200)).json()).title.zh, '实验新闻');
  await update(live, 'publish', 409);
  const changed = await update(draft, 'publish', 200);
  assert.equal((await (await api('feed/' + newsId, 200)).json()).title.zh, '修改后的标题');
  await update(changed, 'unpublish', 200);
  await api('feed/' + newsId, 404);
  await api('media/' + newsId + '/0', 404);
  assert.deepEqual((await (await api('feed', 200)).json()).news, []);
  assert.ok(qrGenerator.QrCode.encodeText(origin + '/collection/index.html?form=contact',
    qrGenerator.QrCode.Ecc.MEDIUM).size > 20);
  console.log('PASS: upload, idempotency, admin-only directory and media, immutable consent, CSV, news publication and removal, QR.');
} finally {
  close();
  assert.equal(dirname(resolve(dataRoot)), resolve(tmpdir()));
  await rm(dataRoot, { recursive: true, force: true });
}

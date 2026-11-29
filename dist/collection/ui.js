export const apiRoot = '/api/collection/';

export function el(tag, properties = {}, text = '') {
  const node = document.createElement(tag);
  Object.assign(node, properties);
  if (text !== '') node.textContent = text;
  return node;
}

export function message(target, text, error = false) {
  target.textContent = text;
  target.dataset.error = String(error);
  target.hidden = !text;
}

export async function api(path, options = {}) {
  const response = await fetch(apiRoot + path, { cache: 'no-store', ...options });
  if (response.ok) return response;
  const payload = await response.json().catch(() => ({}));
  const error = new Error(payload.error || '暂时无法连接收集服务，请稍后再试。');
  error.status = response.status;
  throw error;
}

export function groupFields(fields, values = {}, legend) {
  const group = el(legend ? 'fieldset' : 'div');
  if (legend) group.append(el('legend', {}, legend));
  const grid = el('div', { className: 'form-grid' });
  for (const field of fields) {
    const label = el('label', { className: 'field' + (field.wide ? ' wide' : '') });
    const caption = el('span', {}, field.label);
    if (field.required) caption.append(el('span', { className: 'required' }, '必填'));
    label.append(caption);
    const input = el(field.type === 'textarea' ? 'textarea' : 'input');
    if (input instanceof HTMLInputElement) input.type = field.type || 'text';
    else input.rows = field.key === 'body' ? 5 : 3;
    input.name = field.key;
    input.value = values[field.key] || '';
    input.required = Boolean(field.required);
    if (field.max) input.maxLength = field.max;
    if (field.placeholder) input.placeholder = field.placeholder;
    label.append(input);
    if (field.help) label.append(el('small', { className: 'field-help' }, field.help));
    grid.append(label);
  }
  group.append(grid);
  return group;
}

export function photoCard(url, i, radio, selected, onRemove, onOpen) {
  const figure = el('figure', { className: 'photo-card' });
  const image = el('img', { src: url, alt: '照片 ' + (i + 1) });
  if (onOpen) {
    const open = el('button', { type: 'button', className: 'photo-open', onclick: onOpen });
    open.append(image);
    figure.append(open);
  } else figure.append(image);
  const caption = el('figcaption');
  if (radio) {
    const label = el('label');
    label.append(el('input', { type: 'radio', name: 'cover', value: String(i), checked: selected }), ' 封面');
    caption.append(label);
  }
  if (onRemove) caption.append(el('button', {
    type: 'button', className: 'plain', onclick: onRemove, ariaLabel: '移除照片 ' + (i + 1)
  }, '移除'));
  if (radio || onRemove) figure.append(caption);
  return figure;
}

const $ = selector => document.querySelector(selector);
const initialCatalog = [
  { id: 'big-mac', name: 'Big Mac', image: 'assets/images/big-mac.png', description: 'Dois hambúrgueres, queijo, alface, picles e molho especial.', price: 1200 },
  { id: 'fries', name: 'Batata frita', image: 'assets/images/fries.png', description: 'Batatinhas douradas e crocantes.', price: 800 },
  { id: 'cola', name: 'Refrigerante', image: 'assets/images/cola.png', description: 'Coca-Cola gelada.', price: 600 },
  { id: 'toy', name: 'Brinquedo', image: 'assets/images/toy.png', description: 'Uma surpresa da coleção do McLanche Feliz.', price: 1000 }
].map(item => ({ ...item, active: true }));

const storageKey = 'mcmiguel-v1';
let data = JSON.parse(localStorage.getItem(storageKey)) ?? { catalog: initialCatalog, orders: [] };

function save(changes) {
  const next = { ...data, ...changes };
  localStorage.setItem(storageKey, JSON.stringify(next));
  data = next;
}

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const formatPrice = cents => money.format(cents / 100);
const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const dateLabel = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' });
const ticketNumber = number => '#' + String(number).padStart(3, '0');
const paymentIcons = { Pix: 'assets/icons/pix.svg', Crédito: 'assets/icons/card.svg', Débito: 'assets/icons/card.svg' };
const quantities = new Map();
const cards = new Map();
const products = $('#products');
const paymentDialog = $('#payment-dialog');
const success = $('#success');
const admin = $('#admin');
const form = $('#item-form');
let pending;
let pixDeadline;
let pixTimer;
let resetTimer;
let editingId;

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content !== undefined) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function imageFor(item) {
  const image = element('img');
  image.alt = '';
  // Existing catalogs can still contain paths from before the images moved.
  const source = item.image?.replace(/^assets\/(big-mac|fries|cola|toy)\.png$/, 'assets/images/$1.png');
  image.src = source || 'default.png';
  image.onerror = () => {
    if (image.getAttribute('src') !== 'default.png') image.src = 'default.png';
    else {
      image.onerror = null;
      image.src = 'assets/icons/mcdonalds-128px.png';
    }
  };
  return image;
}

function renderCatalog() {
  products.replaceChildren();
  cards.clear();
  for (const item of data.catalog.filter(item => item.active)) {
    const card = element('article', undefined, 'product');
    card.innerHTML = '<div class="product-art"></div><div class="product-info"><h3></h3><p></p><div class="product-footer"><strong></strong><div class="quantity"><button type="button">−</button><span></span><button type="button">+</button></div></div></div>';
    card.querySelector('.product-art').append(imageFor(item));
    card.querySelector('h3').textContent = item.name;
    card.querySelector('p').textContent = item.description;
    card.querySelector('strong').textContent = formatPrice(item.price);
    const [minus, plus] = card.querySelectorAll('button');
    minus.setAttribute('aria-label', 'Remover uma unidade de ' + item.name);
    plus.setAttribute('aria-label', 'Adicionar uma unidade de ' + item.name);
    minus.addEventListener('click', () => {
      quantities.set(item.id, quantities.get(item.id) - 1);
      renderOrder();
      if (minus.disabled) plus.focus();
    });
    plus.addEventListener('click', () => {
      quantities.set(item.id, (quantities.get(item.id) || 0) + 1);
      renderOrder();
    });
    products.append(card);
    cards.set(item.id, { minus, count: card.querySelector('.quantity span') });
  }
  if (!cards.size) products.append(element('p', 'Nenhum item disponível no momento.'));
  renderOrder();
}

function currentLines() {
  return data.catalog.filter(item => item.active && quantities.get(item.id) > 0)
    .map(({ id, name, price }) => ({ name, price, quantity: quantities.get(id) }));
}

function sumLines(lines) {
  return lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
}

function orderNumber() {
  return (data.orders.at(-1)?.number || 0) + 1;
}

function renderOrder() {
  for (const [id, { minus, count }] of cards) {
    const quantity = quantities.get(id) || 0;
    minus.disabled = quantity === 0;
    count.textContent = quantity;
  }

  const lines = currentLines();
  const rows = lines.map(line => {
    const row = element('li');
    row.append(element('span', line.quantity + ' × ' + line.name),
      element('strong', formatPrice(line.price * line.quantity)));
    return row;
  });
  $('#ticket').textContent = 'Pedido ' + ticketNumber(orderNumber());
  $('#lines').replaceChildren(...rows);
  $('#total').textContent = formatPrice(sumLines(lines));
  $('#empty').hidden = lines.length > 0;
  $('#clear').disabled = lines.length === 0;
  $('#finish').disabled = !lines.length || !$('[name="payment"]:checked');
}

function resetOrder() {
  quantities.clear();
  document.querySelectorAll('[name="payment"]').forEach(method => { method.checked = false; });
  renderOrder();
  (products.querySelector('.quantity button:last-child') ?? $('#manage')).focus({ preventScroll: true });
}

$('#clear').addEventListener('click', resetOrder);
document.querySelectorAll('[name="payment"]').forEach(method => method.addEventListener('change', renderOrder));

function updatePix() {
  const seconds = Math.max(0, Math.ceil((pixDeadline - Date.now()) / 1000));
  $('#pix-time').textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  if (seconds > 0) return;

  clearInterval(pixTimer);
  $('#payment-title').textContent = 'Falha ao receber o pagamento';
  $('#payment-icon').hidden = true;
  $('#payment-details').hidden = true;
  $('#pix-payment').hidden = true;
  $('#confirm').hidden = true;
  $('#renew-pix').hidden = false;
  $('#renew-pix').focus();
}

function startPix() {
  clearInterval(pixTimer);
  const code = qrcode(0, 'M');
  code.addData('McMiguel PIX SIMULADO | ' + ticketNumber(pending.number) + ' | R$ ' +
    (pending.total / 100).toFixed(2) + ' | ' + Date.now());
  code.make();
  $('#pix-qr').innerHTML = code.createSvgTag({ cellSize: 5, margin: 20, alt: 'QR Code de Pix simulado' });
  $('#payment-title').textContent = 'Aguardando pagamento';
  $('#payment-icon').hidden = false;
  $('#payment-details').hidden = false;
  $('#pix-payment').hidden = false;
  $('#confirm').hidden = false;
  $('#renew-pix').hidden = true;
  $('#payment-error').hidden = true;
  pixDeadline = Date.now() + 5 * 60 * 1000;
  updatePix();
  pixTimer = setInterval(updatePix, 250);
}

$('#finish').addEventListener('click', () => {
  const method = $('[name="payment"]:checked').value;
  const lines = currentLines();
  pending = { number: orderNumber(), method, lines, total: sumLines(lines) };
  const pix = method === 'Pix';
  $('#payment-icon').src = paymentIcons[method];
  $('#payment-icon').hidden = false;
  $('#payment-details').textContent = method + ' · ' + formatPrice(pending.total);
  $('#payment-details').hidden = false;
  $('#payment-title').textContent = 'Aguardando pagamento';
  $('#card-instructions').hidden = pix;
  $('#pix-payment').hidden = !pix;
  $('#payment-error').hidden = true;
  $('#confirm').hidden = false;
  $('#confirm').textContent = pix ? 'Confirmar recebimento' : 'Confirmar pagamento';
  $('#renew-pix').hidden = true;
  if (pix) startPix();
  paymentDialog.showModal();
});

$('#renew-pix').addEventListener('click', () => {
  startPix();
  $('#confirm').focus();
});
$('#back').addEventListener('click', () => paymentDialog.close());
paymentDialog.addEventListener('close', () => {
  clearInterval(pixTimer);
  pending = undefined;
});

function nextOrder() {
  clearTimeout(resetTimer);
  success.close();
  $('#confetti').replaceChildren();
  resetOrder();
  window.scrollTo(0, 0);
}

$('#confirm').addEventListener('click', () => {
  if (!pending || !paymentDialog.open) return;
  if (pending.method === 'Pix' && Date.now() >= pixDeadline) {
    updatePix();
    return;
  }

  try {
    const order = { ...pending, date: new Date().toISOString() };
    save({ orders: [...data.orders, order] });
  } catch {
    $('#payment-error').textContent = 'Não foi possível salvar o pedido. Confira o espaço de armazenamento e tente novamente.';
    $('#payment-error').hidden = false;
    return;
  }

  paymentDialog.close();
  const colors = ['#ffc43d', '#fff', '#ff8f9d', '#9fe1f5', '#caff93'];
  for (let index = 0; index < 45; index++) {
    const piece = element('i');
    piece.style.left = Math.random() * 100 + '%';
    piece.style.background = colors[index % colors.length];
    piece.style.animationDuration = 1.6 + Math.random() * 2 + 's';
    piece.style.animationDelay = Math.random() * 0.65 + 's';
    $('#confetti').append(piece);
  }
  success.showModal();
  resetTimer = setTimeout(nextOrder, 4500);
});

$('#restart').addEventListener('click', nextOrder);
success.addEventListener('cancel', event => {
  event.preventDefault();
  nextOrder();
});

function renderChart(selector, rows, format) {
  const max = Math.max(1, ...rows.map(([, value]) => value));
  $(selector).replaceChildren(...rows.map(([label, value]) => {
    const row = element('li');
    const track = element('div', undefined, 'bar-track');
    track.setAttribute('aria-hidden', 'true');
    const bar = element('div', undefined, 'bar');
    bar.style.width = value / max * 100 + '%';
    track.append(bar);
    row.append(element('span', label), track, element('strong', format(value)));
    return row;
  }));
}

function renderSales() {
  const { orders } = data;
  const revenue = orders.reduce((sum, order) => sum + order.total, 0);
  const metrics = [
    ['Faturamento total', formatPrice(revenue)],
    ['Pedidos pagos', orders.length],
    ['Ticket médio', formatPrice(orders.length ? revenue / orders.length : 0)]
  ];
  $('#metrics').replaceChildren(...metrics.map(([label, value]) => {
    const metric = element('div');
    metric.append(element('dt', label), element('dd', value));
    return metric;
  }));

  renderChart('#payment-chart', Object.keys(paymentIcons).map(method => [
    method, orders.reduce((sum, order) => order.method === method ? sum + order.total : sum, 0)
  ]), formatPrice);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(today);
    day.setDate(today.getDate() - 6 + index);
    const end = new Date(day);
    end.setDate(day.getDate() + 1);
    return [dateLabel.format(day), orders.filter(order => {
      const date = new Date(order.date);
      return date >= day && date < end;
    }).length];
  });
  renderChart('#daily-chart', days, String);

  const history = $('#history');
  history.replaceChildren();
  if (!orders.length) history.append(element('p', 'Nenhum pedido confirmado.'));
  for (const order of [...orders].reverse()) {
    const details = element('details');
    const summary = ticketNumber(order.number) + ' · ' + dateTime.format(new Date(order.date)) +
      ' · ' + order.method + ' · ' + formatPrice(order.total);
    const items = element('ul');
    for (const line of order.lines) {
      const item = element('li');
      item.append(element('span', line.quantity + ' × ' + line.name),
        element('strong', formatPrice(line.price * line.quantity)));
      items.append(item);
    }
    details.append(element('summary', summary), items);
    history.append(details);
  }
}

function editItem(item) {
  form.reset();
  editingId = item?.id;
  $('#form-title').textContent = item ? 'Editar item' : 'Novo item';
  $('#cancel-edit').hidden = !item;
  $('#admin-feedback').textContent = '';
  if (!item) return;
  form.elements.name.value = item.name;
  form.elements.price.value = (item.price / 100).toFixed(2).replace('.', ',');
  form.elements.description.value = item.description;
  form.elements.image.value = /^https?:\/\//i.test(item.image) ? item.image : '';
  form.elements.name.focus();
}

function updateCatalog(catalog) {
  save({ catalog });
  for (const item of catalog) {
    if (!item.active) quantities.delete(item.id);
  }
  renderCatalog();
  renderAdminItems();
}

function renderAdminItems() {
  $('#admin-items').replaceChildren(...data.catalog.map(item => {
    const row = element('li');
    const info = element('div');
    info.append(element('strong', item.name),
      element('small', formatPrice(item.price) + ' · ' + (item.active ? 'Ativo' : 'Inativo')));
    const actions = element('div', undefined, 'item-actions');
    const edit = element('button', 'Editar', 'secondary');
    const toggle = element('button', item.active ? 'Desativar' : 'Ativar', 'secondary');
    edit.addEventListener('click', () => editItem(item));
    toggle.addEventListener('click', () => {
      try {
        updateCatalog(data.catalog.map(entry => entry.id === item.id ? { ...entry, active: !entry.active } : entry));
        $('#admin-items').children[data.catalog.indexOf(data.catalog.find(entry => entry.id === item.id))]
          .querySelector('button:last-child').focus();
      } catch {
        $('#admin-feedback').textContent = 'Não foi possível alterar a disponibilidade do item.';
      }
    });
    actions.append(edit, toggle);
    row.append(imageFor(item), info, actions);
    return row;
  }));
}

async function readImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 720 / Math.max(bitmap.width, bitmap.height));
  const canvas = element('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/webp', 0.85);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const fields = new FormData(form);
  const feedback = $('#admin-feedback');
  const name = fields.get('name').trim();
  const rawPrice = fields.get('price').trim();
  const price = Math.round(Number(rawPrice.replace(',', '.')) * 100);
  const url = fields.get('image').trim();
  if (!name || !/^\d+(?:[.,]\d{1,2})?$/.test(rawPrice) || !Number.isSafeInteger(price)) {
    feedback.textContent = 'Informe um nome e um preço válido em reais.';
    return;
  }
  if (url && !/^https?:\/\//i.test(url)) {
    feedback.textContent = 'Use uma URL de imagem que comece com https:// ou http://.';
    return;
  }

  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  const previous = data.catalog.find(item => item.id === editingId);
  const file = fields.get('file');
  try {
    let image = url || previous?.image || '';
    if (fields.has('resetImage') || (!url && /^https?:\/\//i.test(image))) image = '';
    if (file.size && !fields.has('resetImage')) image = await readImage(file);

    const item = {
      id: previous?.id ?? 'item-' + Date.now() + '-' + Math.random().toString(36).slice(2),
      name, price, description: fields.get('description').trim(), image
    };
    updateCatalog(previous
      ? data.catalog.map(entry => entry.id === item.id ? { ...item, active: entry.active } : entry)
      : [...data.catalog, { ...item, active: true }]);
    editItem();
    feedback.textContent = 'Item salvo.';
  } catch (error) {
    feedback.textContent = error.name === 'QuotaExceededError'
      ? 'O armazenamento está cheio. Use uma URL para a imagem ou escolha um arquivo menor.'
      : 'Não foi possível salvar o item. Confira o arquivo de imagem selecionado.';
  } finally {
    submit.disabled = false;
  }
});

$('#manage').addEventListener('click', () => {
  editItem();
  renderSales();
  renderAdminItems();
  admin.showModal();
});
$('#close-admin').addEventListener('click', () => admin.close());
$('#cancel-edit').addEventListener('click', () => editItem());

renderCatalog();

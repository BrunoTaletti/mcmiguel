const catalog = [
  { name: 'Hambúrguer', icon: '🍔', color: '#ffe0a0', description: 'Pão macio, carne, queijo e ketchup.', price: 1200 },
  { name: 'Batata frita', icon: '🍟', color: '#ffd9d0', description: 'Batatinhas douradas e crocantes.', price: 800 },
  { name: 'Refrigerante', icon: '🥤', color: '#e1eaff', description: 'Bebida gelada no copo com canudo.', price: 600 },
  { name: 'Brinquedo', icon: '🧸', color: '#e7dbfa', description: 'Uma surpresa da coleção para brincar.', price: 1000 }
];

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const formatPrice = cents => money.format(cents / 100);
const quantities = catalog.map(() => 0);
const products = document.querySelector('#products');
const lines = document.querySelector('#lines');
const empty = document.querySelector('#empty');
const total = document.querySelector('#total');
const ticket = document.querySelector('#ticket');
const clear = document.querySelector('#clear');
const finish = document.querySelector('#finish');
const paymentDialog = document.querySelector('#payment-dialog');
const success = document.querySelector('#success');
const confetti = document.querySelector('#confetti');
const methods = document.querySelectorAll('[name="payment"]');
let orderNumber = 1;
let resetTimer;

const cards = catalog.map((item, index) => {
  const card = document.createElement('article');
  card.className = 'product';
  card.style.setProperty('--tile', item.color);
  card.innerHTML = `
    <div class="product-art" aria-hidden="true"><span>${item.icon}</span></div>
    <div class="product-info">
      <h3>${item.name}</h3>
      <p>${item.description}</p>
      <div class="product-footer">
        <strong>${formatPrice(item.price)}</strong>
        <div class="quantity">
          <button type="button" aria-label="Remover uma unidade de ${item.name}">−</button>
          <span aria-label="Quantidade de ${item.name}">0</span>
          <button type="button" aria-label="Adicionar uma unidade de ${item.name}">+</button>
        </div>
      </div>
    </div>`;
  const [minus, plus] = card.querySelectorAll('button');
  minus.addEventListener('click', () => {
    quantities[index]--;
    render();
    if (minus.disabled) plus.focus();
  });
  plus.addEventListener('click', () => {
    quantities[index]++;
    render();
  });
  products.append(card);
  return { minus, count: card.querySelector('.quantity span') };
});

function render() {
  const orderLines = [];
  let subtotal = 0;

  catalog.forEach((item, index) => {
    const quantity = quantities[index];
    cards[index].minus.disabled = quantity === 0;
    cards[index].count.textContent = quantity;

    if (quantity === 0) return;
    const line = document.createElement('li');
    const name = document.createElement('span');
    const price = document.createElement('strong');
    const lineTotal = quantity * item.price;
    name.textContent = `${quantity} × ${item.name}`;
    price.textContent = formatPrice(lineTotal);
    line.append(name, price);
    orderLines.push(line);
    subtotal += lineTotal;
  });

  ticket.textContent = `Pedido #${String(orderNumber).padStart(3, '0')}`;
  lines.replaceChildren(...orderLines);
  total.textContent = formatPrice(subtotal);
  empty.hidden = orderLines.length > 0;
  clear.disabled = orderLines.length === 0;
  finish.disabled = clear.disabled || !document.querySelector('[name="payment"]:checked');
}

function resetOrder() {
  quantities.fill(0);
  methods.forEach(method => { method.checked = false; });
  render();
}

function nextOrder() {
  clearTimeout(resetTimer);
  orderNumber++;
  success.close();
  confetti.replaceChildren();
  resetOrder();
  products.querySelector('.quantity button:last-child').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

clear.addEventListener('click', () => {
  resetOrder();
  products.querySelector('.quantity button:last-child').focus();
});
methods.forEach(method => method.addEventListener('change', render));

finish.addEventListener('click', () => {
  const method = document.querySelector('[name="payment"]:checked');
  document.querySelector('#payment-details').textContent = `${method.value} · ${total.textContent}`;
  paymentDialog.showModal();
});

document.querySelector('#back').addEventListener('click', () => paymentDialog.close());
document.querySelector('#confirm').addEventListener('click', () => {
  paymentDialog.close();
  const colors = ['#ffc43d', '#fff', '#ff8f9d', '#9fe1f5', '#caff93'];

  for (let index = 0; index < 45; index++) {
    const piece = document.createElement('i');
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[index % colors.length];
    piece.style.animationDuration = `${1.6 + Math.random() * 2}s`;
    piece.style.animationDelay = `${Math.random() * 0.65}s`;
    confetti.append(piece);
  }

  success.showModal();
  resetTimer = setTimeout(nextOrder, 4500);
});

document.querySelector('#restart').addEventListener('click', nextOrder);
success.addEventListener('cancel', event => {
  event.preventDefault();
  nextOrder();
});

resetOrder();

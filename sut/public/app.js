let authToken = sessionStorage.getItem('finflow_token') || null;
let currentUser = null;
let cachedTransfers = [];

const $ = (id) => document.getElementById(id);

function formatMoney(amount, currency) {
  const symbol = currency === 'USD' ? '$' : '€';
  return `${symbol}${Number(amount).toFixed(2)}`;
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

function showView(loggedIn) {
  $('login-view').classList.toggle('hidden', loggedIn);
  $('dashboard-view').classList.toggle('hidden', !loggedIn);
  $('user-nav').classList.toggle('hidden', !loggedIn);
}

function renderProfile(user, dailySpent) {
  currentUser = user;
  $('user-badge').textContent = `${user.name} (${user.role === 'COMPLIANCE' ? 'COMPLIANCE' : user.tier})`;

  const isCompliance = user.role === 'COMPLIANCE';
  $('accounts-section').classList.toggle('hidden', isCompliance);
  $('compliance-banner').classList.toggle('hidden', !isCompliance);

  if (!isCompliance) {
    $('balance-EUR').textContent = formatMoney(user.accounts.EUR.balance, 'EUR');
    $('iban-EUR').textContent = user.accounts.EUR.iban;
    $('balance-USD').textContent = formatMoney(user.accounts.USD.balance, 'USD');
    $('iban-USD').textContent = user.accounts.USD.iban;
    $('daily-limit-info').textContent = `Daily used: ${Number(dailySpent).toFixed(2)} / ${user.limits.daily.toFixed(2)} (max ${user.limits.perTx.toFixed(2)} per transfer)`;
  }
}

async function loadDashboard() {
  const me = await api('/api/me');
  if (!me.ok) {
    authToken = null;
    sessionStorage.removeItem('finflow_token');
    showView(false);
    return;
  }
  showView(true);
  renderProfile(me.data.user, me.data.dailySpent);
  await loadTransfers();
}

async function loadTransfers() {
  const status = $('status-filter').value;
  const q = $('search-input').value.trim();
  const params = new URLSearchParams();
  if (status && status !== 'ALL') params.set('status', status);
  if (q) params.set('q', q);

  const res = await api(`/api/transfers?${params.toString()}`);
  if (!res.ok) return;

  cachedTransfers = res.data.transfers;
  const tbody = $('transactions-body');
  tbody.innerHTML = '';

  $('empty-history').classList.toggle('hidden', cachedTransfers.length > 0);

  for (const tx of cachedTransfers) {
    const tr = document.createElement('tr');
    tr.dataset.testid = `tx-row-${tx.id}`;

    const actions = [];
    actions.push(`<button class="btn btn-link" data-testid="receipt-btn-${tx.id}" data-action="receipt" data-id="${tx.id}" type="button">Receipt</button>`);
    if (currentUser?.role === 'COMPLIANCE' && tx.status === 'PENDING_REVIEW') {
      actions.push(`<button class="btn btn-approve" data-testid="approve-btn-${tx.id}" data-action="approve" data-id="${tx.id}" type="button">Approve</button>`);
      actions.push(`<button class="btn btn-reject" data-testid="reject-btn-${tx.id}" data-action="reject" data-id="${tx.id}" type="button">Reject</button>`);
    }

    tr.innerHTML = `
      <td><code>${tx.id}</code></td>
      <td><strong>${tx.recipientName}</strong><br/><span class="muted small">${tx.recipientIban}</span></td>
      <td>${tx.transferType} (${tx.fromCurrency}→${tx.toCurrency})</td>
      <td>${formatMoney(tx.amount, tx.fromCurrency)}</td>
      <td>${formatMoney(tx.totalFee, tx.fromCurrency)}</td>
      <td><span class="status-pill status-${tx.status}" data-testid="tx-status-${tx.id}">${tx.status}</span></td>
      <td>${actions.join(' ')}</td>
    `;
    tbody.appendChild(tr);
  }
}

async function updateFeePreview() {
  const amount = Number($('amount').value);
  if (!Number.isFinite(amount) || amount < 0.01) {
    $('fee-preview').classList.add('hidden');
    return;
  }
  const fromCurrency = $('fromCurrency').value;
  const toCurrency = $('toCurrency').value;
  const transferType = $('transferType').value;

  const res = await api('/api/transfers/quote', {
    method: 'POST',
    body: JSON.stringify({ amount, fromCurrency, toCurrency, transferType }),
  });
  if (!res.ok) {
    $('fee-preview').classList.add('hidden');
    return;
  }
  $('quote-fee').textContent = formatMoney(res.data.totalFee, fromCurrency);
  $('quote-rate').textContent = Number(res.data.fxRate).toFixed(2);
  $('quote-converted').textContent = formatMoney(res.data.convertedAmount, toCurrency);
  $('quote-total').textContent = formatMoney(res.data.totalDebited, fromCurrency);
  $('fee-preview').classList.remove('hidden');
}

function openReceipt(txId) {
  const tx = cachedTransfers.find((t) => t.id === txId);
  if (!tx) return;
  const rows = [
    ['Transaction ID', tx.id],
    ['Status', tx.status],
    ['Recipient', tx.recipientName],
    ['IBAN', tx.recipientIban],
    ['Type', tx.transferType],
    ['Amount', formatMoney(tx.amount, tx.fromCurrency)],
    ['Base Fee', formatMoney(tx.baseFee, tx.fromCurrency)],
    ['FX Fee', formatMoney(tx.fxFee, tx.fromCurrency)],
    ['Total Debited', formatMoney(tx.totalDebited, tx.fromCurrency)],
    ['Recipient Gets', `${formatMoney(tx.convertedAmount, tx.toCurrency)} (rate ${tx.fxRate})`],
    ['Reference', tx.reference || '—'],
  ];
  $('receipt-details').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  $('receipt-modal').classList.remove('hidden');
}

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('login-error').classList.add('hidden');
  const email = $('email').value;
  const password = $('password').value;
  const res = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    $('login-error').textContent = res.data.error || 'Login failed';
    $('login-error').classList.remove('hidden');
    return;
  }
  authToken = res.data.token;
  sessionStorage.setItem('finflow_token', authToken);
  await loadDashboard();
});

$('logout-btn').addEventListener('click', async () => {
  await api('/api/auth/logout', { method: 'POST' });
  authToken = null;
  currentUser = null;
  sessionStorage.removeItem('finflow_token');
  $('login-form').reset();
  showView(false);
});

$('transfer-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('transfer-error').classList.add('hidden');
  $('transfer-success').classList.add('hidden');

  const payload = {
    recipientName: $('recipientName').value,
    recipientIban: $('recipientIban').value,
    transferType: $('transferType').value,
    fromCurrency: $('fromCurrency').value,
    toCurrency: $('toCurrency').value,
    amount: Number($('amount').value),
    reference: $('reference').value,
  };

  const res = await api('/api/transfers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    $('transfer-error').textContent = res.data.error || 'Transfer failed';
    $('transfer-error').classList.remove('hidden');
    return;
  }

  const tx = res.data.transfer;
  const msg =
    tx.status === 'PENDING_REVIEW'
      ? `Transfer ${tx.id} submitted for Compliance review (AML hold).`
      : `Transfer ${tx.id} completed successfully.`;
  $('transfer-success').textContent = msg;
  $('transfer-success').classList.remove('hidden');
  $('transfer-form').reset();
  $('fee-preview').classList.add('hidden');
  await loadDashboard();
});

['amount', 'fromCurrency', 'toCurrency', 'transferType'].forEach((id) => {
  $(id).addEventListener('input', updateFeePreview);
  $(id).addEventListener('change', updateFeePreview);
});

$('status-filter').addEventListener('change', loadTransfers);
$('search-input').addEventListener('input', loadTransfers);

$('transactions-body').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  if (action === 'receipt') {
    openReceipt(id);
  } else if (action === 'approve' || action === 'reject') {
    await api(`/api/transfers/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision: action.toUpperCase() }),
    });
    await loadTransfers();
  }
});

$('close-receipt-btn').addEventListener('click', () => {
  $('receipt-modal').classList.add('hidden');
});

if (authToken) {
  loadDashboard();
} else {
  showView(false);
}

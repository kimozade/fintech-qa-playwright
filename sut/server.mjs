import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3100);

const FX_RATES = {
  'EUR:EUR': 1,
  'USD:USD': 1,
  'EUR:USD': 1.1,
  'USD:EUR': 0.9,
};

const LIMITS = {
  STANDARD: { perTx: 5000, daily: 10000, amlThreshold: 3000 },
  VIP: { perTx: 25000, daily: 50000, amlThreshold: Infinity },
};

function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function createInitialState() {
  return {
    users: {
      'standard@finflow.demo': {
        id: 'usr_std',
        email: 'standard@finflow.demo',
        password: 'Pass123!',
        name: 'Alex Morgan',
        tier: 'STANDARD',
        role: 'USER',
        failedAttempts: 0,
        locked: false,
        accounts: {
          EUR: { iban: 'DE89370400440532013000', balance: 12000.0 },
          USD: { iban: 'US64SVBKUS6S3300958879', balance: 4000.0 },
        },
      },
      'vip@finflow.demo': {
        id: 'usr_vip',
        email: 'vip@finflow.demo',
        password: 'VipPass123!',
        name: 'Elena Vance',
        tier: 'VIP',
        role: 'USER',
        failedAttempts: 0,
        locked: false,
        accounts: {
          EUR: { iban: 'DE44500105175407324931', balance: 50000.0 },
          USD: { iban: 'US12CHASUS330099112233', balance: 25000.0 },
        },
      },
      'compliance@finflow.demo': {
        id: 'usr_cmp',
        email: 'compliance@finflow.demo',
        password: 'Admin123!',
        name: 'Marcus Chen',
        tier: 'VIP',
        role: 'COMPLIANCE',
        failedAttempts: 0,
        locked: false,
        accounts: {
          EUR: { iban: 'DE00000000000000000001', balance: 0 },
          USD: { iban: 'US00000000000000000001', balance: 0 },
        },
      },
    },
    sessions: {},
    transfers: [
      {
        id: 'TX-1001',
        userId: 'usr_std',
        userEmail: 'standard@finflow.demo',
        recipientName: 'Nordic Cloud GmbH',
        recipientIban: 'DE12500105170648489890',
        transferType: 'EXTERNAL',
        fromCurrency: 'EUR',
        toCurrency: 'EUR',
        amount: 250.0,
        baseFee: 3.75,
        fxFee: 0,
        totalFee: 3.75,
        totalDebited: 253.75,
        fxRate: 1,
        convertedAmount: 250.0,
        reference: 'Invoice #4421',
        status: 'COMPLETED',
        createdAt: '2026-12-16T09:15:00.000Z',
      },
    ],
    idempotencyKeys: {},
    txCounter: 1002,
  };
}

let state = createInitialState();

function calculateFees({ tier, transferType, fromCurrency, toCurrency, amount }) {
  let baseFee = 0;
  if (tier === 'STANDARD' && transferType === 'EXTERNAL') {
    baseFee = Math.max(1.0, round2(amount * 0.015));
  }
  const fxFee = fromCurrency !== toCurrency ? round2(amount * 0.005) : 0;
  const totalFee = round2(baseFee + fxFee);
  const fxRate = FX_RATES[`${fromCurrency}:${toCurrency}`];
  const convertedAmount = round2(amount * fxRate);
  const totalDebited = round2(amount + totalFee);
  return { baseFee, fxFee, totalFee, fxRate, convertedAmount, totalDebited };
}

function sendJson(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1e6) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function getAuthenticatedUser(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!token || !state.sessions[token]) return null;
  const email = state.sessions[token];
  return state.users[email] || null;
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    tier: user.tier,
    role: user.role,
    accounts: user.accounts,
    limits: LIMITS[user.tier],
  };
}

function getDailySpent(userId) {
  return round2(
    state.transfers
      .filter(
        (t) =>
          t.userId === userId &&
          t.id !== 'TX-1001' && // historical transfer from previous day
          (t.status === 'COMPLETED' || t.status === 'PENDING_REVIEW')
      )
      .reduce((sum, t) => sum + t.amount, 0)
  );
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function serveStatic(req, res, pathname) {
  const safePath = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.join(PUBLIC_DIR, path.normalize(safePath));
  if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host}`);
  const { pathname } = url;

  try {
    // Health check
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { status: 'ok', service: 'finflow-sut' });
    }

    // Test isolation reset endpoint
    if (req.method === 'POST' && pathname === '/api/test/reset') {
      state = createInitialState();
      return sendJson(res, 200, { reset: true });
    }

    // Login
    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const { email, password } = await readBody(req);
      const user = state.users[String(email || '').trim().toLowerCase()];
      if (!user) {
        return sendJson(res, 401, { error: 'Invalid email or password' });
      }
      if (user.locked) {
        return sendJson(res, 423, {
          error: 'Account is locked after 3 failed login attempts. Contact support.',
        });
      }
      if (user.password !== password) {
        user.failedAttempts += 1;
        if (user.failedAttempts >= 3) {
          user.locked = true;
          return sendJson(res, 423, {
            error: 'Account is locked after 3 failed login attempts. Contact support.',
          });
        }
        return sendJson(res, 401, {
          error: 'Invalid email or password',
          remainingAttempts: 3 - user.failedAttempts,
        });
      }
      user.failedAttempts = 0;
      const token = crypto.randomBytes(16).toString('hex');
      state.sessions[token] = user.email;
      return sendJson(res, 200, { token, user: publicUser(user) });
    }

    // Logout
    if (req.method === 'POST' && pathname === '/api/auth/logout') {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
      if (token) delete state.sessions[token];
      return sendJson(res, 200, { loggedOut: true });
    }

    // Current user profile & balances
    if (req.method === 'GET' && pathname === '/api/me') {
      const user = getAuthenticatedUser(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      return sendJson(res, 200, {
        user: publicUser(user),
        dailySpent: getDailySpent(user.id),
      });
    }

    // Fee quote preview
    if (req.method === 'POST' && pathname === '/api/transfers/quote') {
      const user = getAuthenticatedUser(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      const { transferType = 'EXTERNAL', fromCurrency = 'EUR', toCurrency = 'EUR', amount } =
        await readBody(req);
      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount < 0.01) {
        return sendJson(res, 400, { error: 'Amount must be at least 0.01' });
      }
      if (!FX_RATES[`${fromCurrency}:${toCurrency}`]) {
        return sendJson(res, 400, { error: 'Unsupported currency pair' });
      }
      const quote = calculateFees({
        tier: user.tier,
        transferType,
        fromCurrency,
        toCurrency,
        amount: round2(numericAmount),
      });
      return sendJson(res, 200, quote);
    }

    // List transfers
    if (req.method === 'GET' && pathname === '/api/transfers') {
      const user = getAuthenticatedUser(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      const statusFilter = url.searchParams.get('status');
      const search = (url.searchParams.get('q') || '').trim().toLowerCase();

      let list =
        user.role === 'COMPLIANCE'
          ? [...state.transfers]
          : state.transfers.filter((t) => t.userId === user.id);

      if (statusFilter && statusFilter !== 'ALL') {
        list = list.filter((t) => t.status === statusFilter);
      }
      if (search) {
        list = list.filter(
          (t) =>
            t.recipientName.toLowerCase().includes(search) ||
            t.recipientIban.toLowerCase().includes(search) ||
            t.id.toLowerCase().includes(search)
        );
      }
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return sendJson(res, 200, { transfers: list });
    }

    // Create transfer
    if (req.method === 'POST' && pathname === '/api/transfers') {
      const user = getAuthenticatedUser(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      if (user.role === 'COMPLIANCE') {
        return sendJson(res, 403, { error: 'Compliance accounts cannot initiate transfers' });
      }

      const idempotencyKey = req.headers['idempotency-key'];
      if (idempotencyKey) {
        const scopedKey = `${user.id}:${idempotencyKey}`;
        if (state.idempotencyKeys[scopedKey]) {
          return sendJson(
            res,
            200,
            { transfer: state.idempotencyKeys[scopedKey], accounts: user.accounts },
            { 'X-Idempotent-Replay': 'true' }
          );
        }
      }

      const body = await readBody(req);
      const recipientName = String(body.recipientName || '').trim();
      const recipientIban = String(body.recipientIban || '').trim().toUpperCase();
      const transferType = body.transferType === 'INTERNAL' ? 'INTERNAL' : 'EXTERNAL';
      const fromCurrency = String(body.fromCurrency || 'EUR').toUpperCase();
      const toCurrency = String(body.toCurrency || fromCurrency).toUpperCase();
      const reference = String(body.reference || '').trim();
      const amount = Number(body.amount);

      if (!recipientName || recipientName.length < 2) {
        return sendJson(res, 400, { error: 'Recipient name is required (min 2 characters)' });
      }
      if (!/^[A-Z]{2}[0-9A-Z]{10,30}$/.test(recipientIban)) {
        return sendJson(res, 400, { error: 'Invalid IBAN format' });
      }
      if (!Number.isFinite(amount) || amount < 0.01) {
        return sendJson(res, 400, { error: 'Amount must be at least 0.01' });
      }
      if (!user.accounts[fromCurrency] || !FX_RATES[`${fromCurrency}:${toCurrency}`]) {
        return sendJson(res, 400, { error: 'Unsupported currency' });
      }

      const roundedAmount = round2(amount);
      const limits = LIMITS[user.tier];
      if (roundedAmount > limits.perTx) {
        return sendJson(res, 422, {
          error: `Amount exceeds per-transaction limit of ${limits.perTx.toFixed(2)} ${fromCurrency}`,
        });
      }

      const dailySpent = getDailySpent(user.id);
      if (round2(dailySpent + roundedAmount) > limits.daily) {
        return sendJson(res, 422, {
          error: `Transfer exceeds daily limit of ${limits.daily.toFixed(2)}`,
        });
      }

      const fees = calculateFees({
        tier: user.tier,
        transferType,
        fromCurrency,
        toCurrency,
        amount: roundedAmount,
      });

      const sourceAccount = user.accounts[fromCurrency];
      if (fees.totalDebited > sourceAccount.balance) {
        return sendJson(res, 422, { error: 'Insufficient funds for transfer and fees' });
      }

      sourceAccount.balance = round2(sourceAccount.balance - fees.totalDebited);

      const status =
        user.tier === 'STANDARD' && roundedAmount > limits.amlThreshold
          ? 'PENDING_REVIEW'
          : 'COMPLETED';

      const transfer = {
        id: `TX-${state.txCounter++}`,
        userId: user.id,
        userEmail: user.email,
        recipientName,
        recipientIban,
        transferType,
        fromCurrency,
        toCurrency,
        amount: roundedAmount,
        ...fees,
        reference,
        status,
        createdAt: new Date().toISOString(),
      };

      state.transfers.push(transfer);
      if (idempotencyKey) {
        state.idempotencyKeys[`${user.id}:${idempotencyKey}`] = transfer;
      }

      return sendJson(res, 201, {
        transfer,
        accounts: user.accounts,
        dailySpent: getDailySpent(user.id),
      });
    }

    // Compliance review action: POST /api/transfers/:id/review
    const reviewMatch = pathname.match(/^\/api\/transfers\/(TX-\d+)\/review$/);
    if (req.method === 'POST' && reviewMatch) {
      const user = getAuthenticatedUser(req);
      if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
      if (user.role !== 'COMPLIANCE') {
        return sendJson(res, 403, { error: 'Only compliance officers can review transfers' });
      }
      const txId = reviewMatch[1];
      const transfer = state.transfers.find((t) => t.id === txId);
      if (!transfer) return sendJson(res, 404, { error: 'Transfer not found' });
      if (transfer.status !== 'PENDING_REVIEW') {
        return sendJson(res, 409, {
          error: `Cannot review transfer in status ${transfer.status}`,
        });
      }

      const { decision, reason = '' } = await readBody(req);
      if (decision !== 'APPROVE' && decision !== 'REJECT') {
        return sendJson(res, 400, { error: 'Decision must be APPROVE or REJECT' });
      }

      if (decision === 'APPROVE') {
        transfer.status = 'COMPLETED';
        transfer.reviewedBy = user.email;
        transfer.reviewNote = reason || 'Approved by Compliance';
      } else {
        transfer.status = 'REJECTED';
        transfer.reviewedBy = user.email;
        transfer.reviewNote = reason || 'Rejected by Compliance';
        const sender = state.users[transfer.userEmail];
        if (sender && sender.accounts[transfer.fromCurrency]) {
          sender.accounts[transfer.fromCurrency].balance = round2(
            sender.accounts[transfer.fromCurrency].balance + transfer.totalDebited
          );
        }
      }

      return sendJson(res, 200, { transfer });
    }

    // Static assets
    if (req.method === 'GET' && !pathname.startsWith('/api/')) {
      return serveStatic(req, res, pathname);
    }

    return sendJson(res, 404, { error: 'Route not found' });
  } catch (err) {
    return sendJson(res, 400, { error: err.message || 'Bad request' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`FinFlow SUT running at http://127.0.0.1:${PORT}`);
});

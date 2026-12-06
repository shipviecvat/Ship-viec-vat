const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify({ orders: [], partners: [] }, null, 2));

function readDb() { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
function writeDb(db) { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }
function send(res, status, data, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS' });
  res.end(type.startsWith('application/json') ? JSON.stringify(data) : data);
}
function body(req) {
  return new Promise((resolve, reject) => {
    let raw = ''; req.on('data', chunk => { raw += chunk; if (raw.length > 1e6) reject(new Error('Request too large')); });
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error('JSON không hợp lệ')); } });
  });
}
const money = n => Math.max(0, Math.round(Number(n) || 0));

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      const db = readDb();
      if (req.method === 'GET' && url.pathname === '/api/orders') return send(res, 200, db.orders.sort((a,b) => b.createdAt.localeCompare(a.createdAt)));
      if (req.method === 'GET' && url.pathname === '/api/partners') return send(res, 200, db.partners);
      if (req.method === 'GET' && url.pathname === '/api/stats') {
        const completed = db.orders.filter(o => o.status === 'completed');
        return send(res, 200, { total: db.orders.length, open: db.orders.filter(o => o.status === 'open').length, active: db.orders.filter(o => ['accepted','in_progress'].includes(o.status)).length, completed: completed.length, revenue: completed.reduce((s,o) => s + o.price, 0) });
      }
      if (req.method === 'POST' && url.pathname === '/api/orders') {
        const b = await body(req);
        for (const k of ['customerName','phone','service','pickup','dropoff','description']) if (!String(b[k] || '').trim()) return send(res, 400, { error: `Thiếu thông tin: ${k}` });
        const order = { id: crypto.randomUUID().slice(0,8).toUpperCase(), customerName: String(b.customerName).trim(), phone: String(b.phone).trim(), service: String(b.service), pickup: String(b.pickup).trim(), dropoff: String(b.dropoff).trim(), description: String(b.description).trim(), price: money(b.price), status: 'open', paymentMethod: 'online', paymentStatus: 'awaiting_gateway', partnerName: null, createdAt: new Date().toISOString() };
        db.orders.push(order); writeDb(db);
        return send(res, 201, { order, payment: { status: 'gateway_not_configured', message: 'Đơn đã được ghi nhận. Cần tích hợp cổng thanh toán để thu tiền trực tuyến thật.' } });
      }
      if (req.method === 'POST' && url.pathname === '/api/partners') {
        const b = await body(req);
        if (!b.name || !b.phone) return send(res, 400, { error: 'Cần nhập họ tên và số điện thoại.' });
        const partner = { id: crypto.randomUUID().slice(0,8).toUpperCase(), name: String(b.name).trim(), phone: String(b.phone).trim(), area: String(b.area || 'Tuyên Quang'), vehicle: String(b.vehicle || 'Xe máy'), status: 'pending', createdAt: new Date().toISOString() };
        db.partners.push(partner); writeDb(db); return send(res, 201, partner);
      }
      const claim = url.pathname.match(/^\/api\/orders\/([^/]+)\/claim$/);
      if (req.method === 'POST' && claim) {
        const b = await body(req); const order = db.orders.find(o => o.id === claim[1]);
        if (!order) return send(res, 404, { error: 'Không tìm thấy đơn.' });
        if (order.status !== 'open') return send(res, 409, { error: 'Đơn này đã có người nhận hoặc đã xử lý.' });
        if (!b.partnerName) return send(res, 400, { error: 'Nhập tên cộng tác viên.' });
        order.partnerName = String(b.partnerName).trim(); order.status = 'accepted'; writeDb(db); return send(res, 200, order);
      }
      const update = url.pathname.match(/^\/api\/orders\/([^/]+)\/status$/);
      if (req.method === 'PATCH' && update) {
        const b = await body(req); const order = db.orders.find(o => o.id === update[1]);
        if (!order) return send(res, 404, { error: 'Không tìm thấy đơn.' });
        if (!['accepted','in_progress','completed','cancelled','open'].includes(b.status)) return send(res, 400, { error: 'Trạng thái không hợp lệ.' });
        order.status = b.status; writeDb(db); return send(res, 200, order);
      }
      if (req.method === 'POST' && url.pathname === '/api/payments/create') return send(res, 501, { error: 'Chưa cấu hình cổng thanh toán. Không được coi đơn là đã thanh toán.', required: ['Tài khoản merchant của nhà cung cấp thanh toán', 'Khóa API/secret được lưu ở biến môi trường máy chủ', 'URL webhook HTTPS'] });
      return send(res, 404, { error: 'API không tồn tại.' });
    }
    let file = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const full = path.normalize(path.join(PUBLIC, file));
    if (!full.startsWith(PUBLIC)) return send(res, 403, 'Forbidden', 'text/plain');
    fs.readFile(full, (err, data) => {
      if (err) return send(res, 404, 'Không tìm thấy trang.', 'text/plain; charset=utf-8');
      const ext = path.extname(full); const types = { '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml' };
      send(res, 200, data, types[ext] || 'application/octet-stream');
    });
  } catch (e) { send(res, 500, { error: e.message || 'Lỗi máy chủ.' }); }
});
server.listen(PORT, () => console.log(`SHIP VIỆC VẶT MVP chạy tại http://localhost:${PORT}`));

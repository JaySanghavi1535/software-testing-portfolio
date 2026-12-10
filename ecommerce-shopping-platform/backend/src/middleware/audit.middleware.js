const AuditLog = require('../models/AuditLog');

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const ID = /[a-f0-9]{24}/gi;

const AUDITED = [
  /^\/admin\//,
  /^\/products(\/|$)/,
  /^\/categories(\/|$)/,
  /^\/coupons(\/|$)/,
  /^\/inventory(\/|$)/,
  /^\/banners(\/|$)/,
  /^\/reviews\/[a-f0-9]{24}\/status$/i,
  /^\/payments\/refund\//,
];
// Normal shopper actions that an admin can also perform
const SKIP = [/^\/products\/[a-f0-9]{24}\/reviews/i, /^\/coupons\/validate$/];
const SENSITIVE = new Set([
  'password', 'newPassword', 'currentPassword', 'token', 'refreshToken', 'razorpay_signature', 'card', 'cvv',
]);

const safeJson = (obj) =>
  JSON.stringify(obj || {}, (k, v) => (SENSITIVE.has(k) ? '[redacted]' : v)).slice(0, 2000);

// The log is saved before the response is sent, so it can be read straight away
module.exports = (req, res, next) => {
  const path = req.originalUrl.split('?')[0].replace(/^\/api/, '') || '/';
  const isExport = req.method === 'GET' && /\/export(\/|$)/.test(path);
  const isReviewDelete = req.method === 'DELETE' && /^\/reviews\/[a-f0-9]{24}$/i.test(path);
  const candidate =
    (MUTATING.has(req.method) || isExport) &&
    (AUDITED.some((r) => r.test(path)) || isReviewDelete) &&
    !SKIP.some((r) => r.test(path));
  if (!candidate) return next();

  const send = res.send.bind(res);
  let handled = false;

  res.send = (body) => {
    if (handled || !req.user || req.user.role !== 'admin' || res.statusCode >= 400) return send(body);
    handled = true;

    let message;
    let responseId;
    try {
      if (typeof body === 'string' && /json/.test(res.get('Content-Type') || '')) {
        const parsed = JSON.parse(body);
        message = parsed.message;
        responseId = parsed.data && parsed.data._id;
      }
    } catch (e) {
      /* not JSON */
    }

    const segs = path.split('/').filter(Boolean);
    Promise.resolve(
      AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        method: req.method,
        path: path.replace(ID, ':id'),
        entity: segs[0] === 'admin' ? segs[1] : segs[0],
        entityId: (path.match(ID) || [])[0] || (responseId && String(responseId)),
        status: res.statusCode,
        message,
        payload: safeJson(req.method === 'GET' ? req.query : req.body),
        ip: req.ip,
        userAgent: req.get('user-agent'),
      })
    )
      .catch((err) => console.error('[AUDIT] Could not write log:', err.message))
      .then(() => send(body));
    return res;
  };
  next();
};
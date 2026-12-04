const crypto = require('crypto');

const PRIVATE_KEY_B64 = process.env.PRIVATE_KEY_B64;
// JSON object mapping code -> edition, e.g. {"FRIEND-AB12CD":"enterprise"}
const PROMO_CODES = process.env.PROMO_CODES;

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', 'https://triageai.cc');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

module.exports = async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const codes = JSON.parse(PROMO_CODES || '{}');
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const code = String(body.code || '').trim().toUpperCase();
    const edition = Object.prototype.hasOwnProperty.call(codes, code) ? codes[code] : null;
    if (!edition) return res.status(404).json({ error: 'Invalid promo code' });

    const now = Date.now();
    const payload = {
      formatVersion: 1,
      licenseId: `lic_promo_${crypto.createHash('sha256').update(code).digest('hex').slice(0, 16)}`,
      edition,
      issuedAtMs: now,
      notBeforeMs: now,
      expiresAtMs: now + 10 * 365 * 24 * 60 * 60 * 1000,
      maxAppMajorVersion: 1,
      features: ['autonomy', 'persistent_learning']
    };

    // Must match the signing logic in fulfillment.js and the app's entitlement check.
    const message = [
      'TRIAGE-LICENSE-V1',
      payload.licenseId,
      edition,
      payload.issuedAtMs,
      payload.notBeforeMs,
      payload.expiresAtMs,
      payload.maxAppMajorVersion,
      payload.features.join(',')
    ].join('\n');

    const privateKey = crypto.createPrivateKey({
      key: Buffer.from(PRIVATE_KEY_B64, 'base64'),
      format: 'der',
      type: 'pkcs8'
    });
    const signature = crypto.sign(null, Buffer.from(message), privateKey).toString('base64').replace(/=/g, '');

    res.setHeader('Content-Type', 'application/json');
    return res.status(200).send(JSON.stringify({ payload, signature }, null, 2));
  } catch (err) {
    console.error('Promo redeem error:', err.message);
    return res.status(500).json({ error: 'Could not issue license' });
  }
};

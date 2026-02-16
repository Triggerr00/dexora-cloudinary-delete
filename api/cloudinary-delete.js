const crypto = require('crypto');

function setCorsHeaders(res) {
  // For simplicity, allow all origins.
  // When you're comfortable, you can restrict this to:
  //   https://dexorajournal.web.app
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

/**
 * Vercel serverless function to delete an image from Cloudinary.
 * Expects JSON body: { "publicId": "your_public_id_here" }
 */
module.exports = async (req, res) => {
  setCorsHeaders(res);

  // Handle preflight request
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false });
  }

  try {
    const { publicId } = req.body || {};
    if (!publicId || typeof publicId !== 'string') {
      return res.status(400).json({ ok: false });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return res.status(500).json({ ok: false });
    }

    const timestamp = Math.round(Date.now() / 1000);
    const sigStr = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(sigStr).digest('hex');

    const params = new URLSearchParams();
    params.append('public_id', publicId);
    params.append('api_key', apiKey);
    params.append('timestamp', String(timestamp));
    params.append('signature', signature);

    const resp = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    if (!resp.ok) {
      return res.status(502).json({ ok: false });
    }

    const data = await resp.json();
    if (data.result !== 'ok') {
      return res.status(502).json({ ok: false });
    }

    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('Cloudinary delete error:', e);
    return res.status(500).json({ ok: false });
  }
};
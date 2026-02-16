const crypto = require('crypto');

module.exports = async (req, res) => {

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false });
  }

  try {

    const { publicId } = req.body || {};

    if (!publicId) {
      return res.status(400).json({ ok: false });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    const timestamp = Math.round(Date.now() / 1000);

    const signature = crypto
      .createHash('sha1')
      .update(`public_id=${publicId}&timestamp=${timestamp}${apiSecret}`)
      .digest('hex');

    const params = new URLSearchParams();

    params.append('public_id', publicId);
    params.append('api_key', apiKey);
    params.append('timestamp', timestamp);
    params.append('signature', signature);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`,
      {
        method: 'POST',
        body: params
      }
    );

    return res.status(200).json({ ok: true });

  } catch {
    return res.status(500).json({ ok: false });
  }

};

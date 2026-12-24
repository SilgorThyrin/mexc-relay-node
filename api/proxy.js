const fetch = require('node-fetch');
const { HttpsProxyAgent } = require('https-proxy-agent');

module.exports = async (req, res) => {
  try {
    const target = req.headers['x-proxy-target'];
    if (!target || !target.startsWith('https://api.mexc.com/')) {
      return res.status(400).json({ error: 'x-proxy-target inválido' });
    }

    const proxyUrl = process.env.WEBSHARE_PROXY_URL;
    if (!proxyUrl) {
      return res.status(500).json({ error: 'WEBSHARE_PROXY_URL não configurada' });
    }

    const agent = new HttpsProxyAgent(proxyUrl);

    const headers = { ...req.headers };
    delete headers['x-proxy-target'];
    delete headers['host'];
    delete headers['content-length'];

    const fetchOptions = { method: req.method, headers, agent };

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      if (typeof req.body === 'string' && req.body.length > 0) {
        fetchOptions.body = req.body;
      } else if (req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
        fetchOptions.body = JSON.stringify(req.body);
      }
    }

    const response = await fetch(target, fetchOptions);
    const text = await response.text();

    res.status(response.status);
    res.setHeader('content-type', response.headers.get('content-type') || 'application/json');
    res.send(text);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

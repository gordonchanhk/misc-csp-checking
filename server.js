const express = require('express');
const getCsp = require('./get-csp');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CSP Checker</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f5f5f5;
      color: #333;
      padding: 40px 20px;
    }
    .container {
      max-width: 800px;
      margin: 0 auto;
    }
    h1 {
      font-size: 1.6rem;
      margin-bottom: 8px;
    }
    p.subtitle {
      color: #666;
      margin-bottom: 24px;
    }
    .input-row {
      display: flex;
      gap: 8px;
      margin-bottom: 20px;
    }
    input[type="text"] {
      flex: 1;
      padding: 10px 14px;
      font-size: 1rem;
      border: 1px solid #ccc;
      border-radius: 6px;
      outline: none;
    }
    input[type="text"]:focus {
      border-color: #0070f3;
    }
    button {
      padding: 10px 20px;
      font-size: 1rem;
      background: #0070f3;
      color: #fff;
      border: none;
      border-radius: 6px;
      cursor: pointer;
    }
    button:hover { background: #005bb5; }
    button:disabled {
      background: #999;
      cursor: not-allowed;
    }
    .result-box {
      background: #fff;
      border: 1px solid #ddd;
      border-radius: 6px;
      padding: 16px;
      min-height: 200px;
      white-space: pre-wrap;
      font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
      font-size: 0.85rem;
      line-height: 1.5;
      overflow-x: auto;
    }
    .result-box.error { border-color: #e00; color: #c00; }
    .spinner {
      display: inline-block;
      width: 16px; height: 16px;
      border: 2px solid #fff;
      border-top-color: transparent;
      border-radius: 50%;
      animation: spin 0.6s linear infinite;
      vertical-align: middle;
      margin-right: 6px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  </style>
</head>
<body>
  <div class="container">
    <h1>CSP Checker</h1>
    <p class="subtitle">Enter a domain or URL to inspect its Content-Security-Policy.</p>

    <div class="input-row">
      <input type="text" id="domain" placeholder="e.g. example.com or https://example.com" />
      <button id="btn" onclick="checkCsp()">Check</button>
    </div>

    <div class="result-box" id="result">Results will appear here.</div>
  </div>

  <script>
    const input = document.getElementById('domain');
    const btn = document.getElementById('btn');
    const result = document.getElementById('result');

    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') checkCsp();
    });

    async function checkCsp() {
      let domain = input.value.trim();
      if (!domain) return;

      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span>Checking...';
      result.textContent = 'Loading...';
      result.classList.remove('error');

      try {
        const res = await fetch('/api/csp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ domain })
        });
        const data = await res.json();

        if (!res.ok) {
          result.textContent = 'Error: ' + (data.error || 'Unknown error');
          result.classList.add('error');
        } else if (data.results.length === 0) {
          result.textContent = 'No CSP found for ' + data.url;
        } else {
          result.textContent = data.results
            .map(r => '[ ' + r.source + ' ]\\n' + r.value)
            .join('\\n\\n');
        }
      } catch (err) {
        result.textContent = 'Request failed: ' + err.message;
        result.classList.add('error');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Check';
      }
    }
  </script>
</body>
</html>`);
});

app.post('/api/csp', async (req, res) => {
  let { domain } = req.body;
  if (!domain) {
    return res.status(400).json({ error: 'Domain is required.' });
  }

  // Ensure the domain has a protocol
  if (!/^https?:\/\//i.test(domain)) {
    domain = 'https://' + domain;
  }

  try {
    const results = await getCsp(domain);
    res.json({ url: domain, results });
  } catch (err) {
    res.status(502).json({ error: 'Could not fetch the URL: ' + err.message });
  }
});

app.listen(PORT, () => {
  console.log(`CSP Checker running on http://localhost:${PORT}`);
});

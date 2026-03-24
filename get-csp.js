const fetch = require('node-fetch');
const cheerio = require('cheerio');

async function getCsp(url) {
  const res = await fetch(url);

  // 1) Try to get CSP from HTTP headers
  const cspHeader = res.headers.get('content-security-policy');
  const cspReportOnly = res.headers.get('content-security-policy-report-only');

  if (cspHeader || cspReportOnly) {
    const results = [];
    if (cspHeader) results.push({ source: 'HTTP Header (content-security-policy)', value: cspHeader });
    if (cspReportOnly) results.push({ source: 'HTTP Header (content-security-policy-report-only)', value: cspReportOnly });
    return results;
  }

  // 2) Fallback: try to find CSP in <meta> tag
  const html = await res.text();
  const $ = cheerio.load(html);

  const metaCsp = $('meta[http-equiv="Content-Security-Policy"]').attr('content');

  if (metaCsp) {
    return [{ source: 'Meta Tag', value: metaCsp }];
  }

  return [];
}

module.exports = getCsp;

// Allow CLI usage: node get-csp.js <url>
if (require.main === module) {
  const url = process.argv[2];
  if (!url) {
    console.error('Usage: node get-csp.js <url>');
    process.exit(1);
  }
  getCsp(url)
    .then(results => {
      if (results.length === 0) {
        console.log('No CSP found on this page.');
      } else {
        results.forEach(r => console.log(`${r.source}:\n${r.value}\n`));
      }
    })
    .catch(err => {
      console.error('Error fetching CSP:', err.message);
    });
}

const fetchModule = require('node-fetch');
const fetch = fetchModule.default || fetchModule;
const { loadWallet, signHeaders, writeSession } = require('./lib');

const API_BASE = 'https://api.solvcoin.com';

async function main() {
  try {
    const { secretKey, publicKeyBase58 } = loadWallet();
    const headers = signHeaders(secretKey, publicKeyBase58);

    const res = await fetch(`${API_BASE}/api/captcha`, {
      method: 'GET',
      headers,
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Failed to fetch puzzle (${res.status}): ${text}`);
    }

    const data = await res.json();
    writeSession(data);

    console.log('Puzzle fetched. Session ID:', data.sessionId);
    console.log('Type:', data.puzzle.type);
    console.log('Question:', data.puzzle.question);
    console.log('Options:');
    data.puzzle.options.forEach((opt, idx) => {
      console.log(`${idx + 1}. ${opt}`);
    });
    console.log('Attempts remaining:', data.attemptsRemaining);
    console.log('Expires at (ms):', data.expiresAt);
  } catch (err) {
    console.error('Error:', err.message);
    process.exitCode = 1;
  }
}

main();

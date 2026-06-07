const fetchModule = require('node-fetch');
const fetch = fetchModule.default || fetchModule;
const { loadWallet, signHeaders, readSession, clearSession, writeSession } = require('./lib');

const API_BASE = 'https://api.solvcoin.com';

async function main() {
  const answer = process.argv[2];
  if (!answer) {
    console.error('Usage: node submit-answer.js "<answer-text>"');
    process.exit(1);
  }

  try {
    const session = readSession();
    const { secretKey, publicKeyBase58 } = loadWallet();
    const headers = {
      'Content-Type': 'application/json',
      ...signHeaders(secretKey, publicKeyBase58),
    };

    const res = await fetch(`${API_BASE}/api/captcha/solve`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        sessionId: session.sessionId,
        answer,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Failed to submit answer (${res.status}): ${text}`);
    }

    const data = await res.json();
    console.log(data.message || (data.correct ? 'Correct' : 'Wrong'));
    console.log('Response:', JSON.stringify(data, null, 2));

    if (data.correct) {
      clearSession();
    } else {
      const updated = { ...session, attemptsRemaining: data.attemptsRemaining };
      writeSession(updated);
    }
  } catch (err) {
    console.error('Error:', err.message);
    process.exitCode = 1;
  }
}

main();

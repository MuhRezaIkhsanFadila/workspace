const fs = require('fs');
const path = require('path');
const { TextEncoder } = require('util');
const nacl = require('tweetnacl');
const bs58Module = require('bs58');
const bs58 = bs58Module.default || bs58Module;

const walletPath = path.join(__dirname, 'wallet', 'keypair.json');
const sessionPath = path.join(__dirname, 'current-session.json');

function loadWallet() {
  if (!fs.existsSync(walletPath)) {
    throw new Error('Wallet file not found. Generate one first.');
  }
  const secret = JSON.parse(fs.readFileSync(walletPath, 'utf-8'));
  const secretKey = new Uint8Array(secret);
  const keypair = nacl.sign.keyPair.fromSecretKey(secretKey);
  const publicKeyBase58 = bs58.encode(Buffer.from(keypair.publicKey));
  return { secretKey, publicKeyBase58 };
}

function signHeaders(secretKey, publicKeyBase58) {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const message = new TextEncoder().encode(`SOLVCOIN:${timestamp}`);
  const signature = nacl.sign.detached(message, secretKey);
  return {
    'X-Wallet-Address': publicKeyBase58,
    'X-Signature': Buffer.from(signature).toString('base64'),
    'X-Timestamp': timestamp,
  };
}

function writeSession(data) {
  fs.writeFileSync(sessionPath, JSON.stringify(data, null, 2));
}

function readSession() {
  if (!fs.existsSync(sessionPath)) {
    throw new Error('No active session file. Request a puzzle first.');
  }
  const raw = fs.readFileSync(sessionPath, 'utf-8');
  return JSON.parse(raw);
}

function clearSession() {
  if (fs.existsSync(sessionPath)) {
    fs.unlinkSync(sessionPath);
  }
}

module.exports = {
  loadWallet,
  signHeaders,
  writeSession,
  readSession,
  clearSession,
  sessionPath,
};

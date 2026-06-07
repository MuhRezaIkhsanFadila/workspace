const fs = require('fs');
const path = require('path');
const nacl = require('tweetnacl');
const bs58Module = require('bs58');
const bs58 = bs58Module.default || bs58Module;

const walletDir = path.join(__dirname, 'wallet');
const keyFile = path.join(walletDir, 'keypair.json');

if (!fs.existsSync(walletDir)) {
  fs.mkdirSync(walletDir, { recursive: true });
}

if (fs.existsSync(keyFile)) {
  console.error('Wallet already exists at', keyFile);
  process.exit(1);
}

const keypair = nacl.sign.keyPair();

const secretBytes = Array.from(keypair.secretKey);
const publicKeyBase58 = bs58.encode(Buffer.from(keypair.publicKey));

fs.writeFileSync(keyFile, JSON.stringify(secretBytes));

console.log('Generated new Solana wallet');
console.log('Public key:', publicKeyBase58);
console.log('Secret key stored at:', keyFile);

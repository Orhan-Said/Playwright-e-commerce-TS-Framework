// Prints the AES ciphertext of a value, keyed by SECRET, for use in .env.
// Usage: npm run encrypt -- '<value>'
import CryptoJS from 'crypto-js';
import dotenv from 'dotenv';

dotenv.config({ path: ['.env', '.env.example'], quiet: true });

const [value] = process.argv.slice(2);
const secret = process.env.SECRET;

if (!value) {
  console.error("Usage: npm run encrypt -- '<value>'");
  process.exit(1);
}
if (!secret) {
  console.error('SECRET is not set. Add it to .env first.');
  process.exit(1);
}

console.log(CryptoJS.AES.encrypt(value, secret).toString());

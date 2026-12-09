// AES helpers for keeping secrets such as passwords encrypted in .env.
// The key is SECRET from the environment. Make ciphertext with `npm run encrypt -- '<value>'`.
import CryptoJS from 'crypto-js';

function secretFromEnv(): string {
  const secret = process.env.SECRET;
  if (!secret) {
    throw new Error('SECRET is not set. Set it in .env or in the environment.');
  }
  return secret;
}

export function aesEncrypt(
  value: string,
  secret: string = secretFromEnv()
): string {
  return CryptoJS.AES.encrypt(value, secret).toString();
}

export function aesDecrypt(
  cipherText: string,
  secret: string = secretFromEnv()
): string {
  let text = '';
  try {
    text = CryptoJS.AES.decrypt(cipherText, secret).toString(CryptoJS.enc.Utf8);
  } catch {
    // A wrong key often produces bytes that are not UTF-8. Reported below.
  }
  if (!text) {
    throw new Error(
      'Could not decrypt the value. Check that SECRET is the key it was encrypted with.'
    );
  }
  return text;
}

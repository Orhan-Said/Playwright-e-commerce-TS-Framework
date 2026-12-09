// Card checks for the fake payment step. Nothing leaves the machine.
// Brand rules follow the public IIN ranges; 4000000000000002 is always declined,
// the same convention as common payment sandboxes.
export const DECLINED_CARD = '4000000000000002';

const BRANDS = [
  { name: 'American Express', pattern: /^3[47]\d{13}$/, cvcLength: 4 },
  { name: 'Visa', pattern: /^4(\d{12}|\d{15}|\d{18})$/, cvcLength: 3 },
  {
    name: 'Mastercard',
    pattern: /^(5[1-5]\d{14}|2(2[2-9]|[3-6]\d|7[01])\d{13})$/,
    cvcLength: 3
  },
  { name: 'Discover', pattern: /^6(011|5\d\d)\d{12}$/, cvcLength: 3 }
];

export function isLuhnValid(digits) {
  if (!/^\d{12,19}$/.test(digits)) return false;
  const sum = [...digits].reverse().reduce((total, char, index) => {
    const n = Number(char);
    if (index % 2 === 0) return total + n;
    const doubled = n * 2;
    return total + (doubled > 9 ? doubled - 9 : doubled);
  }, 0);
  return sum % 10 === 0;
}

export const detectBrand = digits => BRANDS.find(b => b.pattern.test(digits));

// expiry is "MM/YY". A card is valid through the last day of that month.
function isExpired(month, year, now) {
  const lastValidDay = new Date(2000 + year, month, 0, 23, 59, 59);
  return lastValidDay < now;
}

// Returns { ok: true, brand, last4 } or { ok: false, code, message, field }.
export function checkPayment(
  { cardNumber = '', expiry = '', cvc = '', nameOnCard = '' },
  now = new Date()
) {
  const digits = String(cardNumber).replace(/[\s-]/g, '');
  const fail = (code, message, field) => ({ ok: false, code, message, field });

  if (!String(nameOnCard).trim())
    return fail('name_required', 'Enter the name on the card', 'nameOnCard');
  if (!isLuhnValid(digits))
    return fail('invalid_number', 'Card number is not valid', 'cardNumber');
  const brand = detectBrand(digits);
  if (!brand)
    return fail(
      'unsupported_brand',
      'We do not accept this card type',
      'cardNumber'
    );

  const match = /^(\d{2})\s*\/\s*(\d{2})$/.exec(String(expiry).trim());
  const month = match ? Number(match[1]) : 0;
  if (!match || month < 1 || month > 12)
    return fail('invalid_expiry', 'Enter the expiry date as MM/YY', 'expiry');
  if (isExpired(month, Number(match[2]), now))
    return fail('expired_card', 'Card has expired', 'expiry');

  if (!new RegExp(`^\\d{${brand.cvcLength}}$`).test(String(cvc).trim())) {
    return fail(
      'invalid_cvc',
      `Security code must be ${brand.cvcLength} digits`,
      'cvc'
    );
  }
  if (digits === DECLINED_CARD)
    return fail('card_declined', 'Card was declined', 'cardNumber');

  return { ok: true, brand: brand.name, last4: digits.slice(-4) };
}

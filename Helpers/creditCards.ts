// Card numbers that pass the Luhn check and match their brand's prefix and length.
// They are test numbers: no real account sits behind them.
import { faker } from '@faker-js/faker';
import { CREDIT_CARD_PROVIDERS } from '@datatypes/enums';

interface CardRule {
  readonly prefixes: readonly string[];
  readonly length: number;
  readonly cvcLength: number;
}

const AMEX: CardRule = { prefixes: ['34', '37'], length: 15, cvcLength: 4 };

const CARD_RULES: Readonly<Partial<Record<CREDIT_CARD_PROVIDERS, CardRule>>> = {
  [CREDIT_CARD_PROVIDERS.Visa]: { prefixes: ['4'], length: 16, cvcLength: 3 },
  [CREDIT_CARD_PROVIDERS.AmericanExpress]: AMEX,
  [CREDIT_CARD_PROVIDERS.AmericanExpressCorporate]: AMEX,
  [CREDIT_CARD_PROVIDERS.MasterCard]: {
    prefixes: ['51', '52', '53', '54', '55'],
    length: 16,
    cvcLength: 3
  },
  [CREDIT_CARD_PROVIDERS.Discover]: {
    prefixes: ['6011', '65'],
    length: 16,
    cvcLength: 3
  },
  [CREDIT_CARD_PROVIDERS.JCB]: {
    prefixes: ['3530', '3566'],
    length: 16,
    cvcLength: 3
  },
  [CREDIT_CARD_PROVIDERS.DinersClub]: {
    prefixes: ['36', '38'],
    length: 14,
    cvcLength: 3
  }
};

function ruleFor(provider: CREDIT_CARD_PROVIDERS): CardRule {
  const rule = CARD_RULES[provider];
  if (!rule) throw new Error(`No card number rule for ${provider}`);
  return rule;
}

/** Luhn sum of the digits, doubling every second digit from the right. */
function luhnSum(digits: string, doubleFirst: boolean): number {
  return [...digits].reverse().reduce((sum, char, index) => {
    const n = Number(char);
    const double = doubleFirst ? index % 2 === 0 : index % 2 === 1;
    if (!double) return sum + n;
    return sum + (n * 2 > 9 ? n * 2 - 9 : n * 2);
  }, 0);
}

/** The digit that makes `payload + digit` pass the Luhn check. */
export function luhnCheckDigit(payload: string): number {
  if (!/^\d+$/.test(payload)) throw new Error(`Not a digit string: "${payload}"`);
  return (10 - (luhnSum(payload, true) % 10)) % 10;
}

/** True when the number passes the Luhn check. Spaces and dashes are ignored. */
export function isLuhnValid(cardNumber: string): boolean {
  const digits = cardNumber.replace(/[\s-]/g, '');
  return /^\d{12,19}$/.test(digits) && luhnSum(digits, false) % 10 === 0;
}

/** A random Luhn-valid number for the brand, such as a 16-digit Visa starting with 4. */
export function generateCardNumber(provider: CREDIT_CARD_PROVIDERS): string {
  const rule = ruleFor(provider);
  const prefix = faker.helpers.arrayElement(rule.prefixes);
  const payload = prefix + faker.string.numeric(rule.length - prefix.length - 1);
  return `${payload}${luhnCheckDigit(payload)}`;
}

/** Security code length: 4 for American Express, 3 for the others. */
export const cvcLengthFor = (provider: CREDIT_CARD_PROVIDERS): number =>
  CARD_RULES[provider]?.cvcLength ?? 3;

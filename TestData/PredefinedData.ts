// Fixed test data. The card numbers are the public test numbers payment
// providers publish (PayPal's list, see the link at the end). They pass the
// Luhn check and no real account sits behind them.
import type { Address } from '@datatypes/CustomDataTypes';
import { CREDIT_CARD_PROVIDERS } from '@datatypes/enums';

export const predefinedAddresses: readonly Address[] = [
  {
    addressLine1: '123 Main St.',
    addressLine2: '',
    city: 'New York',
    state: 'NY',
    zipCode: '10001',
    country: 'US'
  }
];

export interface TestCardNumber {
  readonly cardType: CREDIT_CARD_PROVIDERS;
  readonly cardNumber: string;
}

export const testCardNumbers: readonly TestCardNumber[] = [
  {
    cardType: CREDIT_CARD_PROVIDERS.AmericanExpress,
    cardNumber: '378282246310005'
  },
  {
    cardType: CREDIT_CARD_PROVIDERS.AmericanExpress,
    cardNumber: '371449635398431'
  },
  {
    cardType: CREDIT_CARD_PROVIDERS.AmericanExpressCorporate,
    cardNumber: '378734493671000'
  },
  {
    cardType: CREDIT_CARD_PROVIDERS.AustralianBankCard,
    cardNumber: '5610591081018250'
  },
  { cardType: CREDIT_CARD_PROVIDERS.DinersClub, cardNumber: '30569309025904' },
  { cardType: CREDIT_CARD_PROVIDERS.DinersClub, cardNumber: '38520000023237' },
  { cardType: CREDIT_CARD_PROVIDERS.Discover, cardNumber: '6011111111111117' },
  { cardType: CREDIT_CARD_PROVIDERS.Discover, cardNumber: '6011000990139424' },
  { cardType: CREDIT_CARD_PROVIDERS.JCB, cardNumber: '3530111333300000' },
  { cardType: CREDIT_CARD_PROVIDERS.JCB, cardNumber: '3566002020360505' },
  { cardType: CREDIT_CARD_PROVIDERS.MasterCard, cardNumber: '5555555555554444' },
  { cardType: CREDIT_CARD_PROVIDERS.MasterCard, cardNumber: '5105105105105100' },
  { cardType: CREDIT_CARD_PROVIDERS.Visa, cardNumber: '4111111111111111' },
  { cardType: CREDIT_CARD_PROVIDERS.Visa, cardNumber: '4012888888881881' },
  // 13 digits: an old Visa format, still a valid test number.
  { cardType: CREDIT_CARD_PROVIDERS.Visa, cardNumber: '4222222222222' }
];

/** The demo shop always declines this Visa number, like common payment sandboxes. */
export const DECLINED_TEST_CARD = '4000000000000002';

// Source of the numbers above:
// https://www.paypalobjects.com/en_AU/vhelp/paypalmanager_help/credit_card_numbers.htm

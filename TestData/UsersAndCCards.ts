// People and cards for tests.
import { faker } from '@faker-js/faker';
import type {
  CreditCardData,
  ShippingDetails,
  UserData
} from '@datatypes/CustomDataTypes';
import {
  CREDIT_CARD_PROVIDERS,
  USER_TYPE,
  creditCardOffsetType
} from '@datatypes/enums';
import { cvcLengthFor } from '@helpers/creditCards';
import { getCreditCardExpirationDate } from '@helpers/DateHelper';
import { aesDecrypt } from '@helpers/Encryption';
import { getRandomUser } from '@helpers/randomDataGenerator';
import { testCardNumbers } from './PredefinedData';

function predefinedPassword(): string {
  const encrypted = process.env.PREDEFINED_USER_PASSWORD;
  if (!encrypted) {
    throw new Error('PREDEFINED_USER_PASSWORD is not set. See .env.example.');
  }
  return aesDecrypt(encrypted);
}

/**
 * testUser is the shopper seeded in demo-shop/src/seed.js, with the password
 * decrypted from PREDEFINED_USER_PASSWORD. The random types are new people who
 * do not have an account until a test registers them.
 */
export function getUserData(type: USER_TYPE): UserData {
  switch (type) {
    case USER_TYPE.testUser:
      return {
        firstName: 'Test',
        lastName: 'User',
        email:
          process.env.PREDEFINED_USER_EMAIL?.trim() || 'test.user@example.test',
        dob: new Date(1985, 0, 5),
        gender: 'male',
        address: {
          addressLine1: '123 E Main St',
          addressLine2: '',
          city: 'Mc Lean',
          state: 'VA',
          zipCode: '22109',
          country: 'US'
        },
        phoneNumber: '7035550142',
        creditCardInfo: getPredefinedCreditCard(CREDIT_CARD_PROVIDERS.Visa),
        password: predefinedPassword()
      };
    case USER_TYPE.randomFemaleUser:
      return getRandomUser('female');
    case USER_TYPE.randomMaleUser:
      return getRandomUser('male');
    default:
      throw new Error(`User type ${String(type)} is not defined.`);
  }
}

/**
 * One of the published test numbers for the brand, with a CVC of the right
 * length and an expiry two years out.
 */
export const getPredefinedCreditCard = (
  cardType: CREDIT_CARD_PROVIDERS
): CreditCardData => {
  const matching = testCardNumbers.filter(card => card.cardType === cardType);
  if (matching.length === 0)
    throw new Error(`No predefined card for ${cardType}`);
  return {
    cardType,
    cardNumber: faker.helpers.arrayElement(matching).cardNumber,
    cvvNumber: faker.string.numeric(cvcLengthFor(cardType)),
    expirationDate: getCreditCardExpirationDate(creditCardOffsetType.year, 2)
  };
};

/** What a checkout form needs for this person. */
export const shippingDetailsFor = (
  user: UserData,
  shippingMethod: ShippingDetails['shippingMethod'] = 'standard'
): ShippingDetails => ({
  email: user.email,
  firstName: user.firstName,
  lastName: user.lastName,
  address: user.address,
  shippingMethod
});

export const fullName = (user: UserData): string =>
  `${user.firstName} ${user.lastName}`;

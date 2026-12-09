// Faker-based test data: people, addresses, emails, passwords and payment cards.
import { faker } from '@faker-js/faker';
import type {
  Address,
  CreditCardData,
  UserData
} from '@datatypes/CustomDataTypes';
import { CREDIT_CARD_PROVIDERS, creditCardOffsetType } from '@datatypes/enums';
import { cvcLengthFor, generateCardNumber } from './creditCards';
import { getCreditCardExpirationDate } from './DateHelper';

type Gender = 'male' | 'female';

const emailDomain = (): string =>
  process.env.FAKER_EMAIL_DOMAIN?.trim() || 'example.test';

/** A new person with an address, phone, a valid card and a password. */
export const getRandomUser = (
  gender: Gender,
  creditCardProvider: CREDIT_CARD_PROVIDERS = CREDIT_CARD_PROVIDERS.Visa
): UserData => {
  const firstName = getRandomFirstName(gender);
  const lastName = getRandomLastName(gender);
  return {
    firstName,
    lastName,
    email: getRandomEmailAddress(firstName, lastName),
    dob: getRandomDOB({ mode: 'age', min: 18, max: 80 }),
    gender,
    address: getRandomAddress(),
    phoneNumber: faker.phone.number({ style: 'national' }),
    creditCardInfo: getRandomCreditCard(creditCardProvider),
    password: getRandomPassword()
  };
};

/**
 * An email that is unique per call, on FAKER_EMAIL_DOMAIN (default example.test).
 * Example: 'mike_smith.k3x9qa@example.test'.
 */
export const getRandomEmailAddress = (
  firstName: string,
  lastName: string
): string => {
  const email = faker.internet.email({
    firstName,
    lastName,
    provider: emailDomain(),
    allowSpecialCharacters: false
  });
  const [local, domain] = email.split('@');
  const unique = faker.string.alphanumeric({ length: 6, casing: 'lower' });
  return `${local}.${unique}@${domain}`.toLowerCase();
};

export const getRandomFirstName = (gender: Gender): string =>
  faker.person.firstName(gender);

export const getRandomLastName = (gender: Gender): string =>
  faker.person.lastName(gender);

/** A US address. State is 'CA' when abbreviated (default), 'California' when not. */
export const getRandomAddress = (abbreviated = true): Address => ({
  addressLine1: faker.location.streetAddress(),
  addressLine2: faker.location.secondaryAddress(),
  city: getRandomCity(),
  zipCode: faker.location.zipCode('#####'),
  state: getRandomState(abbreviated),
  country: 'US'
});

export const getRandomCity = (): string => faker.location.city();

export const getRandomState = (abbreviated: boolean): string =>
  faker.location.state({ abbreviated });

/** A date in the past `years` years (default 1). */
export const getRandomDate = (options?: {
  years?: number;
  refDate?: Date;
}): Date => faker.date.past(options);

/** A birth date. With no options, an adult aged 18 to 80. */
export const getRandomDOB = (
  options: { mode: 'age' | 'year'; min: number; max: number } = {
    mode: 'age',
    min: 18,
    max: 80
  }
): Date => faker.date.birthdate(options);

/** An ID such as 'ID48213977-5120934'. */
export const getRandomID = (): string =>
  `ID${faker.number.int({ min: 10_000_000, max: 99_999_999 })}-${faker.number.int({ min: 1_000_000, max: 9_999_999 })}`;

/** A password of 14 letters and digits by default. */
export const getRandomPassword = (options?: {
  length?: number;
  memorable?: boolean;
  pattern?: RegExp;
  prefix?: string;
}): string => faker.internet.password({ length: 14, ...options });

/**
 * A card that a shop's checks accept: Luhn-valid number with the brand's
 * prefix and length, a CVC of the brand's length, and an expiry 1 to 4 years out.
 */
export const getRandomCreditCard = (
  cardType: CREDIT_CARD_PROVIDERS = CREDIT_CARD_PROVIDERS.Visa
): CreditCardData => ({
  cardType,
  cardNumber: generateCardNumber(cardType),
  cvvNumber: faker.string.numeric(cvcLengthFor(cardType)),
  expirationDate: getCreditCardExpirationDate(
    creditCardOffsetType.year,
    faker.number.int({ min: 1, max: 4 })
  )
});

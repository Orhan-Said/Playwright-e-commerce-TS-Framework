/** Units for getOffsetDate in Helpers/DateHelper.ts. */
export enum timeOffsetType {
  year,
  month,
  day,
  hour,
  minute
}

/** Units for getCreditCardExpirationDate in Helpers/DateHelper.ts. */
export enum creditCardOffsetType {
  year,
  month
}

/** Which person getUserData in TestData/UsersAndCCards.ts returns. */
export enum USER_TYPE {
  /** The shopper seeded in demo-shop/src/seed.js. */
  testUser,
  randomMaleUser,
  randomFemaleUser
}

/** Card brands. The values are the names a shop shows to a customer. */
export enum CREDIT_CARD_PROVIDERS {
  AmericanExpress = 'American Express',
  AmericanExpressCorporate = 'American Express Corporate',
  AustralianBankCard = 'Australian BankCard',
  DinersClub = 'Diners Club',
  Discover = 'Discover',
  JCB = 'JCB',
  MasterCard = 'Mastercard',
  Visa = 'Visa'
}

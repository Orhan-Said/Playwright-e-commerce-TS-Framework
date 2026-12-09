import { CREDIT_CARD_PROVIDERS } from './enums';

/** A payment card. Expiry month and year are two digits, as typed on a form: 05 and 28. */
export interface CreditCardData {
  readonly cardType: CREDIT_CARD_PROVIDERS;
  readonly cardNumber: string;
  readonly cvvNumber: string;
  readonly expirationDate: { readonly month: string; readonly year: string };
}

/** A postal address. country is an ISO 3166 two-letter code, such as US. */
export interface Address {
  readonly addressLine1: string;
  readonly addressLine2: string;
  readonly city: string;
  readonly state: string;
  readonly zipCode: string;
  readonly country: string;
}

/** A shopper. password is plain text, ready to type into a form. */
export interface UserData {
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
  readonly dob: Date;
  readonly gender: 'male' | 'female';
  readonly address: Address;
  readonly phoneNumber: string;
  readonly creditCardInfo: CreditCardData;
  readonly password: string;
}

/** What the checkout form asks for. */
export interface ShippingDetails {
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly address: Address;
  readonly shippingMethod: 'standard' | 'express';
}

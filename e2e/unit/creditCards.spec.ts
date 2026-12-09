import { expect, test } from '@playwright/test';
import { CREDIT_CARD_PROVIDERS } from '@datatypes/enums';
import {
  generateCardNumber,
  isLuhnValid,
  luhnCheckDigit
} from '@helpers/creditCards';
import { getRandomCreditCard } from '@helpers/randomDataGenerator';
import { testCardNumbers } from '@testdata/PredefinedData';
import { getPredefinedCreditCard } from '@testdata/UsersAndCCards';

test.describe('card numbers', () => {
  test('luhnCheckDigit and isLuhnValid agree with published test numbers', () => {
    expect(luhnCheckDigit('411111111111111')).toBe(1);
    expect(luhnCheckDigit('37828224631000')).toBe(5);
    expect(isLuhnValid('4111 1111 1111 1111')).toBe(true);
    expect(isLuhnValid('4111111111111112')).toBe(false);
    expect(isLuhnValid('12345')).toBe(false);
  });

  test('every predefined test card passes the Luhn check', () => {
    const failing = testCardNumbers.filter(card => !isLuhnValid(card.cardNumber));
    expect(failing).toEqual([]);
    expect(testCardNumbers).toHaveLength(15);
  });

  test('generated Visa numbers are 16 digits, start with 4 and pass Luhn', () => {
    for (let i = 0; i < 200; i += 1) {
      const number = generateCardNumber(CREDIT_CARD_PROVIDERS.Visa);
      expect(number).toMatch(/^4\d{15}$/);
      expect(isLuhnValid(number)).toBe(true);
    }
  });

  test('generated Amex numbers are 15 digits, start with 34 or 37 and pass Luhn', () => {
    for (let i = 0; i < 200; i += 1) {
      const number = generateCardNumber(CREDIT_CARD_PROVIDERS.AmericanExpress);
      expect(number).toMatch(/^3[47]\d{13}$/);
      expect(isLuhnValid(number)).toBe(true);
    }
  });

  test('getRandomCreditCard sets a CVC length and a future expiry for the brand', () => {
    const amex = getRandomCreditCard(CREDIT_CARD_PROVIDERS.AmericanExpress);
    expect(amex.cvvNumber).toMatch(/^\d{4}$/);
    const visa = getRandomCreditCard();
    expect(visa.cardType).toBe(CREDIT_CARD_PROVIDERS.Visa);
    expect(visa.cvvNumber).toMatch(/^\d{3}$/);

    const { month, year } = visa.expirationDate;
    expect(month).toMatch(/^(0[1-9]|1[0-2])$/);
    const lastValidDay = new Date(2000 + Number(year), Number(month), 0);
    expect(lastValidDay.getTime()).toBeGreaterThan(Date.now());
  });

  test('getPredefinedCreditCard returns a published number of the requested brand', () => {
    const card = getPredefinedCreditCard(CREDIT_CARD_PROVIDERS.MasterCard);
    expect(['5555555555554444', '5105105105105100']).toContain(card.cardNumber);
    expect(() =>
      getPredefinedCreditCard(CREDIT_CARD_PROVIDERS.AmericanExpress)
    ).not.toThrow();
  });
});

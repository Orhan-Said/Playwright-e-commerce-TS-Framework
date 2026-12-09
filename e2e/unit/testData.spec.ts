import { expect, test } from '@playwright/test';
import { USER_TYPE } from '@datatypes/enums';
import { aesDecrypt, aesEncrypt } from '@helpers/Encryption';
import { getRandomEmailAddress } from '@helpers/randomDataGenerator';
import { getUserData } from '@testdata/UsersAndCCards';

test.describe('encryption and users', () => {
  test('aesEncrypt and aesDecrypt round-trip with the same key', () => {
    const cipher = aesEncrypt('hello', 'key-1');
    expect(cipher).not.toContain('hello');
    expect(aesDecrypt(cipher, 'key-1')).toBe('hello');
  });

  test('aesDecrypt with the wrong key fails with a clear message', () => {
    const cipher = aesEncrypt('hello', 'key-1');
    expect(() => aesDecrypt(cipher, 'key-2')).toThrow(
      'Could not decrypt the value'
    );
  });

  test('the predefined user gets its password from PREDEFINED_USER_PASSWORD', () => {
    const user = getUserData(USER_TYPE.testUser);
    expect(user.email).toBe('test.user@example.test');
    expect(user.password).toBe(
      aesDecrypt(process.env.PREDEFINED_USER_PASSWORD ?? '')
    );
    expect(user.password.length).toBeGreaterThanOrEqual(8);
  });

  test('random users are new people on the test email domain', () => {
    const a = getUserData(USER_TYPE.randomFemaleUser);
    const b = getUserData(USER_TYPE.randomMaleUser);
    expect(a.gender).toBe('female');
    expect(b.gender).toBe('male');
    expect(a.email).not.toBe(b.email);
    expect(a.email).toMatch(/^[a-z0-9._-]+@example\.test$/);
    expect(a.address.country).toBe('US');
    expect(a.address.zipCode).toMatch(/^\d{5}$/);
    expect(a.password).toHaveLength(14);
  });

  test('getRandomEmailAddress is unique across many calls', () => {
    const emails = new Set(
      Array.from({ length: 500 }, () => getRandomEmailAddress('Mike', 'Smith'))
    );
    expect(emails.size).toBe(500);
  });
});

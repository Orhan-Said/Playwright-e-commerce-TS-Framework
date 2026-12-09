import { expect, test } from '@playwright/test';
import { creditCardOffsetType, timeOffsetType } from '@datatypes/enums';
import {
  getCreditCardExpirationDate,
  getLastDayOfMonth,
  getMonthAsString,
  getOffsetDate,
  stringifyDate
} from '@helpers/DateHelper';

// 9 December 2026, local time.
const DEC_9_2026 = new Date(2026, 11, 9);

test.describe('DateHelper', () => {
  test('stringifyDate uses 1-based months in every format', () => {
    expect(stringifyDate(DEC_9_2026, 'mm/dd/yyyy')).toBe('12/09/2026');
    expect(stringifyDate(DEC_9_2026, 'dd/mm/yyyy')).toBe('09/12/2026');
    expect(stringifyDate(DEC_9_2026, 'm-d-yyyy')).toBe('12-9-2026');
    expect(stringifyDate(DEC_9_2026, 'd-m-yyyy')).toBe('9-12-2026');
    expect(stringifyDate(DEC_9_2026, 'mmddyyyy')).toBe('12092026');
    expect(stringifyDate(DEC_9_2026, 'ddmmyyyy')).toBe('09122026');
    expect(stringifyDate(new Date(2026, 0, 5), 'mdyyyy')).toBe('152026');
    expect(stringifyDate(new Date(2026, 0, 5), 'dmyyyy')).toBe('512026');
  });

  test('getMonthAsString returns full and short names with no padding', () => {
    expect(getMonthAsString(false, new Date(2026, 4, 1))).toBe('May');
    expect(getMonthAsString(true, new Date(2026, 4, 1))).toBe('May');
    expect(getMonthAsString(false, DEC_9_2026)).toBe('December');
    expect(getMonthAsString(true, DEC_9_2026)).toBe('Dec');
  });

  test('getOffsetDate keeps the day inside short months', () => {
    const jan31 = new Date(2026, 0, 31);
    expect(getOffsetDate(timeOffsetType.month, 1, jan31)).toEqual(
      new Date(2026, 1, 28)
    );
    expect(getOffsetDate(timeOffsetType.year, 1, new Date(2028, 1, 29))).toEqual(
      new Date(2029, 1, 28)
    );
    expect(getOffsetDate(timeOffsetType.day, 23, DEC_9_2026)).toEqual(
      new Date(2027, 0, 1)
    );
    expect(getOffsetDate(timeOffsetType.hour, -1, DEC_9_2026)).toEqual(
      new Date(2026, 11, 8, 23)
    );
  });

  test('getLastDayOfMonth handles leap years and December', () => {
    expect(getLastDayOfMonth(new Date(2024, 1, 10))).toBe('29');
    expect(getLastDayOfMonth(new Date(2026, 1, 10))).toBe('28');
    expect(getLastDayOfMonth(DEC_9_2026)).toBe('31');
    expect(getLastDayOfMonth(new Date(2026, 3, 1))).toBe('30');
  });

  test('getCreditCardExpirationDate rolls into the next year', () => {
    expect(
      getCreditCardExpirationDate(creditCardOffsetType.month, 1, DEC_9_2026)
    ).toEqual({
      month: '01',
      year: '27'
    });
    expect(
      getCreditCardExpirationDate(creditCardOffsetType.year, 2, DEC_9_2026)
    ).toEqual({
      month: '12',
      year: '28'
    });
    expect(
      getCreditCardExpirationDate(creditCardOffsetType.month, -12, DEC_9_2026)
    ).toEqual({
      month: '12',
      year: '25'
    });
  });
});

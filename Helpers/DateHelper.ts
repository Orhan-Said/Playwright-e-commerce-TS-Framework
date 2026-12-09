// Date helpers for time-dependent test data. Months in output are 1 to 12.
import { creditCardOffsetType, timeOffsetType } from '@datatypes/enums';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
] as const;

const pad2 = (value: number): string => String(value).padStart(2, '0');

const daysInMonth = (year: number, monthIndex: number): number =>
  new Date(year, monthIndex + 1, 0).getDate();

/** The current date and time. A new Date on every call. */
export const getDate = (): Date => new Date();

/** The month name: 'December', or 'Dec' when abbreviated. */
export const getMonthAsString = (
  abbreviated = true,
  date: Date = getDate()
): string => {
  const name = MONTHS[date.getMonth()];
  return abbreviated ? name.slice(0, 3) : name;
};

/**
 * Adds whole months, keeping the day where the target month allows it.
 * 31 January plus one month is 28 (or 29) February, not 3 March.
 */
function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const day = Math.min(
    date.getDate(),
    daysInMonth(result.getFullYear(), result.getMonth())
  );
  result.setDate(day);
  return result;
}

/** A new Date offset from `from` (default now). Negative offsets go back in time. */
export const getOffsetDate = (
  offsetType: timeOffsetType,
  offset: number,
  from: Date = getDate()
): Date => {
  const result = new Date(from.getTime());
  switch (offsetType) {
    case timeOffsetType.year:
      return addMonths(from, offset * 12);
    case timeOffsetType.month:
      return addMonths(from, offset);
    case timeOffsetType.day:
      result.setDate(result.getDate() + offset);
      return result;
    case timeOffsetType.hour:
      result.setHours(result.getHours() + offset);
      return result;
    case timeOffsetType.minute:
      result.setMinutes(result.getMinutes() + offset);
      return result;
    default:
      throw new Error(`Unknown offset type: ${String(offsetType)}`);
  }
};

/** The last day of the date's month as text: '31', '30', '29' or '28'. */
export const getLastDayOfMonth = (date: Date = getDate()): string =>
  String(daysInMonth(date.getFullYear(), date.getMonth()));

/**
 * A card expiry offset from `from` (default now), as two-digit strings.
 * From December 2026, one month ahead gives { month: '01', year: '27' }.
 */
export const getCreditCardExpirationDate = (
  offsetType: creditCardOffsetType,
  offset: number,
  from: Date = getDate()
): { readonly month: string; readonly year: string } => {
  const months = offsetType === creditCardOffsetType.year ? offset * 12 : offset;
  const expiry = addMonths(
    new Date(from.getFullYear(), from.getMonth(), 1),
    months
  );
  return {
    month: pad2(expiry.getMonth() + 1),
    year: pad2(expiry.getFullYear() % 100)
  };
};

export type DateFormat =
  | 'mm/dd/yyyy'
  | 'dd/mm/yyyy'
  | 'm-d-yyyy'
  | 'd-m-yyyy'
  | 'mmddyyyy'
  | 'ddmmyyyy'
  | 'mdyyyy'
  | 'dmyyyy';

/** Formats a date. 9 December 2026 as 'mm/dd/yyyy' is '12/09/2026'. */
export const stringifyDate = (date: Date, format: DateFormat): string => {
  const d = date.getDate();
  const m = date.getMonth() + 1;
  const y = date.getFullYear();
  switch (format) {
    case 'mm/dd/yyyy':
      return `${pad2(m)}/${pad2(d)}/${y}`;
    case 'dd/mm/yyyy':
      return `${pad2(d)}/${pad2(m)}/${y}`;
    case 'm-d-yyyy':
      return `${m}-${d}-${y}`;
    case 'd-m-yyyy':
      return `${d}-${m}-${y}`;
    case 'mmddyyyy':
      return `${pad2(m)}${pad2(d)}${y}`;
    case 'ddmmyyyy':
      return `${pad2(d)}${pad2(m)}${y}`;
    case 'mdyyyy':
      return `${m}${d}${y}`;
    case 'dmyyyy':
      return `${d}${m}${y}`;
    default:
      throw new Error(`"${String(format)}" is not a supported date format`);
  }
};

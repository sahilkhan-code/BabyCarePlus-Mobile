import moment from 'moment';

const DOB_FORMATS = [
  moment.ISO_8601,
  'YYYY-MM-DD',
  'YYYY/MM/DD',
  'DD/MM/YYYY',
  'DD-MM-YYYY',
  'MM/DD/YYYY',
  'MM-DD-YYYY',
];

export function parseDateOfBirth(input) {
  if (!input) return null;

  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input;
  }

  if (typeof input === 'number') {
    const date = new Date(input);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof input === 'string') {
    const value = input.trim();
    if (!value) return null;

    // A date of birth is a calendar date even when returned as UTC midnight.
    if (/^\d{4}-\d{2}-\d{2}(T|$)/.test(value)) {
      const date = moment(value.slice(0, 10), 'YYYY-MM-DD', true);
      return date.isValid() ? date.toDate() : null;
    }
    const strictParsed = moment(value, DOB_FORMATS, true);
    if (strictParsed.isValid()) {
      return strictParsed.toDate();
    }

    const nativeParsed = new Date(value);
    if (!Number.isNaN(nativeParsed.getTime())) {
      return nativeParsed;
    }
  }

  return null;
}

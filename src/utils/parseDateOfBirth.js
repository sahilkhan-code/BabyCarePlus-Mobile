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

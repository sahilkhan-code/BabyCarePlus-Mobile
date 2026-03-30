// MUST be above the component
const sanitizeDecimalInput = (text) => {
  let cleaned = text.replace(/[^0-9.]/g, '');

  // allow only one dot
  const parts = cleaned.split('.');
  if (parts.length > 2) {
    cleaned = parts[0] + '.' + parts.slice(1).join('');
  }

  // limit to 2 decimal places
  if (cleaned.includes('.')) {
    const [int, dec] = cleaned.split('.');
    cleaned = int + '.' + dec.slice(0, 2);
  }

  return cleaned;
};

export default sanitizeDecimalInput;
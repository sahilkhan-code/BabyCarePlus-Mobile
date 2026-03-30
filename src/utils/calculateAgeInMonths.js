export function calculateAgeInMonths(dateOfBirth) {
  if (!dateOfBirth) return 0;

  const dob = new Date(dateOfBirth);
  const now = new Date();

  let months =
    (now.getFullYear() - dob.getFullYear()) * 12 +
    (now.getMonth() - dob.getMonth());

  // adjust if current day is before birth day
  if (now.getDate() < dob.getDate()) {
    months -= 1;
  }

  return Math.max(months, 0);
}

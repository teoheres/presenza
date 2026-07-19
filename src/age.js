const DOB_RE = /^\d{4}-\d{2}-\d{2}$/;

// Parses a strict YYYY-MM-DD string into a UTC Date, rejecting calendar
// nonsense like 2023-02-30 (Date would otherwise silently roll it over).
export function parseBirthDate(value) {
  if (typeof value !== 'string' || !DOB_RE.test(value)) return null;

  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== m - 1 ||
    date.getUTCDate() !== d
  ) {
    return null;
  }
  return date;
}

// Age in whole years as of `now`, accounting for month/day (not just year subtraction).
export function calculateAge(birthDate, now = new Date()) {
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - birthDate.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < birthDate.getUTCDate())) {
    age--;
  }
  return age;
}

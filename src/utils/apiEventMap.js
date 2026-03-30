const mutationMap = [
  { pattern: /^\/auth\/login$/, action: 'login', entity: 'auth' },
  { pattern: /^\/auth\/register$/, action: 'register', entity: 'auth' },
  { pattern: /^\/children(\/|$)/, action: 'mutate', entity: 'child' },
  { pattern: /^\/growth(\/|$)/, action: 'mutate', entity: 'growth' },
  { pattern: /^\/vaccines(\/|$)/, action: 'mutate', entity: 'vaccine' },
  { pattern: /^\/reminders(\/|$)/, action: 'mutate', entity: 'reminder' },
  { pattern: /^\/feeding(\/|$)/, action: 'mutate', entity: 'feeding' },
  { pattern: /^\/sleep(\/|$)/, action: 'mutate', entity: 'sleep' },
  { pattern: /^\/diaper(\/|$)/, action: 'mutate', entity: 'diaper' },
  { pattern: /^\/medicines(\/|$)/, action: 'mutate', entity: 'medicine' },
  { pattern: /^\/doses\//, action: 'mutate', entity: 'dose' },
  { pattern: /^\/support\//, action: 'mutate', entity: 'support' },
  { pattern: /^\/user\/delete-account$/, action: 'delete_account', entity: 'user' },
];

export function resolveMutationEvent(url = '') {
  const found = mutationMap.find((item) => item.pattern.test(url));
  return found || null;
}

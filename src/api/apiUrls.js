export const API_URL = {
  // Auth
  login: '/auth/login',
  register: '/auth/register',
  logout: '/auth/logout',

  // Children
  children: '/children',

  // Growth
  growth: (childId) => `/growth/${childId}`,

  // Vaccines
  vaccines: (childId) => `/vaccines/${childId}`,

  //Notes
  notes: '/notes',

  // Reminders
  reminders: '/reminders',

  
  
};

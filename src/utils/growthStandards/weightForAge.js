// WHO Weight-for-age (0–60 months)
// Values are kg, simplified (-2SD / Median / +2SD)

export const weightForAge = {
  male: {
    0: { min: 2.5, median: 3.3, max: 4.4 },
    6: { min: 6.4, median: 7.9, max: 9.7 },
    12: { min: 8.9, median: 9.6, max: 11.8 },
    24: { min: 10.1, median: 12.2, max: 14.8 },
    36: { min: 11.4, median: 14.3, max: 17.9 },
    48: { min: 12.4, median: 16.3, max: 20.7 },
    60: { min: 13.7, median: 18.3, max: 23.9 },
  },
  female: {
    0: { min: 2.4, median: 3.2, max: 4.2 },
    6: { min: 5.8, median: 7.3, max: 9.0 },
    12: { min: 8.1, median: 8.9, max: 11.5 },
    24: { min: 9.4, median: 11.5, max: 14.1 },
    36: { min: 10.8, median: 13.9, max: 17.6 },
    48: { min: 11.8, median: 15.9, max: 20.1 },
    60: { min: 12.7, median: 17.9, max: 23.0 },
  },
};

// Simplified WHO reference ranges (P50 median ± SD approximation)

export const WHO_GROWTH_REFERENCE = {
  weight: {
    male: [
      { m: 0, min: 2.5, max: 4.4 },
      { m: 6, min: 6.4, max: 9.7 },
      { m: 12, min: 8.5, max: 12.5 },
      { m: 24, min: 10.5, max: 15.5 },
      { m: 36, min: 12.5, max: 18.0 },
    ],
    female: [
      { m: 0, min: 2.4, max: 4.2 },
      { m: 6, min: 5.8, max: 9.2 },
      { m: 12, min: 7.9, max: 11.8 },
      { m: 24, min: 10.0, max: 14.8 },
      { m: 36, min: 12.0, max: 17.5 },
    ],
  },

  height: {
    male: [
      { m: 0, min: 46, max: 54 },
      { m: 6, min: 63, max: 71 },
      { m: 12, min: 71, max: 79 },
      { m: 24, min: 82, max: 92 },
      { m: 36, min: 89, max: 100 },
    ],
    female: [
      { m: 0, min: 45, max: 53 },
      { m: 6, min: 61, max: 69 },
      { m: 12, min: 69, max: 77 },
      { m: 24, min: 80, max: 90 },
      { m: 36, min: 88, max: 98 },
    ],
  },

  head: {
    male: [
      { m: 0, min: 32, max: 37 },
      { m: 6, min: 41, max: 45 },
      { m: 12, min: 44, max: 48 },
      { m: 24, min: 46, max: 50 },
    ],
    female: [
      { m: 0, min: 31, max: 36 },
      { m: 6, min: 40, max: 44 },
      { m: 12, min: 43, max: 47 },
      { m: 24, min: 45, max: 49 },
    ],
  },
};

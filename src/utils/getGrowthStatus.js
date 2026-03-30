import { weightForAge } from './growthStandards/weightForAge';

export function getWeightStatus({
  ageInMonths,
  gender,
  value,
}) {
  if (!value || !ageInMonths || !gender) return null;

  const refAges = Object.keys(weightForAge[gender]).map(Number);

  // Find nearest reference age
  const nearestAge = refAges.reduce((prev, curr) =>
    Math.abs(curr - ageInMonths) < Math.abs(prev - ageInMonths)
      ? curr
      : prev
  );

  const ref = weightForAge[gender][nearestAge];

  if (value < ref.min) {
    return {
      status: 'low',
      label: 'Below normal',
      color: '#EF4444',
    };
  }

  if (value > ref.max) {
    return {
      status: 'high',
      label: 'Above normal',
      color: '#F59E0B',
    };
  }

  return {
    status: 'normal',
    label: 'Normal',
    color: '#22C55E',
  };
}

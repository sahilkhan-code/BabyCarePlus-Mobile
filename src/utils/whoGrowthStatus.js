import { WHO_GROWTH_REFERENCE } from './whoGrowthReference';

function findReference(ranges, ageInMonths) {
  let closest = ranges[0];

  for (let r of ranges) {
    if (ageInMonths >= r.m) closest = r;
  }

  return closest;
}

function getStatus(value, ref) {
  if (value == null) return null;

  if (value < ref.min) {
    return { label: 'Below Normal', color: '#EF4444' };
  }

  if (value > ref.max) {
    return { label: 'Above Normal', color: '#F59E0B' };
  }

  return { label: 'Normal', color: '#16A34A' };
}

export function getWeightStatus({ ageInMonths, gender, value }) {
  if (!value) return null;
  const refs = WHO_GROWTH_REFERENCE.weight[gender?.toLowerCase() || 'male'];
  const ref = findReference(refs, ageInMonths);
  return getStatus(value, ref);
}

export function getHeightStatus({ ageInMonths, gender, value }) {
  if (!value) return null;
  const refs = WHO_GROWTH_REFERENCE.height[gender?.toLowerCase() || 'male'];
  const ref = findReference(refs, ageInMonths);
  return getStatus(value, ref);
}

export function getHeadStatus({ ageInMonths, gender, value }) {
  if (!value) return null;
  const refs = WHO_GROWTH_REFERENCE.head[gender?.toLowerCase() || 'male'];
  const ref = findReference(refs, ageInMonths);
  return getStatus(value, ref);
}

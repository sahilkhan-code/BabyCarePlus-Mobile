import { WHO_GROWTH_REFERENCE } from './whoGrowthReference';

function findReference(ranges, ageInMonths) {
  if (!ranges?.length || ageInMonths == null || ageInMonths > ranges[ranges.length - 1].m) return null;
  let closest = ranges[0];

  for (let r of ranges) {
    if (ageInMonths >= r.m) closest = r;
  }

  return closest;
}

function getStatus(value, ref) {
  if (!ref || value == null) return null;

  if (value < ref.min) {
    return { month: ref.m, label: 'Below range', color: '#EF4444' };
  }

  if (value > ref.max) {
    return { month: ref.m, label: 'Above range', color: '#F59E0B' };
  }

  return { month: ref.m, label: 'In range', color: '#16A34A' };
}

export function getWeightStatus({ ageInMonths, gender, value }) {
  if (!value) return null;
  const refs = WHO_GROWTH_REFERENCE.weight[gender?.toLowerCase()];
  const ref = findReference(refs, ageInMonths);
  return getStatus(value, ref);
}

export function getHeightStatus({ ageInMonths, gender, value }) {
  if (!value) return null;
  const refs = WHO_GROWTH_REFERENCE.height[gender?.toLowerCase()];
  const ref = findReference(refs, ageInMonths);
  return getStatus(value, ref);
}

export function getHeadStatus({ ageInMonths, gender, value }) {
  if (!value) return null;
  const refs = WHO_GROWTH_REFERENCE.head[gender?.toLowerCase()];
  const ref = findReference(refs, ageInMonths);
  return getStatus(value, ref);
}

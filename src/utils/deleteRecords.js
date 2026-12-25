// API failures resolve to a result object. Keep failed rows available for retry.
export async function deleteRecords(ids, remove) {
  const results = await Promise.allSettled(ids.map(async id => remove(id)));
  const removed = [];
  const failed = [];
  results.forEach((result, i) => {
    const res = result.value;
    (res?.success || res?.queued ? removed : failed).push(ids[i]);
  });
  return { removed, failed };
}

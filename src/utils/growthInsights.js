export const getGrowthInsight = (metric, status) => {
  if (!status) {
    return {
      label: 'Unavailable',
      color: '#64748B',
      message: 'No comparison is available for this age and profile.',
    };
  }
  return {
    ...status,
    message: metric + ' compared with the simplified reference for age ' + status.month + ' months.',
  };
};

export const getOverallSummary = records => records?.length
  ? 'Open a record to compare measurements with the available reference ranges. These estimates cannot assess development.'
  : 'Log height and weight to see measurements over time.';

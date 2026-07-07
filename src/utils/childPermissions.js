export const getChildAccessRole = (child) =>
  String(child?.accessRole || 'VIEWER').toUpperCase();

export const isViewerForChild = (child) => getChildAccessRole(child) === 'VIEWER';

export const canEditChildData = (child) => !isViewerForChild(child);

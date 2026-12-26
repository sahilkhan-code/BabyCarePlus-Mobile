export function photoFile(image, prefix) {
  const path = image?.path;
  if (!path) throw new Error('No photo selected');
  return {
    uri: path.startsWith('/') ? 'file://' + path : path,
    type: image.mime || 'image/jpeg',
    name: prefix + '_' + Date.now() + '.jpg',
  };
}

export const profilePhoto = image => photoFile(image, 'profile');

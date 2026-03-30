import ImagePicker from 'react-native-image-crop-picker';

export const pickAndCompressImage = async () => {
  const image = await ImagePicker.openPicker({
    width: 300,
    height: 300,
    cropping: true,
    compressImageQuality: 0.7,
    mediaType: 'photo',
    cropperCircleOverlay: false,
    includeBase64: false,
  });

  return {
    uri: image.path,
    type: image.mime,
    name: `profile_${Date.now()}.jpg`,
  };
};

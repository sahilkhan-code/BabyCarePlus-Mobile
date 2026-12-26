import ImagePicker from 'react-native-image-crop-picker';
import { photoFile } from './profilePhoto';

export async function pickMedicinePhoto() {
  try {
    // Match the server's maximum dimensions without cropping a prescription.
    const image = await ImagePicker.openPicker({
      mediaType: 'photo',
      cropping: false,
      compressImageMaxWidth: 1280,
      compressImageMaxHeight: 1280,
      compressImageQuality: 0.8,
      forceJpg: true,
    });
    if (image.size > 900 * 1024) {
      throw new RangeError('Choose a smaller photo. The upload limit is 900 KB.');
    }
    return photoFile(image, 'medicine');
  } catch (error) {
    if (error.code === 'E_PICKER_CANCELLED') return null;
    throw error;
  }
}

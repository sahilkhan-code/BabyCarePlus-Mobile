import ImagePicker from 'react-native-image-crop-picker';
import { profilePhoto } from './profilePhoto';
import { showAlert } from '../context/AlertContext';

export async function pickProfilePhoto() {
  let cropping = false;
  try {
    // Android's native square cropper cannot read every camera format (e.g. HEIC).
    // Decode first and crop a local JPEG, keeping the uncropped image on the phone.
    const source = await ImagePicker.openPicker({
      mediaType: 'photo', cropping: false, forceJpg: true,
      compressImageMaxWidth: 1280, compressImageMaxHeight: 1280,
      compressImageQuality: 0.92,
    });
    const { uri } = profilePhoto(source);
    cropping = true;
    const image = await ImagePicker.openCropper({
      path: uri, mediaType: 'photo', width: 300, height: 300,
      compressImageQuality: 0.86, forceJpg: true,
    });
    if (!image?.size || image.size > 200 * 1024) {
      throw new RangeError('Choose a different photo. The cropped image must be under 200 KB.');
    }
    return profilePhoto(image);
  } catch (error) {
    if (error?.code !== 'E_PICKER_CANCELLED') {
      const permission = error?.code === 'E_NO_LIBRARY_PERMISSION';
      showAlert({
        title: permission ? 'Photo access denied' : cropping ? 'Cannot crop photo' : 'Cannot open photo',
        message: permission ? 'Allow photo access in Settings and try again.'
          : error instanceof RangeError ? error.message : 'Try a different image saved on this device.',
      });
    }
    return null;
  }
}

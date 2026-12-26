import ImagePicker from 'react-native-image-crop-picker';
import { pickProfilePhoto } from '../src/utils/pickProfilePhoto';
import { showAlert } from '../src/context/AlertContext';
jest.mock('../src/context/AlertContext', () => ({ showAlert: jest.fn() }));

import { profilePhoto } from '../src/utils/profilePhoto';

test.each([
  ['file:///cache/p.jpg', 'file:///cache/p.jpg'],
  ['/cache/p.jpg', 'file:///cache/p.jpg'],
  ['content://media/23', 'content://media/23'],
])('normalizes %s for multipart upload', (path, uri) => {
  expect(profilePhoto({ path }).uri).toBe(uri);
});

test('cropper receives a local JPEG and only the small square is returned', async () => {
  ImagePicker.openPicker.mockResolvedValueOnce({ path: '/cache/decoded.jpg', size: 1400000 });
  ImagePicker.openCropper.mockResolvedValueOnce({ path: '/cache/crop.jpg', size: 27000 });
  expect(await pickProfilePhoto()).toMatchObject({ uri: 'file:///cache/crop.jpg' });
  expect(ImagePicker.openPicker).toHaveBeenCalledWith(expect.objectContaining({
    cropping: false, compressImageMaxWidth: 1280, forceJpg: true,
  }));
  expect(ImagePicker.openCropper).toHaveBeenCalledWith(expect.objectContaining({
    path: 'file:///cache/decoded.jpg', width: 300, height: 300,
  }));
});

test('cancel and crop errors never upload the uncropped image', async () => {
  showAlert.mockClear();
  ImagePicker.openPicker.mockResolvedValue({ path: '/cache/source.jpg' });
  ImagePicker.openCropper.mockRejectedValueOnce({ code: 'E_PICKER_CANCELLED' })
    .mockRejectedValueOnce({ code: 'E_NO_IMAGE_DATA_FOUND' })
    .mockResolvedValueOnce({ path: '/cache/large.jpg', size: 204801 });
  expect(await pickProfilePhoto()).toBeNull();
  expect(showAlert).not.toHaveBeenCalled();
  expect(await pickProfilePhoto()).toBeNull();
  expect(showAlert).toHaveBeenCalledWith(expect.objectContaining({ title: 'Cannot crop photo' }));
  expect(await pickProfilePhoto()).toBeNull();
});

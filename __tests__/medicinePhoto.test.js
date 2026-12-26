import ImagePicker from 'react-native-image-crop-picker';
import { pickMedicinePhoto } from '../src/utils/pickMedicinePhoto';

test('a prescription keeps its aspect ratio and a usable local upload URI', async () => {
  ImagePicker.openPicker.mockResolvedValueOnce({ path: 'file:///cache/photo.jpg', size: 850000, mime: 'image/jpeg' });
  const file = await pickMedicinePhoto();
  expect(ImagePicker.openPicker).toHaveBeenCalledWith(expect.objectContaining({
    compressImageMaxHeight: 1280, compressImageMaxWidth: 1280, cropping: false, mediaType: 'photo',
  }));
  expect(file).toMatchObject({ uri: 'file:///cache/photo.jpg', type: 'image/jpeg' });
  expect(file.name).toMatch(/^medicine_.*[.]jpg$/);
});

test('picker cancellation leaves the current selection intact', async () => {
  ImagePicker.openPicker.mockRejectedValueOnce({ code: 'E_PICKER_CANCELLED' });
  await expect(pickMedicinePhoto()).resolves.toBeNull();
});

test('a file still too large after compression is rejected locally', async () => {
  ImagePicker.openPicker.mockResolvedValueOnce({ path: '/cache/large.jpg', size: 921601 });
  await expect(pickMedicinePhoto()).rejects.toThrow('900 KB');
});

test('a picker error or unreadable file cannot silently clear the attachment', async () => {
  ImagePicker.openPicker.mockRejectedValueOnce(new Error('blocked')).mockResolvedValueOnce({});
  await expect(pickMedicinePhoto()).rejects.toThrow('blocked');
  await expect(pickMedicinePhoto()).rejects.toThrow('No photo selected');
});

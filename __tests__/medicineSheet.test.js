import React from 'react';
import { act, create } from 'react-test-renderer';
import { Text, TouchableOpacity } from 'react-native';
import NativeFormData from 'react-native/Libraries/Network/FormData';
import ImagePicker from 'react-native-image-crop-picker';
import AddMedicineSheet from '../src/components/medicine/AddMedicineSheet';
import medicineApi from '../src/api/medicineApi';

jest.mock('../src/api/medicineApi', () => ({ updateMedicine: jest.fn() }));
jest.mock('../src/context/AlertContext', () => ({ showAlert: jest.fn() }));
jest.mock('../src/components/Common/AppInput', () => 'AppInput');
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');

const course = {
  id: 'course', name: 'Sample', photoUrl: 'https://example.invalid/old',
  dosageAmount: 1, dosageUnit: 'ml', frequency: 1, times: ['10:00'],
  durationDays: 2, reason: 'Other', timeZone: 'Asia/Kolkata',
};

// Node's FormData stringifies native URI descriptors instead of uploading files.
const originalFormData = global.FormData;
beforeAll(() => { global.FormData = NativeFormData; });
afterAll(() => { global.FormData = originalFormData; });

let sheet;
const button = label => sheet.root.findAllByType(TouchableOpacity).find(item =>
  item.findAllByType(Text).some(text => text.props.children === label)
).props.onPress;
const preview = () => sheet.root.findByProps({ accessibilityLabel: 'Prescription photo preview' }).props.source.uri;

beforeEach(async () => {
  jest.clearAllMocks();
  medicineApi.updateMedicine.mockResolvedValue({ success: true });
  await act(async () => {
    sheet = create(<AddMedicineSheet visible childId={12} editingMedicine={course} />);
  });
});
afterEach(async () => { await act(async () => sheet.unmount()); });

test('edits do not echo a signed photo URL or erase the existing photo', async () => {
  expect(preview()).toBe(course.photoUrl);
  await act(async () => button('Update Medicine')());
  const [id, body] = medicineApi.updateMedicine.mock.calls[0];
  expect(id).toBe(course.id);
  expect(body).not.toHaveProperty('photoUrl');
});

test('preview and multipart request use the same local photo, even after cancellation and repeated taps', async () => {
  const path = 'file:///cache/sample.jpg';
  ImagePicker.openPicker.mockResolvedValueOnce({ path, size: 9000 })
    .mockRejectedValueOnce({ code: 'E_PICKER_CANCELLED' });
  await act(async () => button('Change Prescription Photo')());
  await act(async () => button('Change Prescription Photo')());
  expect(preview()).toBe(path);
  const save = button('Update Medicine');
  await act(async () => { await Promise.all([save(), save()]); });
  expect(medicineApi.updateMedicine).toHaveBeenCalledTimes(1);
  const [id, body, opts] = medicineApi.updateMedicine.mock.calls[0];
  expect(id).toBe(course.id);
  expect(opts.multipart).toBe(true);
  expect(body.getAll('photo')).toEqual([expect.objectContaining({ uri: path })]);
});

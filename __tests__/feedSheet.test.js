import React from 'react';
import { act, create } from 'react-test-renderer';
import { NativeModules, Text, TouchableOpacity } from 'react-native';
import { FeedRunningProvider } from '../src/context/FeedRunningContext';
import API from '../src/api';

jest.mock('react-native-encrypted-storage', () => ({}));
jest.mock('../src/context/AuthContext', () => ({
  AuthContext: require('react').createContext({ activeChild: { id: 9 } }),
}));
jest.mock('../src/api', () => ({ feeding: { manualAdd: jest.fn() } }));
jest.mock('../src/components/Common/AppInput', () => 'AppInput');
jest.mock('../src/components/Common/SwipeableSheet', () => 'SwipeableSheet');
jest.mock('../src/context/AlertContext', () => ({ showAlert: jest.fn() }));
jest.mock('@react-native-community/slider', () => 'Slider');
NativeModules.FeedingModule = {
  getCurrentTimer: jest.fn().mockResolvedValue({ running: false }),
  start: jest.fn(), stop: jest.fn(), switchSide: jest.fn(),
};
const FeedSheet = require('../src/components/Common/FeedSheet').default;

let sheet;
const close = jest.fn();
const save = jest.fn();
const button = label => sheet.root.findAllByType(TouchableOpacity).find(item =>
  item.findAllByType(Text).some(text => text.props.children === label)
).props.onPress;
const amount = () => sheet.root.findByProps({ placeholder: 'Enter ml' }).props;

beforeEach(async () => {
  jest.clearAllMocks();
  API.feeding.manualAdd.mockResolvedValue({ success: true });
  await act(async () => {
    sheet = create(
      <FeedRunningProvider>
        <FeedSheet visible onClose={close} onSave={save} />
      </FeedRunningProvider>
    );
  });
});
afterEach(async () => { await act(async () => sheet.unmount()); });

test('two quick saves submit the displayed bottle amount only once', async () => {
  await act(async () => button('Bottle')());
  await act(async () => amount().onChangeText('105'));
  await act(async () => sheet.root.findByType('Slider').props.onValueChange(120));
  expect(amount().value).toBe('120');
  const submit = button('Save Feed');
  await act(async () => { await Promise.all([submit(), submit()]); });
  expect(API.feeding.manualAdd).toHaveBeenCalledTimes(1);
  expect(API.feeding.manualAdd).toHaveBeenCalledWith(expect.objectContaining({ amountMl: 120 }));
  expect(close).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenCalledTimes(1);
});

test('validation and failed requests allow retry without dropping the amount', async () => {
  await act(async () => button('Bottle')());
  await act(async () => button('Save Feed')());
  expect(API.feeding.manualAdd).not.toHaveBeenCalled();
  await act(async () => amount().onChangeText('105'));
  API.feeding.manualAdd.mockResolvedValueOnce({ success: false });
  await act(async () => button('Save Feed')());
  expect(close).not.toHaveBeenCalled();
  expect(amount().value).toBe('105');
  await act(async () => button('Save Feed')());
  expect(close).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenCalledTimes(1);
});

test('two quick saves queue one offline solid feed', async () => {
  await act(async () => button('Other Food')());
  await act(async () => sheet.root.findByProps({
    placeholder: 'Custom food (e.g. Khichdi)',
  }).props.onChangeText('Test'));
  API.feeding.manualAdd.mockResolvedValueOnce({ success: false, queued: true });
  const submit = button('Save Feed');
  await act(async () => { await Promise.all([submit(), submit()]); });
  expect(API.feeding.manualAdd).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledTimes(1);
  expect(save).not.toHaveBeenCalled();
});

test('reopening nursing on the right preserves the first 20 seconds on the left', async () => {
  const native = NativeModules.FeedingModule;
  const snapshot = { running: true, sessionId: 7, paused: false, side: 'RIGHT', left: 20, right: 90, seconds: 110 };
  API.feeding.start = jest.fn().mockResolvedValue({ success: true, data: { data: { id: 7 } } });
  API.feeding.stop = jest.fn().mockResolvedValue({ success: true });
  native.getCurrentTimer.mockResolvedValueOnce({ running: false })
    .mockResolvedValue({ ...snapshot, side: 'LEFT', seconds: 20, right: 0 });
  await act(async () => button('Start Nursing')());
  expect(native.start).toHaveBeenCalledWith(7, 0, 'LEFT');
  native.switchSide.mockResolvedValue({ ...snapshot, right: 0, seconds: 20 });
  await act(async () => button('RIGHT')());
  const render = visible => (
    <FeedRunningProvider>
      <FeedSheet visible={visible} onClose={close} onSave={save} />
    </FeedRunningProvider>
  );
  await act(async () => sheet.update(render(false)));
  native.getCurrentTimer.mockResolvedValue(snapshot);
  await act(async () => sheet.update(render(true)));
  const times = sheet.root.findAllByType(Text).map(node => node.props.children);
  expect(times).toEqual(expect.arrayContaining(['00:20', '01:30', '01:50']));
  await act(async () => button('Save Feed')());
  expect(API.feeding.stop).toHaveBeenCalledWith(expect.objectContaining({
    sessionId: 7, durationSec: 110, note: 'Nursing split - Left: 00:20, Right: 01:30', sideEnded: 'RIGHT',
  }));
});

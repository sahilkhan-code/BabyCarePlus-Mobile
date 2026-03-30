import { Platform } from 'react-native';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';

/**
 * Unified date-time picker
 * Android -> native dialog API (no crash)
 * iOS     -> component picker
 */
export function openDateTimePicker({
  value,
  onChange,
  onIOSOpen,
}) {
  if (Platform.OS === 'android') {
    DateTimePickerAndroid.open({
      value,
      mode: 'datetime',
      is24Hour: false,
      onChange,
    });
  } else {
    onIOSOpen(); 
  }
}

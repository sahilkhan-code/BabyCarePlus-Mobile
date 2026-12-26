import { Alert } from 'react-native';
import { formatMedicineTime, getStatusLabel } from './medicineTimeUtils';

// An intentional early log is allowed. Never silently apply it to a future slot.
export function confirmEarlyDose(dose, status, medicineName, childName) {
  if (!status || status === dose.status) return true;
  const scheduled = new Date(dose.scheduledAt).getTime();
  if (!dose.scheduledAt || !Number.isFinite(scheduled)) {
    Alert.alert('Check dose time', 'Refresh the schedule before updating this dose.');
    return false;
  }
  if (scheduled <= Date.now()) return true;
  const when = formatMedicineTime(dose.scheduledAt, 'D MMM YYYY, h:mm A');
  const action = 'Mark ' + getStatusLabel(status).toLowerCase();
  return new Promise(resolve => {
    const cancel = () => resolve(false);
    Alert.alert(
      'This dose is scheduled for later',
      (medicineName || 'Medicine') + ' for ' + (childName || 'this child') + '\n' + when +
        '\n\n' + (status === 'TAKEN'
          ? 'This records the dose as given now and stops its scheduled reminder.'
          : 'This changes the status before the scheduled time.'),
      [
        { text: 'Cancel', style: 'cancel', onPress: cancel },
        { text: action, onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: cancel },
    );
  });
}

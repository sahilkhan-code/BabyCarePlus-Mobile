import ReactNativeBiometrics from 'react-native-biometrics';

const rnBiometrics = new ReactNativeBiometrics();

export const isBiometricAvailable = async () => {
  const { available } = await rnBiometrics.isSensorAvailable();
  return available;
};

export const authenticateBiometric = async () => {
  const result = await rnBiometrics.simplePrompt({
    promptMessage: 'Confirm your identity',
    cancelButtonText: 'Use PIN',
  });

  return result.success === true;
};

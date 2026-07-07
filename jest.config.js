module.exports = {
  preset: 'react-native',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|@reduxjs|react-redux|redux|immer|react-native-gesture-handler|react-native-reanimated|react-native-vector-icons)/)',
  ],
};

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import AppButton from './AppButton';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { recordError } from '../../services/crashService';

export default class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    recordError(error, {
      area: 'react_error_boundary',
      componentStack: info?.componentStack ? 'present' : 'absent',
    });
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.message}>Please try again. If this continues, restart the app.</Text>
          <AppButton title="Try Again" onPress={this.handleRetry} addStyle={styles.button} />
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundF5F7,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: fonts.size.font20,
    fontFamily: fonts.type.semiBold,
    color: colors.black34,
    marginBottom: 8,
  },
  message: {
    textAlign: 'center',
    fontSize: fonts.size.font14,
    color: colors.grey71,
    marginBottom: 20,
  },
  button: {
    width: 180,
  },
});

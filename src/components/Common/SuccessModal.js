import { View, Text, Modal, StyleSheet, Image } from 'react-native';
import { wp, hp } from './HeightWidthRation';
import images from '../../utils/images';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';

const SuccessModal = ({
  visible,
  title,
  addStyle = {},
  onClose
}) => {
  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.container, addStyle]}>
          <Image source={images.successTick} resizeMode='contain' style={styles.warningImg} />
          <Text style={styles.title}>
            {title}
          </Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: wp(280),
    backgroundColor: colors.whiteFF,
    borderRadius: hp(10),
    padding: wp(20),
    alignItems: 'center',
    height: hp(110),
    justifyContent: 'space-between',
  },
  title: {
    fontSize: fonts.size.font16,
    fontFamily: fonts.type.semiBold,
    textAlign: 'center',
    color: colors.slate900,
  },
  warningImg: {
    height: hp(40),
    width: wp(40),
  }
});

export default SuccessModal;

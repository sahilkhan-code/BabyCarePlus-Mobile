import { StyleSheet } from 'react-native';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { hp, wp } from '../../components/Common/HeightWidthRation';

export default StyleSheet.create({
  container: {
    flex: 1,
    padding: wp(16),
    backgroundColor: colors.whiteFF,
  },
  greeting: {
    fontSize: fonts.size.font22,
    fontFamily: fonts.type.bold,
    marginBottom: hp(12),
    color: colors.black,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: hp(16),
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: fonts.size.font18,
    fontFamily: fonts.type.semiBold,
    marginVertical: hp(12),
  },
  placeholder: {
    color: colors.grey69,
    marginTop: hp(8),
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font14,
  },
});

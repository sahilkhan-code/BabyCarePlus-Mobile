import { StyleSheet } from 'react-native';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { hp, wp } from '../../components/Common/HeightWidthRation';

export default StyleSheet.create({
    card: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: wp(12),
        marginBottom: hp(12),
        alignItems: 'center',

        // Premium Soft Shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.04,
        shadowRadius: 10,
        elevation: 3,

        borderWidth: 1,
        borderColor: '#F1F5F9',
    },

    iconBox: {
        width: wp(48),
        height: wp(48),
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: wp(14),
    },

    content: {
        flex: 1,
    },

    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: hp(2),
    },

    title: {
        fontSize: fonts.size.font15,
        fontFamily: fonts.type.bold,
        color: '#1E293B',
    },

    time: {
        fontSize: fonts.size.font11,
        color: '#94A3B8',
        fontFamily: fonts.type.medium,
    },

    bottomRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },

    subtitle: {
        fontSize: fonts.size.font13,
        color: colors.blueTheme,
        fontFamily: fonts.type.bold,
        marginRight: wp(8),
    },

    note: {
        fontSize: fonts.size.font12,
        color: '#64748B',
        fontFamily: fonts.type.medium,
        marginTop: hp(2),
    },

    actionDots: {
        marginLeft: wp(8),
    },

    activityImage: {
        width: wp(28),
        height: wp(28),
    },

    // Color configurations for different activities
    feedBg: { backgroundColor: '#EEF2FF' },
    feedSolidBg: { backgroundColor: '#ECFDF5' },
    sleepBg: { backgroundColor: '#F5F3FF' },
    diaperBg: { backgroundColor: '#FFFBEB' },

    feedColor: { color: '#3B82F6' },
    sleepColor: { color: '#8B5CF6' },
    diaperColor: { color: '#F59E0B' },
});

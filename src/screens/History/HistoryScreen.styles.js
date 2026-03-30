import { StyleSheet } from 'react-native';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { hp, wp } from '../../components/Common/HeightWidthRation';

export default StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.whiteFF,
        padding: wp(16)
    },
    disclaimerBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.indigo50,
        paddingVertical: hp(8),
        paddingHorizontal: wp(16),
        borderRadius: 12,
        marginTop: hp(10),
        borderWidth: 1,
        borderColor: '#E0E7FF',
    },
    disclaimerText: {
        fontSize: fonts.size.font11,
        fontFamily: fonts.type.medium,
        color: colors.slate600,
        marginLeft: wp(8),
    },

    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: hp(16),
    },

    header: {
        fontSize: fonts.size.font22,
        fontFamily: fonts.type.bold,
        color: colors.slate900,
    },

    rightActions: {
        flexDirection: 'row',
        alignItems: 'center',
    },

    filterBtn: {
        width: wp(45),
        height: hp(40),
        borderRadius: 12,
        backgroundColor: colors.indigo50,
        justifyContent: 'center',
        alignItems: 'center',
        // marginRight: wp(10),
    },

    tabContainer: {
        flexDirection: 'row',
        // backgroundColor: colors.slate200,
        backgroundColor: colors.slate100,
        borderRadius: 16,
        padding: wp(4),
        alignSelf: 'center',
        marginVertical: hp(20)
    },

    tabPill: {
        minWidth: wp(80),
        height: hp(38),
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: wp(12),
    },

    tabPillActive: {
        backgroundColor: colors.blueTheme,
        // Soft shadow for active tab
        shadowColor: colors.blueTheme,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 4,
    },

    tabText: {
        fontSize: fonts.size.font13,
        fontFamily: fonts.type.medium,
        color: colors.slate500,
    },

    tabTextActive: {
        color: colors.whiteFF,
        fontFamily: fonts.type.bold,
    },

    subTabRow: {
        flexDirection: 'row',
        backgroundColor: colors.whiteFF,
        borderRadius: 14,
        padding: wp(3),
        marginBottom: hp(16),
        alignSelf: 'flex-end',
        borderWidth: 1,
        borderColor: colors.slate100,

        shadowColor: colors.black,
        shadowOpacity: 0.04,
        shadowRadius: 10,
        elevation: 2,
    },

    subTab: {
        minWidth: wp(90),
        height: hp(32),
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },

    subTabActive: {
        backgroundColor: colors.indigo50,
    },

    subTabText: {
        fontSize: fonts.size.font11,
        fontFamily: fonts.type.medium,
        color: colors.slate600,
    },

    subTabTextActive: {
        color: colors.blueTheme,
        fontFamily: fonts.type.bold,
    },

    chartSection: {
        paddingHorizontal: wp(3),
        marginBottom: hp(16),
    },
    chartHeader: {
        marginBottom: hp(8),
    },

    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.slate50,
        paddingVertical: hp(10),
        paddingHorizontal: wp(16),
        marginTop: hp(24),
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: colors.slate100,
    },

    sectionDate: {
        fontSize: fonts.size.font14,
        fontFamily: fonts.type.bold,
        color: colors.slate700,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },

    timeGroupLabel: {
        fontSize: fonts.size.font11,
        color: colors.slate400,
        fontFamily: fonts.type.bold,
        textTransform: 'uppercase',
        letterSpacing: 0.8,
        marginTop: hp(16),
        marginBottom: hp(8),
        paddingHorizontal: wp(16),
    },

    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: hp(80),
        paddingHorizontal: wp(40),
    },

    emptyEmoji: {
        fontSize: fonts.size.font34,
        marginBottom: hp(16),
    },

    emptyTitle: {
        fontSize: fonts.size.font18,
        fontFamily: fonts.type.bold,
        color: colors.slate800,
        marginBottom: hp(6),
    },

    emptySub: {
        fontSize: fonts.size.font14,
        color: colors.slate500,
        textAlign: 'center',
        lineHeight: 20,
    },

    filterBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.4)',
        justifyContent: 'flex-end',
    },

    filterSheet: {
        backgroundColor: colors.whiteFF,
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        padding: wp(20),
        paddingBottom: hp(40),
    },

    dragBar: {
        width: 40,
        height: 5,
        backgroundColor: colors.slate200,
        borderRadius: 5,
        alignSelf: 'center',
        marginBottom: hp(20),
    },

    filterTitle: {
        fontSize: fonts.size.font18,
        fontFamily: fonts.type.bold,
        color: colors.slate900,
        marginBottom: hp(20),
        textAlign: 'center',
    },

    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.4)',
        justifyContent: 'center',
        padding: wp(20),
    },

    modal: {
        backgroundColor: colors.whiteFF,
        borderRadius: 24,
        padding: wp(20),
        shadowColor: colors.black,
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 10,
    },

    modalTitle: {
        fontSize: fonts.size.font18,
        fontFamily: fonts.type.bold,
        color: colors.slate900,
        marginBottom: hp(16),
    },

    input: {
        backgroundColor: colors.slate50,
        borderWidth: 1,
        borderColor: colors.slate200,
        borderRadius: 14,
        padding: wp(14),
        marginBottom: hp(14),
        fontFamily: fonts.type.medium,
        color: colors.slate900,
    },
    editRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    editHalf: {
        flex: 1,
    },
    editHalfSpacer: {
        marginRight: wp(10),
    },

    modalFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: hp(40),
    },

    cancelBtn: {
        flex: 1,
        marginRight: wp(12),
        height: hp(48),
        justifyContent: 'center',
        alignItems: 'center',
    },

    cancelText: {
        fontSize: fonts.size.font14,
        color: colors.redCancel,
        fontFamily: fonts.type.bold,
    },

    saveBtn: {
        flex: 2,
        height: hp(48),
        backgroundColor: colors.blueTheme,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: colors.blueTheme,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 6,
    },

    saveText: {
        fontSize: fonts.size.font14,
        color: colors.whiteFF,
        fontFamily: fonts.type.bold,
    },
    statRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: hp(12),
    },
    statBtn: {
        paddingHorizontal: wp(12),
        paddingVertical: hp(6),
        borderRadius: 8,
        marginRight: wp(8),
        backgroundColor: colors.slate50,
        borderWidth: 1,
        borderColor: colors.slate100,
    },
    statBtnActive: {
        backgroundColor: colors.indigo50,
        borderColor: '#E0E7FF',
    },
    statBtnText: {
        fontSize: fonts.size.font10,
        fontFamily: fonts.type.bold,
        color: colors.slate400,
    },
    statBtnTextActive: {
        color: colors.blueTheme,
    },
    noDataChart: {
        height: hp(150),
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.whiteFF,
        borderRadius: 20,
        borderStyle: 'dashed',
        borderWidth: 1,
        borderColor: colors.slate300,
    },
    noDataText: {
        color: colors.slate400,
        fontFamily: fonts.type.medium,
    },
});

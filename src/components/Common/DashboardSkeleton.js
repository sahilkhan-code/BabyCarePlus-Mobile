import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import Skeleton from './Skeleton';
import { hp, wp } from './HeightWidthRation';

const DashboardSkeleton = () => {
    return (
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
            {/* Greeting Skeleton */}
            <View style={styles.greetingContainer}>
                <Skeleton width={wp(150)} height={hp(28)} style={{ marginBottom: hp(8) }} />
                <Skeleton width={wp(200)} height={hp(16)} />
            </View>

            {/* Profile Section Skeleton */}
            <View style={styles.profileSection}>
                <View style={styles.profileCard}>
                    <Skeleton width={wp(120)} height={hp(24)} style={{ alignSelf: 'center', marginBottom: hp(20) }} />
                    <View style={styles.infoRow}>
                        <View style={styles.infoBox}>
                            <Skeleton width={wp(40)} height={hp(14)} style={{ marginBottom: hp(4) }} />
                            <Skeleton width={wp(60)} height={hp(18)} />
                        </View>
                        <View style={styles.infoBox}>
                            <Skeleton width={wp(40)} height={hp(14)} style={{ marginBottom: hp(4) }} />
                            <Skeleton width={wp(60)} height={hp(18)} />
                        </View>
                    </View>
                    <View style={styles.statusBox}>
                        <Skeleton width={'100%'} height={hp(40)} borderRadius={12} />
                    </View>
                </View>
                {/* Profile Image Skeleton Overlay */}
                <View style={styles.profileImgPlaceholder}>
                    <Skeleton width={wp(160)} height={wp(160)} borderRadius={80} />
                </View>
            </View>

            {/* Daily Summary Skeleton */}
            <View style={styles.summaryCard}>
                <View style={styles.summaryHeader}>
                    <Skeleton width={wp(44)} height={wp(44)} borderRadius={22} style={{ marginRight: wp(12) }} />
                    <View>
                        <Skeleton width={wp(100)} height={hp(18)} style={{ marginBottom: hp(4) }} />
                        <Skeleton width={wp(80)} height={hp(14)} />
                    </View>
                </View>
                <Skeleton width={'100%'} height={hp(40)} style={{ marginTop: hp(12) }} />
            </View>

            {/* Quick Stats Skeleton */}
            <View style={styles.quickStatsRow}>
                {[1, 2, 3].map((_, i) => (
                    <View key={i} style={styles.quickStatItem}>
                        <Skeleton width={wp(44)} height={wp(44)} borderRadius={12} style={{ marginBottom: hp(8) }} />
                        <Skeleton width={wp(40)} height={hp(14)} style={{ marginBottom: hp(4) }} />
                        <Skeleton width={wp(30)} height={hp(18)} />
                    </View>
                ))}
            </View>

            {/* Stat Cards Skeleton */}
            <View style={styles.statsRow}>
                {[1, 2, 3].map((_, i) => (
                    <View key={i} style={styles.statCard}>
                        <Skeleton width={wp(80)} height={hp(14)} style={{ marginBottom: hp(8) }} />
                        <Skeleton width={wp(60)} height={hp(18)} />
                    </View>
                ))}
            </View>

            {/* Recent Activity Skeleton */}
            <View style={styles.recentSection}>
                <Skeleton width={wp(120)} height={hp(22)} style={{ marginBottom: hp(16) }} />
                {[1, 2, 3].map((_, i) => (
                    <View key={i} style={styles.activityCard}>
                        <Skeleton width={wp(44)} height={wp(44)} borderRadius={12} style={{ marginRight: wp(12) }} />
                        <View style={{ flex: 1 }}>
                            <Skeleton width={wp(100)} height={hp(16)} style={{ marginBottom: hp(4) }} />
                            <Skeleton width={wp(60)} height={hp(12)} />
                        </View>
                    </View>
                ))}
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        padding: hp(16),
    },
    greetingContainer: {
        marginBottom: hp(12),
    },
    profileSection: {
        marginTop: hp(20),
        marginBottom: hp(25),
        alignItems: 'center',
        position: 'relative',
    },
    profileCard: {
        backgroundColor: '#fff',
        borderRadius: 28,
        paddingTop: hp(80),
        paddingBottom: hp(22),
        paddingHorizontal: wp(22),
        marginTop: hp(60),
        width: '100%',
        elevation: 4,
    },
    profileImgPlaceholder: {
        position: 'absolute',
        top: -wp(30),
        width: wp(170),
        height: wp(170),
        borderRadius: 85,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 999,
        borderWidth: 5,
        borderColor: '#F5F7FA',
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: hp(20),
    },
    infoBox: {
        alignItems: 'center',
    },
    statusBox: {
        marginTop: hp(10),
    },
    summaryCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: hp(16),
        marginBottom: hp(16),
        elevation: 4,
    },
    summaryHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    quickStatsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: hp(16),
        marginBottom: hp(16),
        elevation: 4,
    },
    quickStatItem: {
        alignItems: 'center',
        flex: 1,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: hp(16),
    },
    statCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: hp(12),
        width: '31%',
        elevation: 4,
    },
    recentSection: {
        marginTop: hp(10),
    },
    activityCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: hp(12),
        marginBottom: hp(12),
        elevation: 3,
    },
});

export default DashboardSkeleton;

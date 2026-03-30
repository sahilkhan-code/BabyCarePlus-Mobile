import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import Skeleton from './Skeleton';
import { hp, wp } from './HeightWidthRation';

const GrowthSkeleton = () => {
    return (
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
            {/* Header Skeleton */}
            <View style={styles.header}>
                <Skeleton width={wp(150)} height={hp(24)} style={{ marginBottom: hp(8) }} />
                <Skeleton width={wp(100)} height={hp(16)} />
            </View>

            {/* Chart Skeleton */}
            <View style={styles.chartContainer}>
                <Skeleton width={'100%'} height={hp(200)} borderRadius={16} />
            </View>

            {/* Unit Toggle Skeleton */}
            <Skeleton width={wp(100)} height={hp(30)} borderRadius={20} style={{ alignSelf: 'flex-end', marginVertical: hp(15) }} />

            {/* Record Cards Skeleton */}
            {[1, 2, 3].map((_, i) => (
                <View key={i} style={styles.card}>
                    <Skeleton width={wp(100)} height={hp(14)} style={{ marginBottom: hp(12) }} />
                    <View style={styles.metricRow}>
                        <View style={styles.metric}>
                            <Skeleton width={wp(40)} height={hp(12)} style={{ marginBottom: hp(4) }} />
                            <Skeleton width={wp(50)} height={hp(18)} />
                        </View>
                        <View style={styles.metric}>
                            <Skeleton width={wp(40)} height={hp(12)} style={{ marginBottom: hp(4) }} />
                            <Skeleton width={wp(50)} height={hp(18)} />
                        </View>
                        <View style={styles.metric}>
                            <Skeleton width={wp(40)} height={hp(12)} style={{ marginBottom: hp(4) }} />
                            <Skeleton width={wp(50)} height={hp(18)} />
                        </View>
                    </View>
                    <Skeleton width={wp(80)} height={hp(14)} style={{ alignSelf: 'center', marginTop: hp(12) }} />
                </View>
            ))}
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        padding: hp(14),
    },
    header: {
        marginBottom: hp(20),
    },
    chartContainer: {
        marginBottom: hp(10),
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 14,
        marginBottom: hp(12),
        elevation: 3,
    },
    metricRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    metric: {
        alignItems: 'center',
        flex: 1,
    },
});

export default GrowthSkeleton;

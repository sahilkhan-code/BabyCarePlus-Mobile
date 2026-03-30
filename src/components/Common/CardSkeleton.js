import React from 'react';
import { View, StyleSheet } from 'react-native';
import Skeleton from './Skeleton';
import { hp, wp } from './HeightWidthRation';

const CardSkeleton = ({ style }) => {
    return (
        <View style={[styles.card, style]}>
            <View style={styles.header}>
                <Skeleton width={wp(100)} height={hp(16)} borderRadius={4} />
                <Skeleton width={wp(60)} height={hp(16)} borderRadius={4} />
            </View>
            <View style={styles.body}>
                <Skeleton width={'100%'} height={hp(14)} borderRadius={4} style={{ marginBottom: hp(8) }} />
                <Skeleton width={'80%'} height={hp(14)} borderRadius={4} />
            </View>
            <View style={styles.footer}>
                <Skeleton width={wp(80)} height={hp(20)} borderRadius={10} style={{ alignSelf: 'flex-end' }} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: hp(14),
        marginBottom: hp(12),
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: hp(12),
    },
    body: {
        marginBottom: hp(12),
    },
    footer: {
        marginTop: hp(4),
    },
});

export default CardSkeleton;

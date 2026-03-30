import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import colors from '../../theme/colors';

const Skeleton = ({ width, height, borderRadius = 4, style }) => {
    const shimmerAnimatedValue = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const shimmerAnimation = Animated.loop(
            Animated.timing(shimmerAnimatedValue, {
                toValue: 1,
                duration: 1500,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        );
        shimmerAnimation.start();
        return () => shimmerAnimation.stop();
    }, [shimmerAnimatedValue]);

    const animationWidth = typeof width === 'number' ? width : 400; // Use 400 as a fallback for percentage widths

    const translateX = shimmerAnimatedValue.interpolate({
        inputRange: [0, 1],
        outputRange: [-animationWidth, animationWidth],
    });

    return (
        <View
            style={[
                styles.skeleton,
                { width, height, borderRadius },
                style,
            ]}
        >
            <Animated.View
                style={[
                    StyleSheet.absoluteFill,
                    {
                        transform: [{ translateX }],
                    },
                ]}
            >
                <View style={styles.shimmerGradient} />
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    skeleton: {
        backgroundColor: colors.greyD1 || '#E1E9EE',
        overflow: 'hidden',
    },
    shimmerGradient: {
        flex: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        width: '100%',
        shadowColor: '#fff',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
    },
});

export default Skeleton;

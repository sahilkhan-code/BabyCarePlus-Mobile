import React, { useEffect, useState } from 'react';
import {
    View,
    StyleSheet,
    Modal,
    Dimensions,
    TouchableWithoutFeedback,
} from 'react-native';
import { hp, wp } from './HeightWidthRation';
import colors from '../../theme/colors';
import {
    GestureDetector,
    Gesture,
} from 'react-native-gesture-handler';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
    runOnJS,
    withTiming,
    interpolate,
    Extrapolate,
} from 'react-native-reanimated';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const SwipeableSheet = ({
    visible,
    onClose,
    children,
}) => {
    const [showModal, setShowModal] = useState(visible);
    const translateY = useSharedValue(SCREEN_HEIGHT);
    const context = useSharedValue({ y: 0 });

    // Use withTiming for closer consistency with standard modals 
    // but with a slight spring for that "Apple" bounce feel
    useEffect(() => {
        if (visible) {
            setShowModal(true);
            // Small delay to ensure modal has mounted before animating
            translateY.value = SCREEN_HEIGHT;
            translateY.value = withSpring(0, {
                damping: 20,
                stiffness: 150,
                mass: 0.8,
            });
        } else {
            translateY.value = withTiming(SCREEN_HEIGHT, { duration: 250 }, (finished) => {
                if (finished) {
                    runOnJS(setShowModal)(false);
                }
            });
        }
    }, [translateY, visible]);

    const handleClose = () => {
        translateY.value = withTiming(SCREEN_HEIGHT, { duration: 200 }, () => {
            runOnJS(onClose)();
            runOnJS(setShowModal)(false);
        });
    };

    const gesture = Gesture.Pan()
        .onStart(() => {
            context.value = { y: translateY.value };
        })
        .onUpdate((event) => {
            // Resistance when pulling up
            if (event.translationY < 0) {
                translateY.value = -Math.pow(Math.abs(event.translationY), 0.7);
            } else {
                translateY.value = context.value.y + event.translationY;
            }
        })
        .onEnd((event) => {
            if (translateY.value > SCREEN_HEIGHT * 0.2 || event.velocityY > 500) {
                runOnJS(handleClose)();
            } else {
                translateY.value = withSpring(0, {
                    damping: 20,
                    stiffness: 150,
                });
            }
        });

    const animatedStyle = useAnimatedStyle(() => {
        return {
            transform: [{ translateY: translateY.value }],
        };
    });

    const backdropStyle = useAnimatedStyle(() => {
        const opacity = interpolate(
            translateY.value,
            [0, SCREEN_HEIGHT * 0.5],
            [1, 0],
            Extrapolate.CLAMP
        );
        return {
            opacity,
        };
    });

    if (!showModal) return null;

    return (
        <Modal
            visible={showModal}
            transparent
            animationType="none"
            onRequestClose={onClose}
        >
            <View style={styles.container}>
                <TouchableWithoutFeedback onPress={onClose}>
                    <Animated.View style={[styles.backdrop, backdropStyle]} />
                </TouchableWithoutFeedback>

                <GestureDetector gesture={gesture}>
                    <Animated.View style={[styles.sheet, animatedStyle]}>
                        <View style={styles.dragHandleContainer}>
                            <View style={styles.dragHandle} />
                        </View>
                        {children}
                    </Animated.View>
                </GestureDetector>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
    },
    sheet: {
        backgroundColor: colors.whiteFF,
        borderTopLeftRadius: hp(28),
        borderTopRightRadius: hp(28),
        paddingBottom: hp(40),
        maxHeight: SCREEN_HEIGHT * 0.9,
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: hp(-4) },
        shadowOpacity: 0.1,
        shadowRadius: hp(10),
        elevation: 20,
    },
    dragHandleContainer: {
        width: '100%',
        alignItems: 'center',
        paddingVertical: hp(14),
    },
    dragHandle: {
        width: wp(36),
        height: hp(5),
        backgroundColor: colors.slate200,
        borderRadius: hp(10),
    },
});

export default SwipeableSheet;

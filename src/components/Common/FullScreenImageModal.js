import React, { useEffect } from 'react';
import {
    Dimensions,
    Modal,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
    withTiming,
    runOnJS,
} from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { wp } from './HeightWidthRation';

const { width, height } = Dimensions.get('window');

const MIN_SCALE = 1;
const MAX_SCALE = 5;

export default function FullScreenImageModal({ visible, onClose, imageUri }) {
    // Reanimated shared values for entrance animation
    const backdropOpacity = useSharedValue(0);
    const entranceScale = useSharedValue(0.85);

    // Reanimated shared values for zoom/pan
    const scale = useSharedValue(1);
    const savedScale = useSharedValue(1);
    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);
    const savedTranslateX = useSharedValue(0);
    const savedTranslateY = useSharedValue(0);
    const isZoomed = useSharedValue(false);

    useEffect(() => {
        if (visible) {
            scale.value = 1;
            savedScale.value = 1;
            translateX.value = 0;
            translateY.value = 0;
            savedTranslateX.value = 0;
            savedTranslateY.value = 0;
            isZoomed.value = false;

            backdropOpacity.value = withTiming(1, { duration: 200 });
            entranceScale.value = withSpring(1, { friction: 8, tension: 40 });
        } else {
            backdropOpacity.value = 0;
            entranceScale.value = 0.85;
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible]);

    const backdropAnimatedStyle = useAnimatedStyle(() => ({
        opacity: backdropOpacity.value,
        transform: [{ scale: entranceScale.value }],
    }));

    const pinchGesture = Gesture.Pinch()
        .onStart(() => {
            savedScale.value = scale.value;
        })
        .onUpdate((e) => {
            const newScale = Math.min(Math.max(savedScale.value * e.scale, MIN_SCALE), MAX_SCALE);
            scale.value = newScale;
            isZoomed.value = newScale > 1.05;
        })
        .onEnd(() => {
            if (scale.value < 1.05) {
                scale.value = withSpring(1);
                savedScale.value = 1;
                translateX.value = withSpring(0);
                translateY.value = withSpring(0);
                savedTranslateX.value = 0;
                savedTranslateY.value = 0;
                isZoomed.value = false;
            } else {
                savedScale.value = scale.value;
            }
        });

    const panGesture = Gesture.Pan()
        .minPointers(1)
        .maxPointers(2)
        .onStart(() => {
            savedTranslateX.value = translateX.value;
            savedTranslateY.value = translateY.value;
        })
        .onUpdate((e) => {
            if (isZoomed.value) {
                translateX.value = savedTranslateX.value + e.translationX;
                translateY.value = savedTranslateY.value + e.translationY;
            }
        })
        .onEnd(() => {
            savedTranslateX.value = translateX.value;
            savedTranslateY.value = translateY.value;
        });

    const doubleTapGesture = Gesture.Tap()
        .numberOfTaps(2)
        .onEnd(() => {
            if (isZoomed.value) {
                scale.value = withSpring(1);
                savedScale.value = 1;
                translateX.value = withSpring(0);
                translateY.value = withSpring(0);
                savedTranslateX.value = 0;
                savedTranslateY.value = 0;
                isZoomed.value = false;
            } else {
                scale.value = withSpring(3);
                savedScale.value = 3;
                isZoomed.value = true;
            }
        });

    const singleTapGesture = Gesture.Tap()
        .numberOfTaps(1)
        .onEnd(() => {
            runOnJS(onClose)();
        });

    const composedGesture = Gesture.Race(
        Gesture.Simultaneous(pinchGesture, panGesture),
        doubleTapGesture,
        singleTapGesture,
    );

    const imageAnimatedStyle = useAnimatedStyle(() => ({
        transform: [
            { translateX: translateX.value },
            { translateY: translateY.value },
            { scale: scale.value },
        ],
    }));

    if (!imageUri) return null;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={onClose}
            statusBarTranslucent
        >
            <GestureHandlerRootView style={styles.backdrop}>
                <Animated.View
                    style={[
                        StyleSheet.absoluteFill,
                        { backgroundColor: 'rgba(0,0,0,0.92)' },
                        backdropAnimatedStyle,
                    ]}
                >
                    <GestureDetector gesture={composedGesture}>
                        <Animated.View style={styles.gestureContainer}>
                            <Animated.Image
                                source={{ uri: imageUri }}
                                style={[styles.image, imageAnimatedStyle]}
                                resizeMode="contain"
                            />
                        </Animated.View>
                    </GestureDetector>

                    <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                        <Icon name="close-circle" size={wp(28)} color="#FFFFFF" />
                    </TouchableOpacity>
                </Animated.View>
            </GestureHandlerRootView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
    },
    gestureContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    image: {
        width: width * 0.95,
        height: height * 0.85,
    },
    closeBtn: {
        position: 'absolute',
        top: 50,
        right: wp(16),
        zIndex: 10,
        padding: wp(4),
    },
});
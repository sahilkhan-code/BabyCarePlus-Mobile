import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    Animated,
    PanResponder,
    StyleSheet,
    Text,
    View,
    useWindowDimensions,
} from 'react-native';

const FAB_SIZE = 65;
const MARGIN = 20;
const DEFAULT_TOP_INSET = 110;
const DEFAULT_BOTTOM_INSET = 110;
const MIN_BOTTOM_GUARD = 140;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const DraggableFAB = ({
    onPress,
    topInset = DEFAULT_TOP_INSET,
    bottomInset = DEFAULT_BOTTOM_INSET,
    backgroundColor = '#6C63FF',
    textColor = '#fff',
}) => {
    const { width: windowWidth, height: windowHeight } = useWindowDimensions();
    const [layoutSize, setLayoutSize] = useState({ width: 0, height: 0 });

    const containerWidth = layoutSize.width || windowWidth;
    const containerHeight = layoutSize.height || windowHeight;

    const pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
    const currentPosition = useRef({ x: 0, y: 0 });
    const startPosition = useRef({ x: 0, y: 0 });
    const TAP_THRESHOLD = 5;
    const safeBottomInset = Math.max(bottomInset, MIN_BOTTOM_GUARD);

    const bounds = useMemo(() => {
        const minX = MARGIN;
        const maxX = Math.max(MARGIN, containerWidth - FAB_SIZE - MARGIN);
        const minY = topInset;
        const maxY = Math.max(topInset, containerHeight - safeBottomInset - FAB_SIZE);
        return { minX, maxX, minY, maxY };
    }, [containerWidth, containerHeight, topInset, safeBottomInset]);

    useEffect(() => {
        const isUnset = currentPosition.current.x === 0 && currentPosition.current.y === 0;
        const nextPosition = isUnset
            ? { x: bounds.maxX, y: bounds.maxY }
            : {
                x: clamp(currentPosition.current.x, bounds.minX, bounds.maxX),
                y: clamp(currentPosition.current.y, bounds.minY, bounds.maxY),
            };

        currentPosition.current = nextPosition;
        pan.setValue(nextPosition);
    }, [bounds, pan]);

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,

            onPanResponderGrant: () => {
                startPosition.current = { ...currentPosition.current };
            },

            onPanResponderMove: (_, gestureState) => {
                const nextX = clamp(
                    startPosition.current.x + gestureState.dx,
                    bounds.minX,
                    bounds.maxX
                );
                const nextY = clamp(
                    startPosition.current.y + gestureState.dy,
                    bounds.minY,
                    bounds.maxY
                );

                currentPosition.current = { x: nextX, y: nextY };
                pan.setValue(currentPosition.current);
            },

            onPanResponderRelease: (_, gestureState) => {
                const moved =
                    Math.abs(gestureState.dx) > TAP_THRESHOLD ||
                    Math.abs(gestureState.dy) > TAP_THRESHOLD;

                if (!moved) {
                    onPress && onPress();
                }
            },
        })
    ).current;

    return (
        <View
            pointerEvents="box-none"
            style={StyleSheet.absoluteFill}
            onLayout={(e) => {
                const { width, height } = e.nativeEvent.layout;
                setLayoutSize({ width, height });
            }}
        >
            <Animated.View
                {...panResponder.panHandlers}
                style={[
                    styles.fab,
                    { backgroundColor },
                    {
                        left: pan.x,
                        top: pan.y,
                    },
                ]}
            >
                <Text style={[styles.plus, { color: textColor }]}>+</Text>
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    fab: {
        position: 'absolute',
        width: FAB_SIZE,
        height: FAB_SIZE,
        borderRadius: FAB_SIZE / 2,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 9999,
        elevation: 20,
    },
    plus: {
        fontSize: 30,
        color: '#fff',
        fontWeight: 'bold',
    },
});

export default DraggableFAB;

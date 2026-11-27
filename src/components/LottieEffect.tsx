import LottieView, { AnimationObject } from 'lottie-react-native';
import React, { useEffect } from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Colors } from '../theme/theme';

interface LottieEffectProps {
  source: AnimationObject;
  loop?: boolean;
  autoPlay?: boolean;
  style?: StyleProp<ViewStyle>;
  pointerEvents?: 'none' | 'auto';
}

/**
 * Renders bundled Lottie vector animations via lottie-react-native on iOS/Android,
 * with a lightweight Reanimated burst ring fallback on Web.
 */
export function LottieEffect({
  source,
  loop = false,
  autoPlay = true,
  style,
  pointerEvents = 'none',
}: LottieEffectProps) {
  const scale = useSharedValue(0.4);
  const opacity = useSharedValue(0.95);

  useEffect(() => {
    if (Platform.OS === 'web') {
      scale.value = loop
        ? withRepeat(withSequence(withTiming(1.15, { duration: 700 }), withTiming(0.85, { duration: 700 })), -1)
        : withTiming(1.2, { duration: 650 });
      opacity.value = loop
        ? 0.85
        : withTiming(0, { duration: 650 });
    }
  }, [loop, opacity, scale]);

  const webStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  if (Platform.OS === 'web') {
    return (
      <View pointerEvents={pointerEvents} style={[styles.webContainer, style]}>
        <Animated.View style={[styles.webRing, webStyle]} />
      </View>
    );
  }

  return (
    <View pointerEvents={pointerEvents} style={style}>
      <LottieView
        source={source}
        autoPlay={autoPlay}
        loop={loop}
        style={StyleSheet.absoluteFill}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  webContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  webRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: Colors.amber,
    backgroundColor: 'rgba(212, 154, 42, 0.14)',
  },
});

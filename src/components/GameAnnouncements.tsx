import React from 'react';
import { StyleSheet, Text, View, ViewProps } from 'react-native';
import Animated, {
  Easing,
  EntryAnimationsValues,
  EntryExitAnimationFunction,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Colors, Fonts, Radii, Shadows, textFix } from '../theme/theme';

export interface GameAnnouncementItem {
  id: number;
  title: string;
  subtitle: string;
  accent: string;
}

type AnnouncementsItemProps = {
  children: React.ReactNode;
  duration?: number;
  scale?: number;
  y?: number;
  onDone?: () => void;
};

type GameAnnouncementsProps = ViewProps & {
  data: GameAnnouncementItem[];
  onDismiss: (id: number) => void;
};

/**
 * Adapted from AnimateReactNative ("Announcements - Reanimated Custom Layout Animation"):
 * https://www.animatereactnative.com/post/announcements-react-native-reanimated-custom-layout-animation
 * Keeps the original worklet sequence choreography while themed for 502 Card Arena.
 */
function AnnouncementItem({
  children,
  duration = 1650,
  scale = 1,
  y = 0,
  onDone,
}: AnnouncementsItemProps) {
  const customEntering = (targetValues: EntryAnimationsValues) => {
    'worklet';
    const initialY = y;
    const enterExitDuration = 280;
    const makeAnimation = (
      first: number,
      second: number,
      third: number,
      callback?: () => void
    ) =>
      withSequence(
        withTiming(first, {
          duration: enterExitDuration,
          easing: Easing.out(Easing.ease),
        }),
        withTiming(second, { duration, easing: Easing.linear }),
        withTiming(
          third,
          {
            duration: enterExitDuration,
            easing: Easing.out(Easing.ease),
          },
          (finished) => {
            if (finished && callback) {
              callback();
            }
          }
        )
      );

    return {
      initialValues: {
        opacity: 0,
        transform: [
          { translateX: 0 },
          { translateY: initialY + 32 },
          { rotate: '0.785rad' },
          { scale: 0 },
        ],
      },
      animations: {
        opacity: withTiming(1, { duration: enterExitDuration }),
        transform: [
          {
            translateX: makeAnimation(
              -targetValues.targetWidth - 14,
              -targetValues.windowWidth * 0.72,
              -targetValues.windowWidth - targetValues.targetWidth,
              () => {
                'worklet';
                if (onDone) {
                  scheduleOnRN(onDone);
                }
              }
            ),
          },
          {
            translateY: withTiming(initialY, {
              duration: enterExitDuration,
              easing: Easing.out(Easing.ease),
            }),
          },
          {
            rotate: withTiming('0rad', {
              duration: enterExitDuration,
              easing: Easing.out(Easing.ease),
            }),
          },
          {
            scale: makeAnimation(scale, scale, 0),
          },
        ],
      },
    };
  };

  return (
    <Animated.View
      entering={customEntering as unknown as EntryExitAnimationFunction}
      style={styles.floatingItem}
    >
      {children}
    </Animated.View>
  );
}

export function GameAnnouncements({
  data,
  onDismiss,
  style,
  ...rest
}: GameAnnouncementsProps) {
  return (
    <View pointerEvents="none" style={[styles.container, style]} {...rest}>
      {data.map((item, idx) => (
        <AnnouncementItem
          key={`announce-${item.id}`}
          y={(idx % 2 === 0 ? -1 : 1) * 10}
          onDone={() => onDismiss(item.id)}
        >
          <View style={styles.pillOuter}>
            <View style={[styles.accentTag, { backgroundColor: item.accent }]}>
              <Text style={styles.titleText}>{item.title}</Text>
            </View>
            <Text style={styles.subtitleText}>{item.subtitle}</Text>
          </View>
        </AnnouncementItem>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 52,
    left: 0,
    right: 0,
    height: 76,
    justifyContent: 'center',
    overflow: 'hidden',
    zIndex: 30,
  },
  floatingItem: {
    position: 'absolute',
    left: '100%',
  },
  pillOuter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    padding: 4,
    paddingRight: 12,
    ...Shadows.card,
  },
  accentTag: {
    paddingHorizontal: 10,
    height: 24,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: {
    fontFamily: Fonts.extraBold,
    fontSize: 11,
    color: Colors.white,
    letterSpacing: 0.4,
    ...textFix,
  },
  subtitleText: {
    fontFamily: Fonts.bold,
    fontSize: 11.5,
    color: Colors.ink,
    ...textFix,
  },
});

import * as Haptics from 'expo-haptics';
import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  WigglySpringConfig,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { isAceOfSpades, isSevenOfHearts, SUIT_SYMBOLS } from '../engine/deck';
import { Card } from '../engine/types';
import { Colors, Fonts, Radii, Shadows, textFix } from '../theme/theme';

export type CardSize = 'xs' | 'sm' | 'md' | 'lg';

interface PlayingCardProps {
  card?: Card;
  faceDown?: boolean;
  size?: CardSize;
  playable?: boolean;
  dimmed?: boolean;
  badgeCount?: number;
  onPress?: () => void;
  onInvalidPress?: () => void;
  animateEntrance?: boolean;
}

const SIZE_DIMENSIONS: Record<
  CardSize,
  {
    width: number;
    height: number;
    cornerRank: number;
    cornerSuit: number;
    centerSuit: number;
    radius: number;
    pad: number;
  }
> = {
  xs: { width: 44, height: 62, cornerRank: 11, cornerSuit: 10, centerSuit: 19, radius: 8, pad: 4 },
  sm: { width: 56, height: 80, cornerRank: 13, cornerSuit: 11, centerSuit: 24, radius: 10, pad: 5 },
  md: { width: 76, height: 108, cornerRank: 15, cornerSuit: 12, centerSuit: 32, radius: 12, pad: 6 },
  lg: { width: 94, height: 134, cornerRank: 18, cornerSuit: 14, centerSuit: 40, radius: 15, pad: 7 },
};

function getSpecialMeta(card: Card): {
  label: string;
  bg: string;
  color: string;
  frameTint: string;
} | null {
  if (isSevenOfHearts(card)) {
    return {
      label: 'WIN',
      bg: Colors.terracotta,
      color: Colors.white,
      frameTint: 'rgba(201, 69, 54, 0.25)',
    };
  }
  if (isAceOfSpades(card)) {
    return {
      label: '+5',
      bg: Colors.indigo,
      color: Colors.white,
      frameTint: 'rgba(30, 46, 87, 0.22)',
    };
  }
  if (card.rank === '2') {
    return {
      label: '+2',
      bg: Colors.terracottaLight,
      color: Colors.terracotta,
      frameTint: 'rgba(201, 69, 54, 0.16)',
    };
  }
  if (card.rank === '8') {
    return {
      label: 'SKIP',
      bg: Colors.indigoLight,
      color: Colors.indigo,
      frameTint: 'rgba(30, 46, 87, 0.16)',
    };
  }
  if (card.rank === 'J') {
    return {
      label: 'WILD',
      bg: Colors.amberLight,
      color: '#8D5F06',
      frameTint: 'rgba(201, 144, 36, 0.25)',
    };
  }
  return null;
}

/**
 * Crisp, mathematically aligned playing card using absolute corner indices,
 * centered suit watermark, optional integrated deck counter, and Reanimated physics.
 */
export function PlayingCard({
  card,
  faceDown = false,
  size = 'md',
  playable = false,
  dimmed = false,
  badgeCount,
  onPress,
  onInvalidPress,
  animateEntrance = false,
}: PlayingCardProps) {
  const dims = SIZE_DIMENSIONS[size];
  const translateY = useSharedValue(0);
  const translateX = useSharedValue(0);
  const scale = useSharedValue(animateEntrance ? 0.84 : 1);
  const pressed = useSharedValue(0);

  useEffect(() => {
    translateY.value = withSpring(playable ? -13 : 0, {
      mass: 1,
      damping: 16,
      stiffness: 260,
    });
  }, [playable, translateY]);

  useEffect(() => {
    if (animateEntrance) {
      scale.value = 0.84;
      scale.value = withSpring(1, WigglySpringConfig);
    }
  }, [animateEntrance, card?.id, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value },
      { scale: scale.value * interpolate(pressed.value, [0, 1], [1, 0.94]) },
    ],
  }));

  const triggerShake = () => {
    translateX.value = withSequence(
      withTiming(-6, { duration: 42 }),
      withTiming(6, { duration: 42 }),
      withTiming(-4, { duration: 42 }),
      withTiming(4, { duration: 42 }),
      withTiming(0, { duration: 42 })
    );
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }
    onInvalidPress?.();
  };

  const handlePress = () => {
    if (!onPress && !onInvalidPress) return;
    if (onPress && (playable || faceDown)) {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
      onPress();
    } else {
      triggerShake();
    }
  };

  if (faceDown || !card) {
    return (
      <Pressable
        onPress={onPress ? handlePress : undefined}
        onPressIn={() => {
          if (onPress) pressed.value = withSpring(1, WigglySpringConfig);
        }}
        onPressOut={() => {
          pressed.value = withSpring(0, WigglySpringConfig);
        }}
        disabled={!onPress}
      >
        <Animated.View
          style={[
            styles.cardBase,
            styles.cardBackOuter,
            {
              width: dims.width,
              height: dims.height,
              borderRadius: dims.radius,
              borderColor: playable ? Colors.amber : Colors.borderStrong,
              borderWidth: playable ? 2.5 : 1.2,
            },
            playable ? Shadows.raised : Shadows.card,
            animatedStyle,
          ]}
        >
          <View style={[styles.cardBackPanel, { borderRadius: dims.radius - 3 }]}>
            <View style={[styles.cardBackGoldFrame, { borderRadius: dims.radius - 6 }]}>
              <View style={styles.cardBackDiamond} />
              {size !== 'xs' && <Text style={styles.cardBackLabel}>502</Text>}
            </View>
          </View>

          {typeof badgeCount === 'number' && (
            <View style={styles.deckBadge}>
              <Text style={styles.deckBadgeText}>{badgeCount}</Text>
            </View>
          )}
        </Animated.View>
      </Pressable>
    );
  }

  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  const suitColor = isRed ? Colors.terracotta : Colors.ink;
  const suitSymbol = SUIT_SYMBOLS[card.suit];
  const specialMeta = size === 'md' || size === 'lg' ? getSpecialMeta(card) : null;

  return (
    <Pressable
      onPress={onPress || onInvalidPress ? handlePress : undefined}
      onPressIn={() => {
        if (onPress || onInvalidPress) {
          pressed.value = withSpring(1, WigglySpringConfig);
        }
      }}
      onPressOut={() => {
        pressed.value = withSpring(0, WigglySpringConfig);
      }}
      disabled={!onPress && !onInvalidPress}
      accessibilityRole="button"
      accessibilityLabel={`${card.rank} of ${card.suit}${playable ? ', playable' : ''}`}
    >
      <Animated.View
        style={[
          styles.cardBase,
          {
            width: dims.width,
            height: dims.height,
            borderRadius: dims.radius,
            borderColor: playable ? Colors.amber : Colors.borderStrong,
            borderWidth: playable ? 2.5 : 1.2,
            opacity: dimmed ? 0.52 : 1,
          },
          playable ? Shadows.raised : Shadows.card,
          animatedStyle,
        ]}
      >
        {/* Subtle inner accent ring on special cards */}
        {specialMeta && (
          <View
            pointerEvents="none"
            style={[
              styles.innerFrame,
              {
                borderRadius: dims.radius - 3,
                borderColor: specialMeta.frameTint,
              },
            ]}
          />
        )}

        {/* Top-left rank & suit index */}
        <View style={[styles.cornerTopLeft, { top: dims.pad, left: dims.pad }]}>
          <Text
            style={[
              styles.rankText,
              {
                fontSize: dims.cornerRank,
                lineHeight: dims.cornerRank + 1,
                color: suitColor,
              },
            ]}
          >
            {card.rank}
          </Text>
          <Text
            style={[
              styles.suitSmall,
              {
                fontSize: dims.cornerSuit,
                lineHeight: dims.cornerSuit + 1,
                color: suitColor,
              },
            ]}
          >
            {suitSymbol}
          </Text>
        </View>

        {/* Top-right micro-seal for special cards */}
        {specialMeta && (
          <View
            style={[
              styles.specialSeal,
              { top: dims.pad + 1, right: dims.pad, backgroundColor: specialMeta.bg },
            ]}
          >
            <Text style={[styles.specialSealText, { color: specialMeta.color }]}>
              {specialMeta.label}
            </Text>
          </View>
        )}

        {/* Mathematically centered suit watermark */}
        <View pointerEvents="none" style={styles.centerOverlay}>
          <Text
            style={[
              styles.centerSuit,
              { fontSize: dims.centerSuit, lineHeight: dims.centerSuit + 4, color: suitColor },
            ]}
          >
            {suitSymbol}
          </Text>
        </View>

        {/* Bottom-right mirrored corner index */}
        {(size === 'md' || size === 'lg') && (
          <View style={[styles.cornerBottomRight, { bottom: dims.pad, right: dims.pad }]}>
            <Text
              style={[
                styles.rankText,
                {
                  fontSize: dims.cornerRank - 1,
                  lineHeight: dims.cornerRank,
                  color: suitColor,
                },
              ]}
            >
              {card.rank}
            </Text>
            <Text
              style={[
                styles.suitSmall,
                {
                  fontSize: dims.cornerSuit - 1,
                  lineHeight: dims.cornerSuit,
                  color: suitColor,
                },
              ]}
            >
              {suitSymbol}
            </Text>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cardBase: {
    backgroundColor: Colors.surface,
    position: 'relative',
    overflow: 'visible',
  },
  innerFrame: {
    position: 'absolute',
    top: 3,
    right: 3,
    bottom: 3,
    left: 3,
    borderWidth: 1.5,
  },
  cardBackOuter: {
    backgroundColor: Colors.surface,
    padding: 4,
  },
  cardBackPanel: {
    flex: 1,
    backgroundColor: Colors.indigo,
    padding: 4,
  },
  cardBackGoldFrame: {
    flex: 1,
    borderWidth: 1.2,
    borderColor: 'rgba(212, 162, 68, 0.55)',
    backgroundColor: Colors.indigoDark,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  cardBackDiamond: {
    width: 12,
    height: 12,
    backgroundColor: Colors.terracotta,
    borderWidth: 1.5,
    borderColor: Colors.goldTrim,
    transform: [{ rotate: '45deg' }],
    borderRadius: 2,
  },
  cardBackLabel: {
    fontFamily: Fonts.display,
    color: Colors.surfaceWarm,
    fontSize: 10,
    letterSpacing: 1,
    ...textFix,
  },
  deckBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.terracotta,
    borderWidth: 2,
    borderColor: Colors.tableMatTop,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    ...Shadows.soft,
  },
  deckBadgeText: {
    fontFamily: Fonts.extraBold,
    color: Colors.white,
    fontSize: 11,
    ...textFix,
  },
  cornerTopLeft: {
    position: 'absolute',
    alignItems: 'center',
  },
  cornerBottomRight: {
    position: 'absolute',
    alignItems: 'center',
    transform: [{ rotate: '180deg' }],
  },
  rankText: {
    fontFamily: Fonts.display,
    textAlign: 'center',
    ...textFix,
  },
  suitSmall: {
    textAlign: 'center',
    ...textFix,
  },
  specialSeal: {
    position: 'absolute',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  specialSealText: {
    fontFamily: Fonts.extraBold,
    fontSize: 8.5,
    letterSpacing: 0.4,
    ...textFix,
  },
  centerOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerSuit: {
    textAlign: 'center',
    ...textFix,
  },
});

import { Stagger } from '@animatereactnative/stagger';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  WigglySpringConfig,
  withSpring,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PlayingCard } from '../components/PlayingCard';
import { isFirebaseConfigured } from '../config/firebase';
import { MatchConfig } from '../engine/rules';
import { Card, GameMode } from '../engine/types';
import { Colors, Fonts, Radii, Shadows, textFix } from '../theme/theme';

interface HomeScreenProps {
  onStartMatch: (config: MatchConfig) => void;
  onOpenHistory: () => void;
}

const DEFAULT_PASS_NAMES = ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5', 'Player 6'];

const HERO_CARDS: { card: Card; rotate: string; offsetY: number }[] = [
  { card: { id: 'hero-7h', rank: '7', suit: 'hearts' }, rotate: '-13deg', offsetY: 6 },
  { card: { id: 'hero-as', rank: 'A', suit: 'spades' }, rotate: '0deg', offsetY: -4 },
  { card: { id: 'hero-jd', rank: 'J', suit: 'diamonds' }, rotate: '13deg', offsetY: 6 },
];

const AI_OPTIONS = [1, 2, 3, 4, 5];
const PASS_OPTIONS = [2, 3, 4, 5, 6];

/**
 * Home & Match Setup Screen featuring a fanned playing-card showcase and clean setup pills.
 */
export function HomeScreen({ onStartMatch, onOpenHistory }: HomeScreenProps) {
  const [mode, setMode] = useState<GameMode>('vs_ai');
  const [soloName, setSoloName] = useState('Player 1');
  const [aiCount, setAiCount] = useState(2);
  const [passPlayerCount, setPassPlayerCount] = useState(2);
  const [passNames, setPassNames] = useState<string[]>(DEFAULT_PASS_NAMES);

  const pressed = useSharedValue(0);
  const ctaAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(pressed.value, [0, 1], [1, 0.96]) }],
  }));

  const handlePassNameChange = (index: number, text: string) => {
    setPassNames((prev) => prev.map((item, idx) => (idx === index ? text : item)));
  };

  const handleLaunch = () => {
    if (mode === 'vs_ai') {
      onStartMatch({
        mode: 'vs_ai',
        playerNames: [soloName.trim() || 'Player 1'],
        aiCount,
      });
      return;
    }

    onStartMatch({
      mode: 'pass_and_play',
      playerNames: passNames
        .slice(0, passPlayerCount)
        .map((name, idx) => name.trim() || `Player ${idx + 1}`),
    });
  };

  const firebaseLive = isFirebaseConfigured();

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Stagger stagger={65} duration={420} style={styles.staggerGroup}>
            <View key="hero">
              {/* Editorial Card Showcase Header */}
              <LinearGradient
                colors={[Colors.indigo, Colors.indigoDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroCard}
              >
                <View style={styles.fanRow}>
                  {HERO_CARDS.map((item, idx) => (
                    <View
                      key={item.card.id}
                      style={[
                        styles.fanSlot,
                        {
                          transform: [
                            { rotate: item.rotate },
                            { translateY: item.offsetY },
                          ],
                          marginHorizontal: -10,
                          zIndex: idx === 1 ? 3 : 1,
                        },
                      ]}
                    >
                      <PlayingCard card={item.card} size="sm" />
                    </View>
                  ))}
                </View>

                <Text style={styles.heroNumber}>502</Text>
                <Text style={styles.heroEyebrow}>CARD ARENA</Text>
                <Text style={styles.heroSubtitle}>
                  Play wilds, dodge stacked penalties, and stay under 502 points.
                </Text>
              </LinearGradient>
            </View>

            <View key="panel">
              {/* Match Setup Panel */}
              <View style={styles.panel}>
                <Text style={styles.sectionLabel}>GAME MODE</Text>
                <View style={styles.segmentWrap}>
                  <Pressable
                    onPress={() => setMode('vs_ai')}
                    style={[styles.segmentBtn, mode === 'vs_ai' && styles.segmentBtnActive]}
                  >
                    <Ionicons
                      name="hardware-chip-outline"
                      size={16}
                      color={mode === 'vs_ai' ? Colors.white : Colors.inkMuted}
                    />
                    <Text style={[styles.segmentText, mode === 'vs_ai' && styles.segmentTextActive]}>
                      Play vs AI
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setMode('pass_and_play')}
                    style={[styles.segmentBtn, mode === 'pass_and_play' && styles.segmentBtnActive]}
                  >
                    <Ionicons
                      name="people-outline"
                      size={16}
                      color={mode === 'pass_and_play' ? Colors.white : Colors.inkMuted}
                    />
                    <Text
                      style={[
                        styles.segmentText,
                        mode === 'pass_and_play' && styles.segmentTextActive,
                      ]}
                    >
                      Pass & Play
                    </Text>
                  </Pressable>
                </View>

                {mode === 'vs_ai' ? (
                  <View style={styles.formSection}>
                    <View style={styles.fieldGroup}>
                      <Text style={styles.fieldLabel}>Your Name</Text>
                      <TextInput
                        value={soloName}
                        onChangeText={setSoloName}
                        placeholder="Enter your name"
                        placeholderTextColor={Colors.inkSoft}
                        maxLength={18}
                        style={styles.input}
                      />
                    </View>

                    <View style={styles.fieldGroup}>
                      <View style={styles.labelRow}>
                        <Text style={styles.fieldLabel}>AI Opponents</Text>
                        <Text style={styles.fieldHint}>{aiCount + 1} players total</Text>
                      </View>
                      <View style={styles.pillRow}>
                        {AI_OPTIONS.map((num) => {
                          const active = aiCount === num;
                          return (
                            <Pressable
                              key={num}
                              onPress={() => setAiCount(num)}
                              style={[styles.countPill, active && styles.countPillActive]}
                            >
                              <Text style={[styles.countPillText, active && styles.countPillTextActive]}>
                                {num}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  </View>
                ) : (
                  <View style={styles.formSection}>
                    <View style={styles.fieldGroup}>
                      <View style={styles.labelRow}>
                        <Text style={styles.fieldLabel}>Players</Text>
                        <Text style={styles.fieldHint}>On one device</Text>
                      </View>
                      <View style={styles.pillRow}>
                        {PASS_OPTIONS.map((num) => {
                          const active = passPlayerCount === num;
                          return (
                            <Pressable
                              key={num}
                              onPress={() => setPassPlayerCount(num)}
                              style={[styles.countPill, active && styles.countPillActive]}
                            >
                              <Text style={[styles.countPillText, active && styles.countPillTextActive]}>
                                {num}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>

                    <View style={styles.namesList}>
                      {Array.from({ length: passPlayerCount }).map((_, idx) => (
                        <View key={idx} style={styles.passNameRow}>
                          <View style={styles.seatNumBadge}>
                            <Text style={styles.seatNumText}>P{idx + 1}</Text>
                          </View>
                          <TextInput
                            value={passNames[idx]}
                            onChangeText={(text) => handlePassNameChange(idx, text)}
                            placeholder={`Player ${idx + 1}`}
                            placeholderTextColor={Colors.inkSoft}
                            maxLength={18}
                            style={[styles.input, styles.flex]}
                          />
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            </View>

            <View key="cta">
              {/* Primary CTA */}
              <Animated.View style={ctaAnimStyle}>
                <Pressable
                  onPress={handleLaunch}
                  onPressIn={() => {
                    pressed.value = withSpring(1, WigglySpringConfig);
                  }}
                  onPressOut={() => {
                    pressed.value = withSpring(0, WigglySpringConfig);
                  }}
                  style={styles.startBtn}
                >
                  <Ionicons name="play" size={18} color={Colors.white} />
                  <Text style={styles.startBtnText}>Deal Cards</Text>
                </Pressable>
              </Animated.View>
            </View>

            <View key="history">
              <Pressable onPress={onOpenHistory} style={styles.historyBtn}>
                <View style={styles.historyLeft}>
                  <View style={styles.historyIconBox}>
                    <Ionicons name="trophy-outline" size={18} color={Colors.indigo} />
                  </View>
                  <View style={styles.historyTextCol}>
                    <Text style={styles.historyTitle}>Match Score History</Text>
                    <View style={styles.cloudRow}>
                      <View
                        style={[
                          styles.statusDot,
                          { backgroundColor: firebaseLive ? Colors.sage : Colors.amber },
                        ]}
                      />
                      <Text style={styles.historySub}>
                        {firebaseLive
                          ? 'Synced with Firebase Firestore'
                          : 'Local storage active'}
                      </Text>
                    </View>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.inkMuted} />
              </Pressable>
            </View>
          </Stagger>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 34,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
  },
  staggerGroup: {
    gap: 15,
  },
  heroCard: {
    borderRadius: Radii.xxl,
    paddingTop: 22,
    paddingBottom: 22,
    paddingHorizontal: 22,
    alignItems: 'center',
    ...Shadows.raised,
  },
  fanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    paddingTop: 6,
  },
  fanSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroNumber: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 48,
    lineHeight: 52,
    color: Colors.white,
    letterSpacing: 1.5,
    ...textFix,
  },
  heroEyebrow: {
    fontFamily: Fonts.extraBold,
    fontSize: 12,
    color: Colors.amberLight,
    letterSpacing: 3.2,
    marginTop: 2,
    marginBottom: 8,
    ...textFix,
  },
  heroSubtitle: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: 'rgba(255, 253, 249, 0.78)',
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 290,
  },
  panel: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 18,
    gap: 14,
    ...Shadows.soft,
  },
  sectionLabel: {
    fontFamily: Fonts.extraBold,
    fontSize: 11,
    color: Colors.inkMuted,
    letterSpacing: 1,
    ...textFix,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radii.md,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 42,
    borderRadius: Radii.sm + 2,
  },
  segmentBtnActive: {
    backgroundColor: Colors.indigo,
    ...Shadows.soft,
  },
  segmentText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.inkMuted,
    ...textFix,
  },
  segmentTextActive: {
    color: Colors.white,
  },
  formSection: {
    gap: 14,
  },
  fieldGroup: {
    gap: 7,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.ink,
    ...textFix,
  },
  fieldHint: {
    fontFamily: Fonts.semi,
    fontSize: 11.5,
    color: Colors.inkMuted,
    ...textFix,
  },
  input: {
    backgroundColor: Colors.bg,
    borderWidth: 1.2,
    borderColor: Colors.borderStrong,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    height: 46,
    fontFamily: Fonts.semi,
    fontSize: 14,
    color: Colors.ink,
    ...textFix,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  countPill: {
    flex: 1,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: Colors.bg,
    borderWidth: 1.2,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPillActive: {
    backgroundColor: Colors.indigo,
    borderColor: Colors.indigo,
  },
  countPillText: {
    fontFamily: Fonts.extraBold,
    fontSize: 14,
    color: Colors.ink,
    ...textFix,
  },
  countPillTextActive: {
    color: Colors.white,
  },
  namesList: {
    gap: 8,
  },
  passNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  seatNumBadge: {
    width: 36,
    height: 46,
    borderRadius: Radii.md,
    backgroundColor: Colors.terracottaLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatNumText: {
    fontFamily: Fonts.extraBold,
    fontSize: 12,
    color: Colors.terracotta,
    ...textFix,
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: Colors.terracotta,
    borderRadius: Radii.lg,
    height: 54,
    ...Shadows.raised,
  },
  startBtnText: {
    fontFamily: Fonts.extraBold,
    fontSize: 16,
    color: Colors.white,
    letterSpacing: 0.3,
    ...textFix,
  },
  historyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 13,
    ...Shadows.soft,
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  historyIconBox: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    backgroundColor: Colors.indigoLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyTextCol: {
    flex: 1,
    gap: 2,
  },
  historyTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 14,
    color: Colors.ink,
    ...textFix,
  },
  cloudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  historySub: {
    fontFamily: Fonts.medium,
    fontSize: 11.5,
    color: Colors.inkMuted,
    ...textFix,
  },
});

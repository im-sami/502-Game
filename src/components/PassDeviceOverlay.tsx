import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { ELIMINATION_LIMIT } from '../engine/rules';
import { Player } from '../engine/types';
import { Colors, Fonts, Radii, Shadows, textFix } from '../theme/theme';

interface PassDeviceOverlayProps {
  visible: boolean;
  player: Player;
  roundNumber: number;
  lastActionText: string;
  onReveal: () => void;
}

/**
 * Privacy hand-off screen for Local Pass & Play mode so players do not see each other's cards.
 */
export function PassDeviceOverlay({
  visible,
  player,
  roundNumber,
  lastActionText,
  onReveal,
}: PassDeviceOverlayProps) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="eye-off-outline" size={28} color={Colors.indigo} />
          </View>
          <Text style={styles.roundTag}>ROUND {roundNumber} · PASS & PLAY</Text>
          <Text style={styles.title}>Pass Device To</Text>
          <Text style={styles.playerName}>{player.name}</Text>
          <Text style={styles.scoreLine}>
            {player.totalScore} / {ELIMINATION_LIMIT} pts · {player.hand.length} card
            {player.hand.length === 1 ? '' : 's'}
          </Text>

          {!!lastActionText && (
            <View style={styles.eventBox}>
              <Text style={styles.eventText}>{lastActionText}</Text>
            </View>
          )}

          <Pressable onPress={onReveal} style={styles.revealBtn}>
            <Ionicons name="hand-left-outline" size={18} color={Colors.white} />
            <Text style={styles.revealText}>Reveal My Hand</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 26, 41, 0.94)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.bg,
    borderRadius: Radii.xl,
    padding: 24,
    alignItems: 'center',
    ...Shadows.card,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.indigoLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  roundTag: {
    fontFamily: Fonts.extraBold,
    fontSize: 10,
    color: Colors.inkMuted,
    letterSpacing: 1,
    marginBottom: 6,
    ...textFix,
  },
  title: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.inkMuted,
  },
  playerName: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 28,
    color: Colors.indigo,
    marginTop: 2,
    marginBottom: 6,
    textAlign: 'center',
    ...textFix,
  },
  scoreLine: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.ink,
    marginBottom: 14,
  },
  eventBox: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 11,
    marginBottom: 18,
  },
  eventText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.inkMuted,
    textAlign: 'center',
    lineHeight: 17,
  },
  revealBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.indigo,
    height: 50,
    borderRadius: Radii.md,
  },
  revealText: {
    fontFamily: Fonts.extraBold,
    color: Colors.white,
    fontSize: 15,
    ...textFix,
  },
});

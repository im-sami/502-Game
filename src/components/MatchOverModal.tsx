import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GameState } from '../engine/types';
import { Colors, Fonts, Radii, Shadows, textFix } from '../theme/theme';
import { LottieEffect } from './LottieEffect';

const confettiAnim = require('../../assets/animations/trophy-confetti.json');

interface MatchOverModalProps {
  visible: boolean;
  gameState: GameState;
  saveStatus: 'saving' | 'cloud' | 'local';
  onPlayAgain: () => void;
  onViewHistory: () => void;
  onMainMenu: () => void;
}

/**
 * Celebrates the overall 502 match winner and offers replay or history navigation.
 */
export function MatchOverModal({
  visible,
  gameState,
  saveStatus,
  onPlayAgain,
  onViewHistory,
  onMainMenu,
}: MatchOverModalProps) {
  const winner = gameState.players.find((p) => p.id === gameState.matchWinnerId);
  if (!winner) return null;

  const ranked = [...gameState.players].sort((a, b) => {
    if (a.id === winner.id) return -1;
    if (b.id === winner.id) return 1;
    if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
    if ((a.eliminatedInRound ?? 999) !== (b.eliminatedInRound ?? 999)) {
      return (b.eliminatedInRound ?? 999) - (a.eliminatedInRound ?? 999);
    }
    return a.totalScore - b.totalScore;
  });

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <LottieEffect source={confettiAnim} loop style={styles.lottie} />
          <View style={styles.crownPill}>
            <Ionicons name="trophy" size={12} color="#8D5F06" />
            <Text style={styles.crownText}>MATCH CHAMPION</Text>
          </View>
          <Text style={styles.winnerName}>{winner.name}</Text>
          <Text style={styles.subtitle}>
            Won in {gameState.roundNumber} round{gameState.roundNumber === 1 ? '' : 's'} ·{' '}
            {winner.totalScore} pts
          </Text>

          {gameState.matchTieBreakUsed && (
            <Text style={styles.tieNote}>
              All remaining players crossed 502 — lowest total score wins.
            </Text>
          )}

          <View style={styles.savePill}>
            <Ionicons
              name={saveStatus === 'cloud' ? 'cloud-done-outline' : 'save-outline'}
              size={13}
              color={saveStatus === 'cloud' ? Colors.sage : Colors.indigo}
            />
            <Text style={styles.saveText}>
              {saveStatus === 'saving'
                ? 'Saving match result...'
                : saveStatus === 'cloud'
                ? 'Saved to Firebase Firestore'
                : 'Saved to Local History'}
            </Text>
          </View>

          <ScrollView style={styles.standingsScroll} contentContainerStyle={styles.standings}>
            {ranked.map((player, index) => (
              <View
                key={player.id}
                style={[styles.rankRow, index === 0 && styles.rankRowWinner]}
              >
                <Text style={styles.rankIndex}>#{index + 1}</Text>
                <Text numberOfLines={1} style={styles.rankName}>
                  {player.name}
                </Text>
                <Text style={styles.rankScore}>{player.totalScore} pts</Text>
              </View>
            ))}
          </ScrollView>

          <View style={styles.btnStack}>
            <Pressable onPress={onPlayAgain} style={styles.primaryBtn}>
              <Ionicons name="refresh" size={17} color={Colors.white} />
              <Text style={styles.primaryBtnText}>Play Again</Text>
            </Pressable>
            <View style={styles.secondaryRow}>
              <Pressable onPress={onViewHistory} style={styles.secondaryBtn}>
                <Ionicons name="time-outline" size={16} color={Colors.indigo} />
                <Text style={styles.secondaryBtnText}>Score History</Text>
              </Pressable>
              <Pressable onPress={onMainMenu} style={styles.secondaryBtn}>
                <Ionicons name="home-outline" size={16} color={Colors.indigo} />
                <Text style={styles.secondaryBtnText}>Main Menu</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: Colors.bg,
    borderRadius: Radii.xl,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  lottie: {
    width: 108,
    height: 108,
    marginBottom: -10,
  },
  crownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.amberLight,
    paddingHorizontal: 11,
    height: 24,
    borderRadius: Radii.pill,
    marginBottom: 8,
  },
  crownText: {
    fontFamily: Fonts.extraBold,
    fontSize: 10,
    color: '#8D5F06',
    letterSpacing: 0.9,
    ...textFix,
  },
  winnerName: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 26,
    color: Colors.ink,
    textAlign: 'center',
    ...textFix,
  },
  subtitle: {
    fontFamily: Fonts.semi,
    fontSize: 13,
    color: Colors.inkMuted,
    marginTop: 4,
    textAlign: 'center',
  },
  tieNote: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    color: Colors.terracotta,
    marginTop: 6,
    textAlign: 'center',
  },
  savePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 11,
    height: 28,
    borderRadius: Radii.pill,
    marginTop: 12,
    marginBottom: 14,
  },
  saveText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    color: Colors.inkMuted,
    ...textFix,
  },
  standingsScroll: {
    width: '100%',
    maxHeight: 195,
    marginBottom: 16,
  },
  standings: {
    gap: 6,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 42,
    gap: 10,
  },
  rankRowWinner: {
    borderColor: Colors.amber,
    backgroundColor: Colors.amberLight,
  },
  rankIndex: {
    fontFamily: Fonts.extraBold,
    fontSize: 13,
    color: Colors.indigo,
    width: 28,
    ...textFix,
  },
  rankName: {
    flex: 1,
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.ink,
    ...textFix,
  },
  rankScore: {
    fontFamily: Fonts.extraBold,
    fontSize: 14,
    color: Colors.ink,
    ...textFix,
  },
  btnStack: {
    width: '100%',
    gap: 8,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.indigo,
    height: 50,
    borderRadius: Radii.md,
  },
  primaryBtnText: {
    fontFamily: Fonts.extraBold,
    color: Colors.white,
    fontSize: 15,
    ...textFix,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    height: 44,
    borderRadius: Radii.md,
  },
  secondaryBtnText: {
    fontFamily: Fonts.bold,
    color: Colors.indigo,
    fontSize: 13,
    ...textFix,
  },
});

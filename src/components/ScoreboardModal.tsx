import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ELIMINATION_LIMIT } from '../engine/rules';
import { Player, RoundSummary } from '../engine/types';
import { Colors, Fonts, Radii, Shadows, textFix } from '../theme/theme';

interface ScoreboardModalProps {
  visible: boolean;
  players: Player[];
  roundHistory: RoundSummary[];
  currentRound: number;
  onClose: () => void;
}

/**
 * In-match scoreboard displaying cumulative scores toward 502 and round-by-round history.
 */
export function ScoreboardModal({
  visible,
  players,
  roundHistory,
  currentRound,
  onClose,
}: ScoreboardModalProps) {
  const sorted = [...players].sort((a, b) => {
    if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
    return a.totalScore - b.totalScore;
  });

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.title}>Scoreboard</Text>
              <Text style={styles.subtitle}>
                Round {currentRound} · Eliminated at {ELIMINATION_LIMIT} pts
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={Colors.ink} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
            <Text style={styles.sectionLabel}>CURRENT STANDINGS</Text>
            <View style={styles.standingsList}>
              {sorted.map((p, idx) => {
                const ratio = Math.min(1, p.totalScore / ELIMINATION_LIMIT);
                return (
                  <View
                    key={p.id}
                    style={[styles.playerRow, p.eliminated && styles.playerRowEliminated]}
                  >
                    <View style={styles.rankBadge}>
                      <Text style={styles.rankText}>{idx + 1}</Text>
                    </View>
                    <View style={styles.playerInfo}>
                      <View style={styles.nameLine}>
                        <Text numberOfLines={1} style={styles.playerName}>
                          {p.name}
                        </Text>
                        {p.eliminated ? (
                          <View style={styles.outPill}>
                            <Text style={styles.outPillText}>OUT · R{p.eliminatedInRound}</Text>
                          </View>
                        ) : (
                          <Text style={styles.cardsLeft}>{p.hand.length} cards</Text>
                        )}
                      </View>
                      <View style={styles.barTrack}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              width: `${Math.round(ratio * 100)}%`,
                              backgroundColor:
                                p.totalScore >= 430
                                  ? Colors.terracotta
                                  : p.totalScore >= 300
                                  ? Colors.amber
                                  : Colors.sage,
                            },
                          ]}
                        />
                      </View>
                    </View>
                    <Text style={styles.totalScore}>{p.totalScore}</Text>
                  </View>
                );
              })}
            </View>

            <Text style={[styles.sectionLabel, { marginTop: 20 }]}>ROUND HISTORY</Text>
            {roundHistory.length === 0 ? (
              <View style={styles.emptyHistory}>
                <Text style={styles.emptyHistoryText}>
                  No completed rounds yet. Scores appear here after Round 1 ends.
                </Text>
              </View>
            ) : (
              <View style={styles.historyList}>
                {[...roundHistory].reverse().map((round) => (
                  <View key={round.roundNumber} style={styles.roundCard}>
                    <View style={styles.roundCardHeader}>
                      <Text style={styles.roundTitle}>Round {round.roundNumber}</Text>
                      <Text style={styles.roundWinner}>
                        {round.winnerName} ·{' '}
                        {round.winReason === 'seven_of_hearts' ? '7♥ Instant' : 'Emptied Hand'}
                      </Text>
                    </View>
                    <View style={styles.breakdownWrap}>
                      {round.breakdowns.map((b) => (
                        <View key={b.playerId} style={styles.breakdownChip}>
                          <Text style={styles.breakdownName}>{b.playerName}:</Text>
                          <Text style={styles.breakdownPts}>
                            +{b.roundPoints} ({b.newTotal})
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.bg,
    borderTopLeftRadius: Radii.xxl,
    borderTopRightRadius: Radii.xxl,
    maxHeight: '84%',
    paddingTop: 10,
    paddingHorizontal: 18,
    paddingBottom: 26,
    ...Shadows.card,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderStrong,
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontFamily: Fonts.display,
    fontSize: 22,
    color: Colors.ink,
    ...textFix,
  },
  subtitle: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.inkMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingBottom: 16,
  },
  sectionLabel: {
    fontFamily: Fonts.extraBold,
    fontSize: 11,
    color: Colors.inkMuted,
    letterSpacing: 1,
    marginBottom: 8,
    ...textFix,
  },
  standingsList: {
    gap: 8,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 10,
  },
  playerRowEliminated: {
    opacity: 0.6,
    backgroundColor: Colors.surfaceMuted,
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.indigoLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontFamily: Fonts.extraBold,
    fontSize: 12,
    color: Colors.indigo,
    ...textFix,
  },
  playerInfo: {
    flex: 1,
    gap: 6,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  playerName: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.ink,
    flexShrink: 1,
    ...textFix,
  },
  cardsLeft: {
    fontFamily: Fonts.semi,
    fontSize: 11,
    color: Colors.inkMuted,
    ...textFix,
  },
  outPill: {
    backgroundColor: Colors.terracottaLight,
    paddingHorizontal: 8,
    height: 20,
    borderRadius: Radii.pill,
    justifyContent: 'center',
  },
  outPillText: {
    fontFamily: Fonts.extraBold,
    fontSize: 9.5,
    color: Colors.terracotta,
    ...textFix,
  },
  barTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.surfaceMuted,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
  },
  totalScore: {
    fontFamily: Fonts.extraBold,
    fontSize: 16,
    color: Colors.ink,
    minWidth: 42,
    textAlign: 'right',
    ...textFix,
  },
  emptyHistory: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyHistoryText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.inkMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
  historyList: {
    gap: 10,
  },
  roundCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    gap: 8,
  },
  roundCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  roundTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 13,
    color: Colors.indigo,
    ...textFix,
  },
  roundWinner: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.sage,
    ...textFix,
  },
  breakdownWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  breakdownChip: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radii.sm,
  },
  breakdownName: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    color: Colors.ink,
    ...textFix,
  },
  breakdownPts: {
    fontFamily: Fonts.semi,
    fontSize: 11,
    color: Colors.inkMuted,
    ...textFix,
  },
});

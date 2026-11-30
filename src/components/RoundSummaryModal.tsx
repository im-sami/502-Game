import { Stagger } from '@animatereactnative/stagger';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getCardPoints } from '../engine/deck';
import { RoundSummary } from '../engine/types';
import { Colors, Fonts, Radii, Shadows, textFix } from '../theme/theme';
import { LottieEffect } from './LottieEffect';
import { PlayingCard } from './PlayingCard';

const confettiAnim = require('../../assets/animations/trophy-confetti.json');

interface RoundSummaryModalProps {
  visible: boolean;
  summary: RoundSummary | null;
  onNextRound: () => void;
}

/**
 * Displays end-of-round hand breakdowns, penalties, eliminations, and Winner Immunity notices.
 */
export function RoundSummaryModal({ visible, summary, onNextRound }: RoundSummaryModalProps) {
  if (!summary) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.lottieHeader}>
            <LottieEffect source={confettiAnim} style={styles.lottie} />
            <View style={styles.reasonPill}>
              <Text style={styles.reasonText}>ROUND {summary.roundNumber} COMPLETE</Text>
            </View>
            <Text style={styles.winnerTitle}>{summary.winnerName} Wins!</Text>
            <Text style={styles.winMethod}>
              {summary.winReason === 'seven_of_hearts'
                ? 'Played 7♥ Instant Round Win (remaining cards still scored)'
                : 'Emptied Hand · 0 points added'}
            </Text>
          </View>

          {summary.finalCardPenaltyNote && (
            <View style={styles.penaltyBanner}>
              <Text style={styles.penaltyText}>{summary.finalCardPenaltyNote}</Text>
            </View>
          )}

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Stagger stagger={70} duration={340} style={styles.scrollContent}>
              {summary.breakdowns.map((item) => (
                <View key={item.playerId}>
                  <View
                    style={[
                      styles.playerCard,
                      item.newlyEliminated && styles.playerCardEliminated,
                    ]}
                  >
                    <View style={styles.playerHeader}>
                      <View style={styles.nameCol}>
                        <Text style={styles.playerName}>{item.playerName}</Text>
                        {item.newlyEliminated && (
                          <View style={styles.elimBadge}>
                            <Text style={styles.elimText}>ELIMINATED</Text>
                          </View>
                        )}
                        {item.winnerImmunity && (
                          <View style={styles.immuneBadge}>
                            <Text style={styles.immuneText}>WINNER IMMUNITY</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.scoreCol}>
                        <Text style={styles.deltaText}>+{item.roundPoints} pts</Text>
                        <Text style={styles.totalText}>Total {item.newTotal}</Text>
                      </View>
                    </View>

                    {item.remainingCards.length === 0 ? (
                      <Text style={styles.noCardsText}>No cards remaining (0 pts)</Text>
                    ) : (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.cardsRow}
                      >
                        {item.remainingCards.map((card) => (
                          <View key={card.id} style={styles.cardWithPts}>
                            <PlayingCard card={card} size="xs" />
                            <View style={styles.ptsPill}>
                              <Text style={styles.cardPts}>{getCardPoints(card)}</Text>
                            </View>
                          </View>
                        ))}
                      </ScrollView>
                    )}
                  </View>
                </View>
              ))}
            </Stagger>
          </ScrollView>

          <Pressable onPress={onNextRound} style={styles.nextBtn}>
            <Text style={styles.nextBtnText}>Deal Round {summary.roundNumber + 1}</Text>
          </Pressable>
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
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '88%',
    backgroundColor: Colors.bg,
    borderRadius: Radii.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  lottieHeader: {
    alignItems: 'center',
    marginBottom: 12,
  },
  lottie: {
    width: 78,
    height: 78,
    marginBottom: -6,
  },
  reasonPill: {
    backgroundColor: Colors.sageLight,
    paddingHorizontal: 11,
    height: 22,
    borderRadius: Radii.pill,
    justifyContent: 'center',
    marginBottom: 6,
  },
  reasonText: {
    fontFamily: Fonts.extraBold,
    fontSize: 10,
    color: Colors.sage,
    letterSpacing: 0.9,
    ...textFix,
  },
  winnerTitle: {
    fontFamily: Fonts.display,
    fontSize: 22,
    color: Colors.ink,
    textAlign: 'center',
    ...textFix,
  },
  winMethod: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.inkMuted,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 17,
  },
  penaltyBanner: {
    backgroundColor: Colors.terracottaLight,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  penaltyText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.terracotta,
    textAlign: 'center',
  },
  scroll: {
    maxHeight: 330,
    marginBottom: 14,
  },
  scrollContent: {
    gap: 9,
  },
  playerCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    gap: 8,
  },
  playerCardEliminated: {
    borderColor: Colors.terracotta,
    backgroundColor: '#FFF7F5',
  },
  playerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  nameCol: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  playerName: {
    fontFamily: Fonts.extraBold,
    fontSize: 14,
    color: Colors.ink,
    ...textFix,
  },
  elimBadge: {
    backgroundColor: Colors.terracotta,
    paddingHorizontal: 7,
    height: 20,
    borderRadius: Radii.pill,
    justifyContent: 'center',
  },
  elimText: {
    fontFamily: Fonts.extraBold,
    fontSize: 9,
    color: Colors.white,
    ...textFix,
  },
  immuneBadge: {
    backgroundColor: Colors.amberLight,
    paddingHorizontal: 7,
    height: 20,
    borderRadius: Radii.pill,
    justifyContent: 'center',
  },
  immuneText: {
    fontFamily: Fonts.extraBold,
    fontSize: 9,
    color: '#8D5F06',
    ...textFix,
  },
  scoreCol: {
    alignItems: 'flex-end',
  },
  deltaText: {
    fontFamily: Fonts.extraBold,
    fontSize: 13,
    color: Colors.terracotta,
    ...textFix,
  },
  totalText: {
    fontFamily: Fonts.semi,
    fontSize: 11,
    color: Colors.inkMuted,
    marginTop: 1,
    ...textFix,
  },
  noCardsText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.sage,
    ...textFix,
  },
  cardsRow: {
    gap: 7,
    paddingVertical: 2,
  },
  cardWithPts: {
    alignItems: 'center',
    gap: 4,
  },
  ptsPill: {
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 6,
    height: 16,
    borderRadius: Radii.pill,
    justifyContent: 'center',
  },
  cardPts: {
    fontFamily: Fonts.bold,
    fontSize: 9.5,
    color: Colors.inkMuted,
    ...textFix,
  },
  nextBtn: {
    backgroundColor: Colors.indigo,
    height: 50,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBtnText: {
    fontFamily: Fonts.extraBold,
    color: Colors.white,
    fontSize: 15,
    ...textFix,
  },
});

import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ELIMINATION_LIMIT } from '../engine/rules';
import { Player } from '../engine/types';
import { Colors, Fonts, Radii, Shadows, textFix } from '../theme/theme';

interface OpponentSeatProps {
  player: Player;
  isCurrentTurn: boolean;
  fixedWidth?: number;
}

/**
 * Uniform-height opponent seat card with top active-turn accent bar,
 * ellipsized name, card count pill, and 502 progress indicator.
 */
export function OpponentSeat({ player, isCurrentTurn, fixedWidth }: OpponentSeatProps) {
  const ratio = Math.min(1, player.totalScore / ELIMINATION_LIMIT);
  const barColor =
    player.totalScore >= 430
      ? Colors.terracotta
      : player.totalScore >= 300
      ? Colors.amber
      : Colors.sage;

  const active = isCurrentTurn && !player.eliminated;

  return (
    <View
      style={[
        styles.seat,
        fixedWidth ? { width: fixedWidth } : styles.seatFlex,
        active && styles.seatActive,
        player.eliminated && styles.seatEliminated,
      ]}
    >
      {/* Top active accent strip */}
      <View
        style={[
          styles.topAccent,
          { backgroundColor: active ? Colors.indigo : 'transparent' },
        ]}
      />

      <View style={styles.body}>
        <View style={styles.topRow}>
          <View style={styles.nameRow}>
            <Ionicons
              name={player.isAI ? 'hardware-chip-outline' : 'person-outline'}
              size={12}
              color={
                player.eliminated
                  ? Colors.inkSoft
                  : active
                  ? Colors.indigo
                  : Colors.inkMuted
              }
            />
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={[
                styles.name,
                player.eliminated && styles.textMuted,
                active && styles.nameActive,
              ]}
            >
              {player.name}
            </Text>
          </View>

          {player.eliminated ? (
            <View style={styles.outBadge}>
              <Text style={styles.outBadgeText}>OUT</Text>
            </View>
          ) : (
            <View style={[styles.cardBadge, active && styles.cardBadgeActive]}>
              <Ionicons
                name="albums-outline"
                size={10}
                color={active ? Colors.white : Colors.indigo}
              />
              <Text style={[styles.cardCount, active && styles.cardCountActive]}>
                {player.hand.length}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.scoreRow}>
          <Text style={[styles.scoreText, player.eliminated && styles.textMuted]}>
            {player.totalScore}
            <Text style={styles.limitText}>/{ELIMINATION_LIMIT}</Text>
          </Text>
          {active && <Text style={styles.turnTag}>TURN</Text>}
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.round(ratio * 100)}%`,
                backgroundColor: player.eliminated ? Colors.inkSoft : barColor,
              },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  seat: {
    height: 70,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1.2,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadows.soft,
  },
  seatFlex: {
    flex: 1,
    minWidth: 0,
  },
  seatActive: {
    borderColor: Colors.indigo,
    backgroundColor: Colors.indigoLight,
  },
  seatEliminated: {
    opacity: 0.55,
    backgroundColor: Colors.surfaceMuted,
  },
  topAccent: {
    height: 3,
    width: '100%',
  },
  body: {
    flex: 1,
    paddingHorizontal: 9,
    paddingTop: 6,
    paddingBottom: 7,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.ink,
    flexShrink: 1,
    ...textFix,
  },
  nameActive: {
    color: Colors.indigo,
  },
  textMuted: {
    color: Colors.inkSoft,
  },
  cardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 6,
    height: 19,
    borderRadius: Radii.pill,
  },
  cardBadgeActive: {
    backgroundColor: Colors.indigo,
  },
  cardCount: {
    fontFamily: Fonts.extraBold,
    fontSize: 10,
    color: Colors.indigo,
    ...textFix,
  },
  cardCountActive: {
    color: Colors.white,
  },
  outBadge: {
    backgroundColor: Colors.terracottaLight,
    paddingHorizontal: 6,
    height: 19,
    borderRadius: Radii.pill,
    justifyContent: 'center',
  },
  outBadgeText: {
    fontFamily: Fonts.extraBold,
    fontSize: 9,
    color: Colors.terracotta,
    ...textFix,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scoreText: {
    fontFamily: Fonts.extraBold,
    fontSize: 12,
    color: Colors.ink,
    ...textFix,
  },
  limitText: {
    fontFamily: Fonts.semi,
    fontSize: 10,
    color: Colors.inkMuted,
  },
  turnTag: {
    fontFamily: Fonts.extraBold,
    fontSize: 9,
    color: Colors.terracotta,
    letterSpacing: 0.5,
    ...textFix,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(30, 46, 87, 0.1)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});

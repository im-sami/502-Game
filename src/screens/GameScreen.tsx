import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GameAnnouncementItem, GameAnnouncements } from '../components/GameAnnouncements';
import { LottieEffect } from '../components/LottieEffect';
import { MatchOverModal } from '../components/MatchOverModal';
import { OpponentSeat } from '../components/OpponentSeat';
import { PassDeviceOverlay } from '../components/PassDeviceOverlay';
import { PlayingCard } from '../components/PlayingCard';
import { RoundSummaryModal } from '../components/RoundSummaryModal';
import { ScoreboardModal } from '../components/ScoreboardModal';
import { SuitPickerModal } from '../components/SuitPickerModal';
import { chooseAIMove } from '../engine/ai';
import { sortHand, SUIT_LABELS, SUIT_SYMBOLS } from '../engine/deck';
import {
  buildMatchRecord,
  createMatch,
  drawOrAccept,
  ELIMINATION_LIMIT,
  getPlayableCardIds,
  MatchConfig,
  playCard,
  revealPassScreen,
  startNextRound,
} from '../engine/rules';
import { Card, GameState, Suit } from '../engine/types';
import { saveMatchRecord } from '../services/historyService';
import { Colors, Fonts, Radii, Shadows, textFix } from '../theme/theme';

const sparkleAnim = require('../../assets/animations/card-sparkle.json');

interface GameScreenProps {
  config: MatchConfig;
  onExitHome: () => void;
  onOpenHistory: () => void;
}

function confirmAction(title: string, message: string, onConfirm: () => void) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (window.confirm(`${title}\n\n${message}`)) {
      onConfirm();
    }
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Confirm', style: 'destructive', onPress: onConfirm },
  ]);
}

/**
 * Interactive 502 Tabletop Game Screen with recessed arena mat, balanced opponent dock,
 * and ergonomic fanned hand dock.
 */
export function GameScreen({ config, onExitHome, onOpenHistory }: GameScreenProps) {
  const [gameState, setGameState] = useState<GameState>(() => createMatch(config));
  const [sortMode, setSortMode] = useState<'suit' | 'rank'>('suit');
  const [pendingJackCardId, setPendingJackCardId] = useState<string | null>(null);
  const [scoreboardVisible, setScoreboardVisible] = useState(false);
  const [hintText, setHintText] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saving' | 'cloud' | 'local'>('saving');
  const [sparkleKey, setSparkleKey] = useState<number | null>(null);
  const [announcements, setAnnouncements] = useState<GameAnnouncementItem[]>([]);

  const savedMatchRef = useRef<boolean>(false);

  const dismissAnnouncement = useCallback((id: number) => {
    setAnnouncements((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const isHumanTurn =
    gameState.phase === 'playing' &&
    !currentPlayer.isAI &&
    !currentPlayer.eliminated &&
    !gameState.needsPassScreen;

  const bottomPlayerIndex =
    gameState.mode === 'vs_ai' ? 0 : gameState.currentPlayerIndex;
  const bottomPlayer = gameState.players[bottomPlayerIndex];

  const opponentSeats = useMemo(
    () => gameState.players.filter((_, idx) => idx !== bottomPlayerIndex),
    [bottomPlayerIndex, gameState.players]
  );

  const playableIds = useMemo(() => {
    if (!isHumanTurn || gameState.currentPlayerIndex !== bottomPlayerIndex) {
      return new Set<string>();
    }
    return new Set(getPlayableCardIds(gameState));
  }, [bottomPlayerIndex, gameState, isHumanTurn]);

  const sortedBottomHand = useMemo(
    () => sortHand(bottomPlayer.hand, sortMode),
    [bottomPlayer.hand, sortMode]
  );

  const topDiscard = gameState.discardPile[gameState.discardPile.length - 1];
  const prevDiscard =
    gameState.discardPile.length > 1
      ? gameState.discardPile[gameState.discardPile.length - 2]
      : undefined;

  useEffect(() => {
    const evt = gameState.lastSpecialEvent;
    if (!evt) return;
    setSparkleKey(evt.id);

    const badgeMap: Record<string, { title: string; accent: string }> = {
      seven_hearts: { title: '7♥ WIN', accent: Colors.terracotta },
      ace_spades: { title: 'A♠ +5', accent: Colors.indigo },
      draw2: { title: 'DRAW +2', accent: Colors.terracotta },
      jack: { title: 'WILD J', accent: Colors.amber },
      skip: { title: 'SKIP 8', accent: Colors.indigo },
      auto_skip: { title: 'SKIPPED', accent: Colors.indigo },
      penalty_draw: { title: 'PENALTY', accent: Colors.terracotta },
    };
    const meta = badgeMap[evt.type];
    if (meta) {
      setAnnouncements((prev) => [
        ...prev.slice(-2),
        {
          id: evt.id,
          title: meta.title,
          subtitle: gameState.lastActionText,
          accent: meta.accent,
        },
      ]);
    }

    const timer = setTimeout(() => {
      setSparkleKey(null);
    }, 900);
    return () => clearTimeout(timer);
  }, [gameState.lastActionText, gameState.lastSpecialEvent]);

  useEffect(() => {
    if (!hintText) return;
    const timer = setTimeout(() => setHintText(null), 2000);
    return () => clearTimeout(timer);
  }, [hintText]);

  useEffect(() => {
    if (gameState.phase !== 'playing') return;
    const active = gameState.players[gameState.currentPlayerIndex];
    if (!active || !active.isAI || active.eliminated) return;

    const timer = setTimeout(() => {
      setGameState((prev) => {
        if (prev.phase !== 'playing') return prev;
        const turnPlayer = prev.players[prev.currentPlayerIndex];
        if (!turnPlayer || !turnPlayer.isAI) return prev;

        const move = chooseAIMove(prev);
        if (move.action === 'play') {
          const res = playCard(prev, move.cardId, move.chosenSuit);
          return res.error ? drawOrAccept(prev).state : res.state;
        }
        return drawOrAccept(prev).state;
      });
    }, 750);

    return () => clearTimeout(timer);
  }, [gameState]);

  useEffect(() => {
    if (gameState.phase !== 'match_over') {
      savedMatchRef.current = false;
      return;
    }
    if (savedMatchRef.current) return;
    savedMatchRef.current = true;
    setSaveStatus('saving');

    const record = buildMatchRecord(gameState);
    saveMatchRecord(record).then((result) => {
      setSaveStatus(result.savedToCloud ? 'cloud' : 'local');
    });
  }, [gameState]);

  const handleRestartMatch = () => {
    savedMatchRef.current = false;
    setPendingJackCardId(null);
    setHintText(null);
    setAnnouncements([]);
    setGameState(createMatch(config));
  };

  const handleCardPress = (card: Card) => {
    if (!isHumanTurn || gameState.currentPlayerIndex !== bottomPlayerIndex) {
      setHintText(`Wait for ${currentPlayer.name}'s turn.`);
      return;
    }

    if (!playableIds.has(card.id)) {
      if (gameState.pendingPenalty?.type === 'draw2') {
        setHintText('Play a 2 to stack, or tap Draw to take the penalty.');
      } else if (gameState.pendingPenalty?.type === 'aceSpades') {
        setHintText('Play another Ace to pass, or tap Draw +5.');
      } else if (gameState.pendingPenalty?.type === 'skip') {
        setHintText('Play an 8 to counter, or tap Accept Skip.');
      } else if (gameState.demandedSuit) {
        setHintText(
          `Play ${SUIT_LABELS[gameState.demandedSuit]} ${SUIT_SYMBOLS[gameState.demandedSuit]} or a wild card.`
        );
      } else {
        setHintText('Match the top suit or rank, or draw 1 card.');
      }
      return;
    }

    if (card.rank === 'J' && bottomPlayer.hand.length > 1) {
      setPendingJackCardId(card.id);
      return;
    }

    const res = playCard(gameState, card.id);
    if (res.error) {
      setHintText(res.error);
      return;
    }
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
    setGameState(res.state);
  };

  const handleConfirmJackSuit = (suit: Suit) => {
    if (!pendingJackCardId) return;
    const res = playCard(gameState, pendingJackCardId, suit);
    setPendingJackCardId(null);
    if (!res.error) {
      setGameState(res.state);
    }
  };

  const handleDrawOrAccept = () => {
    if (!isHumanTurn || gameState.currentPlayerIndex !== bottomPlayerIndex) return;
    const res = drawOrAccept(gameState);
    if (!res.error) {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
      setGameState(res.state);
    }
  };

  const noValidCards = isHumanTurn && playableIds.size === 0;
  const drawButtonLabel =
    gameState.pendingPenalty?.type === 'skip'
      ? 'Accept Skip'
      : gameState.pendingPenalty
      ? `Draw +${gameState.pendingPenalty.count}`
      : 'Draw 1';

  const useScrollOpponents = opponentSeats.length >= 4;
  const useFannedOverlap = sortedBottomHand.length >= 6;

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Symmetric Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.topSideLeft}>
          <Pressable
            onPress={() =>
              confirmAction('Leave Match?', 'Your current match progress will be lost.', onExitHome)
            }
            style={styles.iconBtn}
            accessibilityLabel="Main Menu"
          >
            <Ionicons name="home-outline" size={18} color={Colors.ink} />
          </Pressable>
        </View>

        <View style={styles.roundBadge}>
          <Text style={styles.roundBadgeText}>ROUND {gameState.roundNumber}</Text>
        </View>

        <View style={styles.topSideRight}>
          <Pressable
            onPress={() => setScoreboardVisible(true)}
            style={styles.iconBtn}
            accessibilityLabel="Scoreboard"
          >
            <Ionicons name="stats-chart-outline" size={18} color={Colors.indigo} />
          </Pressable>
          <Pressable
            onPress={() =>
              confirmAction(
                'Restart Match?',
                'Start a brand new match with the same players?',
                handleRestartMatch
              )
            }
            style={styles.iconBtn}
            accessibilityLabel="Restart Match"
          >
            <Ionicons name="refresh-outline" size={19} color={Colors.terracotta} />
          </Pressable>
        </View>
      </View>

      {/* Balanced Opponent Dock */}
      <View style={styles.opponentsSection}>
        {useScrollOpponents ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.opponentsScroll}
          >
            {opponentSeats.map((opp) => (
              <OpponentSeat
                key={opp.id}
                player={opp}
                fixedWidth={126}
                isCurrentTurn={
                  gameState.phase === 'playing' &&
                  gameState.players[gameState.currentPlayerIndex]?.id === opp.id
                }
              />
            ))}
          </ScrollView>
        ) : (
          <View style={styles.opponentsRow}>
            {opponentSeats.map((opp) => (
              <OpponentSeat
                key={opp.id}
                player={opp}
                isCurrentTurn={
                  gameState.phase === 'playing' &&
                  gameState.players[gameState.currentPlayerIndex]?.id === opp.id
                }
              />
            ))}
          </View>
        )}
      </View>

      {/* Recessed Tabletop Arena Mat */}
      <View style={styles.matOuter}>
        <LinearGradient
          colors={[Colors.tableMatTop, Colors.tableMatBottom]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.tableMat}
        >
          {/* Subtle Watermark */}
          <View pointerEvents="none" style={styles.watermarkWrap}>
            <Text style={styles.watermarkText}>502</Text>
          </View>

          <GameAnnouncements data={announcements} onDismiss={dismissAnnouncement} />

          {/* Fixed-height Status Zone */}
          <View style={styles.statusZone}>
            <View
              style={[
                styles.turnPill,
                isHumanTurn ? styles.turnPillHuman : styles.turnPillWait,
              ]}
            >
              <View
                style={[
                  styles.turnDot,
                  { backgroundColor: isHumanTurn ? Colors.sage : Colors.inkSoft },
                ]}
              />
              <Text
                style={[
                  styles.turnPillText,
                  isHumanTurn ? styles.turnPillTextHuman : styles.turnPillTextWait,
                ]}
              >
                {gameState.phase === 'playing'
                  ? isHumanTurn
                    ? gameState.mode === 'vs_ai'
                      ? 'Your Turn'
                      : `${currentPlayer.name}'s Turn`
                    : `${currentPlayer.name} is thinking…`
                  : `Round ${gameState.roundNumber} Complete`}
              </Text>
            </View>

            {gameState.pendingPenalty ? (
              <View style={styles.penaltyChip}>
                <Text style={styles.penaltyChipText}>
                  {gameState.pendingPenalty.type === 'draw2'
                    ? `STACKED PENALTY · DRAW +${gameState.pendingPenalty.count}`
                    : gameState.pendingPenalty.type === 'aceSpades'
                    ? 'A♠ PENALTY · DRAW 5 OR PASS WITH ACE'
                    : 'SKIP PENDING · PLAY AN 8 TO COUNTER'}
                </Text>
              </View>
            ) : gameState.demandedSuit ? (
              <View style={styles.demandChip}>
                <Text style={styles.demandChipText}>
                  DEMANDED SUIT · {SUIT_LABELS[gameState.demandedSuit].toUpperCase()}{' '}
                  {SUIT_SYMBOLS[gameState.demandedSuit]}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Center Draw & Discard Piles */}
          <View style={styles.pilesRow}>
            <View style={styles.pileColumn}>
              <View style={styles.deckLayerWrap}>
                {gameState.drawPile.length > 2 && <View style={styles.deckUnderCard2} />}
                {gameState.drawPile.length > 1 && <View style={styles.deckUnderCard1} />}
                <PlayingCard
                  faceDown
                  size="lg"
                  playable={isHumanTurn && noValidCards}
                  badgeCount={gameState.drawPile.length}
                  onPress={isHumanTurn ? handleDrawOrAccept : undefined}
                />
              </View>
              <Text style={styles.pileLabel}>
                {isHumanTurn ? drawButtonLabel : 'Draw Pile'}
              </Text>
            </View>

            <View style={styles.pileColumn}>
              <View style={styles.discardWrap}>
                {prevDiscard && (
                  <View style={styles.prevDiscardShadow}>
                    <PlayingCard card={prevDiscard} size="lg" dimmed />
                  </View>
                )}
                {topDiscard && (
                  <PlayingCard card={topDiscard} size="lg" animateEntrance />
                )}
                {sparkleKey !== null && (
                  <LottieEffect
                    key={sparkleKey}
                    source={sparkleAnim}
                    style={styles.sparkleOverlay}
                  />
                )}
              </View>
              <Text style={styles.pileLabel}>Discard Pile</Text>
            </View>
          </View>

          {/* Action Ticker */}
          <View style={[styles.actionFeed, hintText && styles.actionFeedWarn]}>
            <Text
              numberOfLines={2}
              style={[styles.actionFeedText, hintText && styles.actionFeedTextWarn]}
            >
              {hintText ?? gameState.lastActionText}
            </Text>
          </View>
        </LinearGradient>
      </View>

      {/* Bottom Hand Dock */}
      <View style={styles.handDock}>
        <View style={styles.handHeader}>
          <View style={styles.handIdentity}>
            <Text numberOfLines={1} style={styles.handPlayerName}>
              {bottomPlayer.name}
            </Text>
            <Text numberOfLines={1} style={styles.handScoreText}>
              {bottomPlayer.totalScore}/{ELIMINATION_LIMIT} pts · {bottomPlayer.hand.length}{' '}
              card{bottomPlayer.hand.length === 1 ? '' : 's'}
            </Text>
          </View>

          <View style={styles.handControls}>
            <Pressable
              onPress={() => setSortMode((m) => (m === 'suit' ? 'rank' : 'suit'))}
              style={styles.sortBtn}
            >
              <Ionicons name="swap-vertical" size={14} color={Colors.indigo} />
              <Text style={styles.sortBtnText}>
                {sortMode === 'suit' ? 'Suit' : 'Rank'}
              </Text>
            </Pressable>

            {isHumanTurn && (
              <Pressable
                onPress={handleDrawOrAccept}
                style={[
                  styles.drawActionBtn,
                  noValidCards && styles.drawActionBtnUrgent,
                ]}
              >
                <Text style={styles.drawActionText}>{drawButtonLabel}</Text>
              </Pressable>
            )}
          </View>
        </View>

        {bottomPlayer.eliminated ? (
          <View style={styles.spectatorBanner}>
            <Text style={styles.spectatorText}>
              You crossed 502 and were eliminated. Watching remaining players finish…
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[
              styles.handScroll,
              sortedBottomHand.length <= 4 && styles.handScrollCentered,
            ]}
          >
            {sortedBottomHand.map((card, index) => {
              const canPlay = playableIds.has(card.id);
              return (
                <Animated.View
                  key={card.id}
                  layout={LinearTransition.springify().mass(1).damping(20).stiffness(240)}
                  style={{
                    marginLeft: index === 0 ? 0 : useFannedOverlap ? -12 : 8,
                    zIndex: canPlay ? 20 + index : index,
                  }}
                >
                  <PlayingCard
                    card={card}
                    size="md"
                    playable={canPlay}
                    dimmed={isHumanTurn && !canPlay}
                    onPress={() => handleCardPress(card)}
                    onInvalidPress={() => handleCardPress(card)}
                  />
                </Animated.View>
              );
            })}
          </ScrollView>
        )}
      </View>

      {/* Modals & Overlays */}
      <SuitPickerModal
        visible={pendingJackCardId !== null}
        onSelectSuit={handleConfirmJackSuit}
        onCancel={() => setPendingJackCardId(null)}
      />

      <ScoreboardModal
        visible={scoreboardVisible}
        players={gameState.players}
        roundHistory={gameState.roundHistory}
        currentRound={gameState.roundNumber}
        onClose={() => setScoreboardVisible(false)}
      />

      <RoundSummaryModal
        visible={gameState.phase === 'round_over'}
        summary={gameState.currentRoundSummary}
        onNextRound={() => setGameState((prev) => startNextRound(prev))}
      />

      <MatchOverModal
        visible={gameState.phase === 'match_over'}
        gameState={gameState}
        saveStatus={saveStatus}
        onPlayAgain={handleRestartMatch}
        onViewHistory={onOpenHistory}
        onMainMenu={onExitHome}
      />

      <PassDeviceOverlay
        visible={gameState.phase === 'playing' && gameState.needsPassScreen}
        player={currentPlayer}
        roundNumber={gameState.roundNumber}
        lastActionText={gameState.lastActionText}
        onReveal={() => setGameState((prev) => revealPassScreen(prev))}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  topSideLeft: {
    width: 88,
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  topSideRight: {
    width: 88,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.soft,
  },
  roundBadge: {
    backgroundColor: Colors.indigo,
    paddingHorizontal: 16,
    height: 30,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundBadgeText: {
    fontFamily: Fonts.extraBold,
    fontSize: 11.5,
    color: Colors.white,
    letterSpacing: 1,
    ...textFix,
  },
  opponentsSection: {
    paddingBottom: 10,
  },
  opponentsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
  },
  opponentsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  matOuter: {
    flex: 1,
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
  tableMat: {
    flex: 1,
    borderRadius: Radii.xxl,
    borderWidth: 1.5,
    borderColor: Colors.tableMatBorder,
    paddingHorizontal: 16,
    paddingVertical: 14,
    justifyContent: 'space-between',
    alignItems: 'center',
    overflow: 'hidden',
  },
  watermarkWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  watermarkText: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 108,
    color: 'rgba(30, 46, 87, 0.045)',
    letterSpacing: 4,
  },
  statusZone: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  turnPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    height: 30,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  turnPillHuman: {
    backgroundColor: Colors.sageLight,
    borderColor: Colors.sage,
  },
  turnPillWait: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
  },
  turnDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  turnPillText: {
    fontFamily: Fonts.extraBold,
    fontSize: 12.5,
    ...textFix,
  },
  turnPillTextHuman: {
    color: Colors.sage,
  },
  turnPillTextWait: {
    color: Colors.inkMuted,
  },
  penaltyChip: {
    backgroundColor: Colors.terracotta,
    paddingHorizontal: 12,
    height: 24,
    borderRadius: Radii.pill,
    justifyContent: 'center',
  },
  penaltyChipText: {
    fontFamily: Fonts.extraBold,
    color: Colors.white,
    fontSize: 10,
    letterSpacing: 0.6,
    ...textFix,
  },
  demandChip: {
    backgroundColor: Colors.amberLight,
    borderWidth: 1,
    borderColor: Colors.amber,
    paddingHorizontal: 12,
    height: 24,
    borderRadius: Radii.pill,
    justifyContent: 'center',
  },
  demandChipText: {
    fontFamily: Fonts.extraBold,
    color: '#8D5F06',
    fontSize: 10,
    letterSpacing: 0.6,
    ...textFix,
  },
  pilesRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 34,
  },
  pileColumn: {
    alignItems: 'center',
    gap: 8,
  },
  deckLayerWrap: {
    position: 'relative',
  },
  deckUnderCard1: {
    position: 'absolute',
    top: 3,
    left: -3,
    width: 94,
    height: 134,
    borderRadius: 15,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  deckUnderCard2: {
    position: 'absolute',
    top: 6,
    left: -6,
    width: 94,
    height: 134,
    borderRadius: 15,
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  discardWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  prevDiscardShadow: {
    position: 'absolute',
    transform: [{ rotate: '-6deg' }, { translateX: -7 }],
  },
  sparkleOverlay: {
    position: 'absolute',
    width: 156,
    height: 156,
  },
  pileLabel: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.inkMuted,
    ...textFix,
  },
  actionFeed: {
    width: '100%',
    maxWidth: 380,
    minHeight: 36,
    backgroundColor: 'rgba(255, 253, 249, 0.88)',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionFeedWarn: {
    backgroundColor: Colors.terracottaLight,
    borderColor: Colors.terracotta,
  },
  actionFeedText: {
    fontFamily: Fonts.semi,
    fontSize: 12,
    color: Colors.inkMuted,
    textAlign: 'center',
    lineHeight: 16,
  },
  actionFeedTextWarn: {
    fontFamily: Fonts.bold,
    color: Colors.terracotta,
  },
  handDock: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xxl,
    borderTopRightRadius: Radii.xxl,
    borderTopWidth: 1,
    borderColor: Colors.border,
    paddingTop: 14,
    paddingBottom: 14,
    ...Shadows.card,
  },
  handHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginBottom: 4,
    gap: 10,
  },
  handIdentity: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  handPlayerName: {
    fontFamily: Fonts.extraBold,
    fontSize: 15,
    color: Colors.ink,
    ...textFix,
  },
  handScoreText: {
    fontFamily: Fonts.semi,
    fontSize: 12,
    color: Colors.inkMuted,
    ...textFix,
  },
  handControls: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 8,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 11,
    height: 34,
    borderRadius: Radii.pill,
  },
  sortBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.indigo,
    ...textFix,
  },
  drawActionBtn: {
    backgroundColor: Colors.indigo,
    paddingHorizontal: 14,
    height: 34,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawActionBtnUrgent: {
    backgroundColor: Colors.terracotta,
  },
  drawActionText: {
    fontFamily: Fonts.extraBold,
    color: Colors.white,
    fontSize: 12,
    ...textFix,
  },
  handScroll: {
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 6,
    alignItems: 'flex-end',
  },
  handScrollCentered: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  spectatorBanner: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    alignItems: 'center',
  },
  spectatorText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.terracotta,
    textAlign: 'center',
    lineHeight: 19,
  },
});

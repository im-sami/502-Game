import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isFirebaseConfigured } from '../config/firebase';
import { MatchRecord } from '../engine/types';
import { fetchMatchHistory } from '../services/historyService';
import { Colors, Fonts, Radii, Shadows, textFix } from '../theme/theme';

interface HistoryScreenProps {
  onBack: () => void;
}

function formatDate(ts: number): string {
  try {
    return new Date(ts).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

/**
 * Displays past 502 match results loaded from Firebase Firestore (or AsyncStorage offline cache).
 */
export function HistoryScreen({ onBack }: HistoryScreenProps) {
  const [records, setRecords] = useState<MatchRecord[]>([]);
  const [source, setSource] = useState<'cloud' | 'local'>('local');
  const [warning, setWarning] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadHistory = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    const res = await fetchMatchHistory();
    setRecords(res.records);
    setSource(res.source);
    setWarning(res.warning);

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadHistory(false);
  }, [loadHistory]);

  const firebaseEnabled = isFirebaseConfigured();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={19} color={Colors.ink} />
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={styles.title}>Match History</Text>
          <View style={styles.statusPill}>
            <Ionicons
              name={source === 'cloud' ? 'cloud-done-outline' : 'phone-portrait-outline'}
              size={12}
              color={source === 'cloud' ? Colors.sage : Colors.indigo}
            />
            <Text style={styles.statusText}>
              {source === 'cloud'
                ? 'Firebase Firestore'
                : firebaseEnabled
                ? 'Offline Cache'
                : 'Local Storage'}
            </Text>
          </View>
        </View>

        <Pressable onPress={() => loadHistory(true)} style={styles.iconBtn}>
          <Ionicons name="refresh" size={18} color={Colors.indigo} />
        </Pressable>
      </View>

      {warning && (
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>Firestore sync fallback: {warning}</Text>
        </View>
      )}

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={Colors.indigo} />
          <Text style={styles.loadingText}>Loading match history…</Text>
        </View>
      ) : (
        <FlatList
          data={records}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadHistory(true)}
              tintColor={Colors.indigo}
            />
          }
          contentContainerStyle={
            records.length === 0 ? styles.emptyContainer : styles.listContent
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <Ionicons name="trophy-outline" size={32} color={Colors.amber} />
              </View>
              <Text style={styles.emptyTitle}>No Matches Yet</Text>
              <Text style={styles.emptySub}>
                Finish a 502 match to automatically save the champion, rounds, and final standings here.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.recordCard}>
              <View style={styles.recordTop}>
                <View style={styles.winnerBadge}>
                  <Ionicons name="trophy" size={12} color="#8D5F06" />
                  <Text style={styles.winnerName}>{item.winnerName} Won</Text>
                </View>
                <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
              </View>

              <View style={styles.metaRow}>
                <View style={styles.metaChip}>
                  <Text style={styles.metaText}>
                    {item.mode === 'vs_ai' ? 'vs AI' : 'Pass & Play'}
                  </Text>
                </View>
                <View style={styles.metaChip}>
                  <Text style={styles.metaText}>
                    {item.roundsPlayed} round{item.roundsPlayed === 1 ? '' : 's'}
                  </Text>
                </View>
                <View style={styles.metaChip}>
                  <Text style={styles.metaText}>Win Score · {item.winnerScore}</Text>
                </View>
              </View>

              <View style={styles.playersGrid}>
                {item.players.map((p) => (
                  <View
                    key={p.id}
                    style={[styles.playerPill, p.rank === 1 && styles.playerPillWinner]}
                  >
                    <Text style={styles.playerRank}>#{p.rank}</Text>
                    <Text style={styles.playerLabel} numberOfLines={1}>
                      {p.name}
                    </Text>
                    <Text
                      style={[
                        styles.playerScore,
                        p.eliminated && styles.playerScoreElim,
                      ]}
                    >
                      {p.finalScore} pts
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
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
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  title: {
    fontFamily: Fonts.display,
    fontSize: 21,
    color: Colors.ink,
    ...textFix,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    height: 22,
    borderRadius: Radii.pill,
  },
  statusText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    color: Colors.inkMuted,
    ...textFix,
  },
  warningBox: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: Colors.amberLight,
    borderRadius: Radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  warningText: {
    fontFamily: Fonts.semi,
    fontSize: 11.5,
    color: '#8D5F06',
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontFamily: Fonts.semi,
    fontSize: 13,
    color: Colors.inkMuted,
  },
  listContent: {
    padding: 16,
    gap: 12,
    maxWidth: 540,
    width: '100%',
    alignSelf: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    maxWidth: 340,
    ...Shadows.soft,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.amberLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: Fonts.display,
    fontSize: 20,
    color: Colors.ink,
    ...textFix,
  },
  emptySub: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.inkMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
  recordCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
    gap: 10,
    ...Shadows.soft,
  },
  recordTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  winnerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.amberLight,
    paddingHorizontal: 10,
    height: 26,
    borderRadius: Radii.pill,
  },
  winnerName: {
    fontFamily: Fonts.extraBold,
    fontSize: 12.5,
    color: '#8D5F06',
    ...textFix,
  },
  dateText: {
    fontFamily: Fonts.semi,
    fontSize: 11.5,
    color: Colors.inkMuted,
    ...textFix,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaChip: {
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 9,
    height: 24,
    borderRadius: Radii.sm,
    justifyContent: 'center',
  },
  metaText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    color: Colors.inkMuted,
    ...textFix,
  },
  playersGrid: {
    gap: 6,
  },
  playerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg,
    borderRadius: Radii.sm,
    paddingHorizontal: 11,
    height: 36,
    gap: 8,
  },
  playerPillWinner: {
    backgroundColor: Colors.sageLight,
  },
  playerRank: {
    fontFamily: Fonts.extraBold,
    fontSize: 12,
    color: Colors.indigo,
    width: 24,
    ...textFix,
  },
  playerLabel: {
    flex: 1,
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.ink,
    ...textFix,
  },
  playerScore: {
    fontFamily: Fonts.extraBold,
    fontSize: 13,
    color: Colors.ink,
    ...textFix,
  },
  playerScoreElim: {
    color: Colors.terracotta,
  },
});

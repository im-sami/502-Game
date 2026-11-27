import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SUIT_LABELS, SUIT_SYMBOLS } from '../engine/deck';
import { Suit } from '../engine/types';
import { Colors, Fonts, Radii, Shadows, textFix } from '../theme/theme';

interface SuitPickerModalProps {
  visible: boolean;
  onSelectSuit: (suit: Suit) => void;
  onCancel: () => void;
}

const SUIT_ROWS: [Suit, Suit][] = [
  ['spades', 'hearts'],
  ['diamonds', 'clubs'],
];

/**
 * Symmetrical 2x2 suit selector modal opened when a player plays a Wild Jack.
 */
export function SuitPickerModal({ visible, onSelectSuit, onCancel }: SuitPickerModalProps) {
  const [selected, setSelected] = useState<Suit | null>(null);

  const handleConfirm = () => {
    if (!selected) return;
    const chosen = selected;
    setSelected(null);
    onSelectSuit(chosen);
  };

  const handleCancel = () => {
    setSelected(null);
    onCancel();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleCancel}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>WILD JACK</Text>
          </View>
          <Text style={styles.title}>Demand a Suit</Text>
          <Text style={styles.subtitle}>
            The next player must play your chosen suit or counter with a wild card.
          </Text>

          <View style={styles.grid}>
            {SUIT_ROWS.map((pair, rIdx) => (
              <View key={rIdx} style={styles.gridRow}>
                {pair.map((suit) => {
                  const isRed = suit === 'hearts' || suit === 'diamonds';
                  const isSelected = selected === suit;
                  return (
                    <Pressable
                      key={suit}
                      onPress={() => setSelected(suit)}
                      style={[styles.suitBtn, isSelected && styles.suitBtnSelected]}
                    >
                      <Text
                        style={[
                          styles.suitSymbol,
                          { color: isRed ? Colors.terracotta : Colors.ink },
                        ]}
                      >
                        {SUIT_SYMBOLS[suit]}
                      </Text>
                      <Text style={[styles.suitName, isSelected && styles.suitNameSelected]}>
                        {SUIT_LABELS[suit]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          <View style={styles.actions}>
            <Pressable onPress={handleCancel} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleConfirm}
              disabled={!selected}
              style={[styles.confirmBtn, !selected && styles.confirmBtnDisabled]}
            >
              <Text style={styles.confirmText}>
                {selected ? `Demand ${SUIT_SYMBOLS[selected]}` : 'Select a Suit'}
              </Text>
            </Pressable>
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
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  pill: {
    backgroundColor: Colors.amberLight,
    paddingHorizontal: 12,
    height: 24,
    borderRadius: Radii.pill,
    justifyContent: 'center',
    marginBottom: 10,
  },
  pillText: {
    fontFamily: Fonts.extraBold,
    fontSize: 10,
    color: '#8D5F06',
    letterSpacing: 0.9,
    ...textFix,
  },
  title: {
    fontFamily: Fonts.display,
    fontSize: 23,
    color: Colors.ink,
    textAlign: 'center',
    ...textFix,
  },
  subtitle: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.inkMuted,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 18,
    lineHeight: 19,
  },
  grid: {
    width: '100%',
    gap: 10,
    marginBottom: 18,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 10,
  },
  suitBtn: {
    flex: 1,
    backgroundColor: Colors.bg,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  suitBtnSelected: {
    borderColor: Colors.indigo,
    backgroundColor: Colors.indigoLight,
  },
  suitSymbol: {
    fontSize: 28,
    lineHeight: 32,
    ...textFix,
  },
  suitName: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.ink,
    ...textFix,
  },
  suitNameSelected: {
    color: Colors.indigo,
  },
  actions: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.inkMuted,
    ...textFix,
  },
  confirmBtn: {
    flex: 1.5,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.indigo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnDisabled: {
    opacity: 0.45,
  },
  confirmText: {
    fontFamily: Fonts.extraBold,
    fontSize: 14,
    color: Colors.white,
    ...textFix,
  },
});

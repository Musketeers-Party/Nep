import { useTranslation } from 'react-i18next';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Action, palette } from '~/components/onboarding/UI';
import type { Pin, Unlocked } from '~/types/gems';
import type { UUID } from '~/types/shared';
import { formatDistance, formatRemainingTime } from './geo';
import { getCategoryMeta } from './huntData';

interface GemPickerModalProps {
  visible: boolean;
  pins: Pin[];
  unlockedById: Record<UUID, Unlocked>;
  unlockRadiusM: number;
  onSelect: (pin: Pin) => void;
  onClose: () => void;
}

export function GemPickerModal({
  visible,
  pins,
  unlockedById,
  unlockRadiusM,
  onSelect,
  onClose,
}: GemPickerModalProps) {
  const { t } = useTranslation();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.badge}>
              <Ionicons name="sparkles" size={12} color={palette.pink} />
              <Text style={styles.badgeText}>{t('picker.count', { count: pins.length })}</Text>
            </View>
            <Pressable
              accessibilityLabel={t('alerts.actions.close')}
              onPress={onClose}
              hitSlop={10}>
              <Ionicons name="close" size={22} color={palette.muted} />
            </Pressable>
          </View>

          <Text style={styles.title}>{t('picker.title')}</Text>
          <Text style={styles.subtitle}>{t('picker.body')}</Text>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {pins.map((pin) => {
              const meta = getCategoryMeta(pin.category);
              const unlocked = Boolean(unlockedById[pin.id]);
              const inRange = pin.distance_m <= unlockRadiusM;
              return (
                <Pressable key={pin.id} onPress={() => onSelect(pin)} style={styles.row}>
                  <View
                    style={[
                      styles.iconBox,
                      { backgroundColor: meta.bg, borderColor: meta.border },
                    ]}>
                    <Ionicons
                      name={unlocked ? 'lock-open-outline' : 'lock-closed-outline'}
                      size={18}
                      color={meta.color}
                    />
                  </View>

                  <View style={styles.rowBody}>
                    <Text numberOfLines={1} style={styles.rowTitle}>
                      {pin.hint || t('common.unknownMessage')}
                    </Text>
                    <Text style={styles.rowSub}>
                      {t(meta.label)} · {formatRemainingTime(pin.expires_at)}
                    </Text>
                  </View>

                  <View style={styles.rowRight}>
                    <Text style={[styles.distText, inRange && { color: palette.cyan }]}>
                      {formatDistance(pin.distance_m)}
                    </Text>
                    <Text style={styles.statusText}>
                      {unlocked
                        ? t('common.unlocked')
                        : inRange
                          ? t('common.open')
                          : t('common.locked')}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          <Action title={t('alerts.actions.close')} kind="link" onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 4, 12, 0.7)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#140e24',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 22,
    maxHeight: '72%',
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.border,
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(245, 76, 168, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245, 76, 168, 0.4)',
  },
  badgeText: {
    color: palette.pinkText,
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    color: palette.text,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
  },
  subtitle: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
  },
  list: {
    maxHeight: 260,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 16,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    marginBottom: 8,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    color: palette.text,
    fontSize: 14.5,
    fontWeight: '700',
  },
  rowSub: {
    color: palette.muted,
    fontSize: 12,
  },
  rowRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  distText: {
    color: palette.pinkText,
    fontSize: 13.5,
    fontWeight: '800',
  },
  statusText: {
    color: palette.subtle,
    fontSize: 11,
    fontWeight: '600',
  },
});

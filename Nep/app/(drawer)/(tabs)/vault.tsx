import { useTranslation } from 'react-i18next';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DEFAULT_POLICY, formatRemainingTime } from '~/components/hunt/geo';
import { getCategoryMeta } from '~/components/hunt/huntData';
import { EmptyHuntState } from '~/components/hunt/HuntStates';
import { readSavedGems, type SavedGemEntry } from '~/components/hunt/vaultStorage';
import { AmbientGlow, palette } from '~/components/onboarding/UI';
import { useAppSelector } from '~/store/store';

export default function VaultTab() {
  const { t } = useTranslation();
  const router = useRouter();
  const unlockedById = useAppSelector((s) => s.nep.unlockedById);
  const radius = useAppSelector((s) => (s.nep.policy ?? DEFAULT_POLICY).unlock_radius_m);
  const [savedGems, setSavedGems] = useState<SavedGemEntry[]>([]);

  useFocusEffect(
    useCallback(() => {
      void readSavedGems().then(setSavedGems);
    }, [])
  );

  const unlockedList = Object.values(unlockedById);
  const combined = [...unlockedList, ...savedGems.filter((saved) => !unlockedById[saved.id])];

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <AmbientGlow color="#8c3296" secondaryColor="#4c2d96" cy="20%" opacity={0.24} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>{t('nav.vault')}</Text>
        <Text style={styles.subtitle}>{t('vault.subtitle')}</Text>

        {combined.length === 0 ? (
          <EmptyHuntState
            title={t('vault.empty')}
            body={t('vault.instructions', { radius })}
            primaryLabel={t('vault.explore')}
            onPrimary={() => router.push('/(drawer)/(tabs)')}
          />
        ) : (
          <View style={styles.list}>
            {combined.map((gem) => {
              const meta = getCategoryMeta(gem.category);
              const isLiveUnlocked = Boolean(unlockedById[gem.id]);
              return (
                <Pressable
                  key={gem.id}
                  onPress={() => {
                    if (isLiveUnlocked) router.push(`/hunt/unlocked/${gem.id}`);
                  }}
                  style={styles.card}>
                  <View
                    style={[
                      styles.iconBox,
                      { backgroundColor: meta.bg, borderColor: meta.border },
                    ]}>
                    <Ionicons name={meta.icon} size={18} color={meta.color} />
                  </View>
                  <View style={styles.cardBody}>
                    <Text numberOfLines={2} style={styles.message}>
                      “{gem.message}”
                    </Text>
                    <Text style={styles.meta}>
                      {t(meta.label)} · {gem.hint || t('common.unknownSpot')} ·{' '}
                      {formatRemainingTime(gem.expires_at)}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  scroll: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 14,
  },
  title: {
    color: palette.text,
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: palette.muted,
    fontSize: 13.5,
    marginBottom: 4,
  },
  list: {
    gap: 10,
  },
  card: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
    gap: 5,
  },
  message: {
    color: palette.text,
    fontSize: 14.5,
    fontWeight: '600',
    lineHeight: 20,
  },
  meta: {
    color: palette.muted,
    fontSize: 12,
  },
});

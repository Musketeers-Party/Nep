import { useTranslation } from 'react-i18next';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AmbientGlow, palette } from '~/components/onboarding/UI';
import { loadNearby } from '~/store/gems';
import { useAppDispatch, useAppSelector } from '~/store/store';
import { Operation, RequestStatus } from '~/types/requests';
import type { Pin } from '~/types/gems';
import {
  DEFAULT_POLICY,
  formatDistance,
  formatRemainingTime,
  getDistanceBand,
  haversineMeters,
} from './geo';
import { buildHotZones, getCategoryMeta } from './huntData';
import { EmptyHuntState } from './HuntStates';
import { trackHuntStarted } from './huntTelemetry';
import { useHuntLocation } from './useHuntLocation';

export function DiscoveryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { fix } = useHuntLocation(true);

  const pins = useAppSelector((s) => s.nep.pins);
  const policy = useAppSelector((s) => s.nep.policy) ?? DEFAULT_POLICY;
  const unlockedById = useAppSelector((s) => s.nep.unlockedById);
  const nearbyRequest = useAppSelector((s) => s.nep.requests[Operation.Nearby]);
  const center = useAppSelector((s) => s.nep.center);

  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState('');

  const userCoord = useMemo(
    () => (fix ? { latitude: fix.latitude, longitude: fix.longitude } : center),
    [center, fix]
  );

  useEffect(() => {
    if (fix && pins.length === 0) {
      void dispatch(loadNearby({ latitude: fix.latitude, longitude: fix.longitude })).catch(
        () => undefined
      );
    }
  }, [dispatch, fix, pins.length]);

  const sortedPins = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pins
      .map((pin) => ({
        ...pin,
        distance_m: userCoord ? haversineMeters(userCoord, pin) : pin.distance_m,
      }))
      .filter((pin) => (!q ? true : pin.hint.toLowerCase().includes(q)))
      .sort((a, b) => a.distance_m - b.distance_m);
  }, [pins, query, userCoord]);

  const hotZones = useMemo(
    () => buildHotZones(sortedPins, userCoord ?? { latitude: 10.7769, longitude: 106.7009 }, t),
    [sortedPins, userCoord, t]
  );

  const featuredZone = hotZones[0] ?? null;

  function openPin(pin: Pin) {
    if (unlockedById[pin.id]) {
      router.push(`/hunt/unlocked/${pin.id}`);
      return;
    }
    if (pin.distance_m <= policy.unlock_radius_m) {
      router.push(`/hunt/unlock/${pin.id}`);
      return;
    }
    router.push(`/hunt/locked/${pin.id}`);
  }

  function handleRefresh() {
    if (userCoord) {
      void dispatch(loadNearby(userCoord, { force: true })).catch(() => undefined);
    }
  }

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <AmbientGlow color="#8c3296" secondaryColor="#4c2d96" cy="18%" opacity={0.24} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={nearbyRequest?.status === RequestStatus.Loading}
            onRefresh={handleRefresh}
            tintColor={palette.pink}
          />
        }>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t('nav.discover')}</Text>
          <Pressable
            onPress={() => setShowSearch((prev) => !prev)}
            style={styles.searchBtn}
            accessibilityLabel={t('discovery.search')}>
            <Ionicons name={showSearch ? 'close' : 'search'} size={20} color={palette.text} />
          </Pressable>
        </View>

        {showSearch && (
          <View style={styles.searchBar}>
            <Ionicons name="search-outline" size={18} color={palette.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t('discovery.placeholder')}
              placeholderTextColor={palette.subtle}
              style={styles.searchInput}
              autoFocus
            />
          </View>
        )}

        {sortedPins.length === 0 ? (
          <EmptyHuntState
            title={t('empty.quiet')}
            body={pins.length === 0 ? t('empty.noGems') : t('empty.noSearch')}
            primaryLabel={pins.length === 0 ? t('empty.first') : t('empty.clearSearch')}
            onPrimary={() => {
              if (pins.length === 0) {
                router.push('/hunt/drop');
              } else {
                setQuery('');
              }
            }}
            secondaryLabel={t('discovery.refresh')}
            onSecondary={handleRefresh}
          />
        ) : (
          <>
            {/* Featured Hero Card: HOT ZONE TUẦN NÀY */}
            {featuredZone && (
              <Pressable
                onPress={() => {
                  const first = featuredZone.pins[0];
                  if (first) {
                    trackHuntStarted(first.id, getDistanceBand(first.distance_m));
                    router.push({ pathname: '/hunt/radar', params: { targetId: first.id } });
                  }
                }}
                style={styles.heroCard}>
                <LinearGradient
                  colors={['rgba(245, 76, 168, 0.25)', 'rgba(26, 18, 46, 0.96)']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.heroBadge}>
                  <Ionicons name="flame" size={12} color={palette.pink} />
                  <Text style={styles.heroBadgeText}>{t('discovery.closest')}</Text>
                </View>
                <Text style={styles.heroTitle}>{featuredZone.name}</Text>
                <Text style={styles.heroSub}>
                  {t('map.activeCount', {
                    count: featuredZone.pins.length,
                    distance: formatDistance(featuredZone.distanceM),
                  })}
                </Text>
              </Pressable>
            )}

            {/* Hot Zone gần bạn */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('discovery.zones')}</Text>
              <Pressable onPress={() => router.push('/(drawer)/(tabs)')}>
                <Text style={styles.sectionLink}>{t('common.viewMap')}</Text>
              </Pressable>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.zoneCarousel}>
              {hotZones.map((zone) => (
                <Pressable
                  key={zone.id}
                  onPress={() => {
                    const first = zone.pins[0];
                    if (first) openPin(first);
                  }}
                  style={styles.zoneCard}>
                  <LinearGradient
                    colors={['rgba(155, 107, 255, 0.2)', 'rgba(18, 12, 34, 0.95)']}
                    style={styles.zoneCardGraphic}>
                    <View style={styles.zonePinDot}>
                      <Ionicons name="flame" size={16} color={palette.pink} />
                    </View>
                  </LinearGradient>
                  <Text numberOfLines={1} style={styles.zoneCardTitle}>
                    {zone.name}
                  </Text>
                  <Text style={styles.zoneCardMeta}>
                    {formatDistance(zone.distanceM)} · {t('map.count', { count: zone.pins.length })}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Gem quanh đây */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('discovery.nearby')}</Text>
              <Text style={styles.sectionCount}>{t('discovery.within')}</Text>
            </View>

            <View style={styles.gemList}>
              {sortedPins.map((pin) => {
                const meta = getCategoryMeta(pin.category);
                const unlocked = Boolean(unlockedById[pin.id]);
                const inRange = pin.distance_m <= policy.unlock_radius_m;

                return (
                  <Pressable key={pin.id} onPress={() => openPin(pin)} style={styles.gemCard}>
                    <View
                      style={[
                        styles.gemIcon,
                        { backgroundColor: meta.bg, borderColor: meta.border },
                      ]}>
                      <Ionicons
                        name={unlocked ? 'lock-open-outline' : 'lock-closed-outline'}
                        size={18}
                        color={meta.color}
                      />
                    </View>

                    <View style={styles.gemBody}>
                      <View style={styles.gemTopRow}>
                        <Text numberOfLines={1} style={styles.gemTitle}>
                          {pin.hint || t('common.unknownMessage')}
                        </Text>
                        {pin.seeded && (
                          <View style={styles.seedTag}>
                            <Text style={styles.seedTagText}>{t('discovery.seed')}</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.gemSub}>
                        {t(meta.label)} · {formatRemainingTime(pin.expires_at)}
                      </Text>
                    </View>

                    <View style={styles.gemRight}>
                      <Text style={[styles.gemDist, inRange && { color: palette.cyan }]}>
                        {formatDistance(pin.distance_m)}
                      </Text>
                      <Text style={styles.gemStatus}>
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
            </View>
          </>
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
    paddingBottom: 28,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  headerTitle: {
    color: palette.text,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  searchBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    height: 44,
    borderRadius: 16,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: palette.text,
    fontSize: 14,
  },
  heroCard: {
    borderRadius: 22,
    padding: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(245, 76, 168, 0.35)',
    minHeight: 130,
    justifyContent: 'flex-end',
    gap: 6,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(11, 7, 20, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(245, 76, 168, 0.45)',
    marginBottom: 4,
  },
  heroBadgeText: {
    color: palette.pinkText,
    fontSize: 10.5,
    fontWeight: '800',
  },
  heroTitle: {
    color: palette.text,
    fontSize: 20,
    fontWeight: '800',
  },
  heroSub: {
    color: '#d8cde8',
    fontSize: 13,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionTitle: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '800',
  },
  sectionLink: {
    color: palette.pinkText,
    fontSize: 13,
    fontWeight: '700',
  },
  sectionCount: {
    color: palette.muted,
    fontSize: 12.5,
    fontWeight: '600',
  },
  zoneCarousel: {
    gap: 12,
  },
  zoneCard: {
    width: 158,
    borderRadius: 18,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 10,
    gap: 6,
  },
  zoneCardGraphic: {
    height: 76,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(155, 107, 255, 0.25)',
  },
  zonePinDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(245, 76, 168, 0.2)',
    borderWidth: 1,
    borderColor: palette.pink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoneCardTitle: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  zoneCardMeta: {
    color: palette.muted,
    fontSize: 12,
  },
  gemList: {
    gap: 10,
  },
  gemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
  },
  gemIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gemBody: {
    flex: 1,
    gap: 3,
  },
  gemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gemTitle: {
    color: palette.text,
    fontSize: 14.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  seedTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(247, 202, 69, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(247, 202, 69, 0.4)',
  },
  seedTagText: {
    color: palette.gold,
    fontSize: 10,
    fontWeight: '800',
  },
  gemSub: {
    color: palette.muted,
    fontSize: 12,
  },
  gemRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  gemDist: {
    color: palette.pinkText,
    fontSize: 13.5,
    fontWeight: '800',
  },
  gemStatus: {
    color: palette.subtle,
    fontSize: 11,
    fontWeight: '600',
  },
});

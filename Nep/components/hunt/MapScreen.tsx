import { useTranslation } from 'react-i18next';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BOTTOM_TAB_BAR_GAP, BOTTOM_TAB_BAR_HEIGHT } from '~/components/bottomTabBarMetrics';
import { palette } from '~/components/onboarding/UI';
import { loadNearby } from '~/store/gems';
import { loadPolicy } from '~/store/policy';
import { Operation, RequestStatus } from '~/types/requests';
import { useAppDispatch, useAppSelector } from '~/store/store';
import type { Category, Coordinates, Pin } from '~/types/gems';
import { DEFAULT_POLICY, formatDistance, formatRemainingTime, haversineMeters } from './geo';
import { buildHotZones, getCategoryMeta } from './huntData';
import { GemPickerModal } from './GemPickerModal';
import { EmptyHuntState, LocationErrorState } from './HuntStates';
import { NeonMapCanvas } from './NeonMapCanvas';
import { useHuntLocation } from './useHuntLocation';

type FilterChip = 'all' | 'hotzone' | Category;

const FILTERS: { key: FilterChip; label: string; icon?: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'all', label: 'category.all', icon: 'sparkles' },
  { key: 'hotzone', label: 'category.hotzone', icon: 'flame' },
  { key: 'story', label: 'category.story', icon: 'chatbubble-ellipses-outline' },
  { key: 'scenery', label: 'category.scenery', icon: 'image-outline' },
  { key: 'food', label: 'category.food', icon: 'cafe-outline' },
];

export function MapScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { bottom } = useSafeAreaInsets();
  const tabBarClearance = bottom + BOTTOM_TAB_BAR_GAP + BOTTOM_TAB_BAR_HEIGHT;
  const {
    fix,
    status: locStatus,
    errorMessage: locError,
    refresh: retryLocation,
  } = useHuntLocation(true);

  const pins = useAppSelector((s) => s.nep.pins);
  const policy = useAppSelector((s) => s.nep.policy) ?? DEFAULT_POLICY;
  const pinsFromCache = useAppSelector((s) => s.nep.pinsFromCache);
  const nearbyOnline = useAppSelector((s) => s.nep.nearbyOnline);
  const unlockedById = useAppSelector((s) => s.nep.unlockedById);
  const nearbyRequest = useAppSelector((s) => s.nep.requests[Operation.Nearby]);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterChip>('all');
  const [viewCenter, setViewCenter] = useState<Coordinates | null>(null);
  const [zoomMeters, setZoomMeters] = useState(1_600);
  const [selectedPin, setSelectedPin] = useState<Pin | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [showZoneSheet, setShowZoneSheet] = useState(false);
  const [sheetMode, setSheetMode] = useState<'all' | 'zone'>('all');
  const [pickerPins, setPickerPins] = useState<Pin[]>([]);
  const [emptyMinimized, setEmptyMinimized] = useState(false);
  const [searchingPlace, setSearchingPlace] = useState(false);
  const [placeResults, setPlaceResults] = useState<
    { id: string; name: string; latitude: number; longitude: number }[]
  >([]);

  useFocusEffect(
    useCallback(() => {
      setSelectedPin(null);
    }, [])
  );

  useEffect(() => {
    void dispatch(loadPolicy()).catch(() => undefined);
  }, [dispatch]);

  useEffect(() => {
    if (!fix) return;
    void dispatch(loadNearby({ latitude: fix.latitude, longitude: fix.longitude })).catch(
      () => undefined
    );
  }, [dispatch, fix]);

  const userCoord = useMemo(
    () => (fix ? { latitude: fix.latitude, longitude: fix.longitude } : null),
    [fix]
  );

  const effectiveCenter = useMemo(
    () => viewCenter ?? userCoord ?? { latitude: 10.7769, longitude: 106.7009 },
    [userCoord, viewCenter]
  );

  const livePinsWithDistance = useMemo(() => {
    const base = userCoord;
    return pins.map((pin) => ({
      ...pin,
      distance_m: base ? haversineMeters(base, pin) : pin.distance_m,
    }));
  }, [pins, userCoord]);

  const filteredPins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return livePinsWithDistance.filter((pin) => {
      if (activeFilter !== 'all' && activeFilter !== 'hotzone' && pin.category !== activeFilter) {
        return false;
      }
      if (!q) return true;
      const catLabel = t(getCategoryMeta(pin.category).label).toLowerCase();
      return (
        pin.hint.toLowerCase().includes(q) ||
        pin.category.toLowerCase().includes(q) ||
        catLabel.includes(q)
      );
    });
  }, [activeFilter, livePinsWithDistance, searchQuery, t]);

  const hotZones = useMemo(
    () => buildHotZones(filteredPins, userCoord ?? effectiveCenter, t),
    [effectiveCenter, filteredPins, userCoord, t]
  );

  const sortedFilteredPins = useMemo(
    () => [...filteredPins].sort((a, b) => a.distance_m - b.distance_m),
    [filteredPins]
  );

  const nearestZone = hotZones[0] ?? null;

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

  function handlePinPress(pin: Pin) {
    setSelectedPin(pin);
    setSelectedZoneId(null);
    const nearbyCluster = filteredPins
      .filter((candidate) => haversineMeters(pin, candidate) <= 45)
      .sort((a, b) => a.distance_m - b.distance_m);
    if (nearbyCluster.length >= 2) {
      setPickerPins(nearbyCluster);
      return;
    }
    openPin(pin);
  }

  function handleRecenter() {
    if (userCoord) {
      setViewCenter(userCoord);
      setZoomMeters(1_600);
      void dispatch(loadNearby(userCoord, { force: true })).catch(() => undefined);
    }
  }

  function handleReloadGpsMap() {
    retryLocation();
    if (userCoord) {
      setViewCenter(userCoord);
      void dispatch(loadNearby(userCoord, { force: true })).catch(() => undefined);
    }
  }

  async function handleSearchSubmit() {
    const q = searchQuery.trim();
    if (!q) {
      setPlaceResults([]);
      return;
    }
    setSearchingPlace(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=4&countrycodes=vn&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        headers: { 'Accept-Language': 'vi,en', 'User-Agent': 'NepApp/1.0' },
      });
      const json = (await res.json()) as {
        place_id: number;
        display_name: string;
        lat: string;
        lon: string;
      }[];
      const mapped = (Array.isArray(json) ? json : [])
        .map((item) => ({
          id: String(item.place_id),
          name: item.display_name,
          latitude: Number.parseFloat(item.lat),
          longitude: Number.parseFloat(item.lon),
        }))
        .filter((item) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude));

      if (mapped.length > 0) {
        setPlaceResults(mapped);
      } else {
        setPlaceResults([]);
        if (sortedFilteredPins[0]) {
          setViewCenter({
            latitude: sortedFilteredPins[0].latitude,
            longitude: sortedFilteredPins[0].longitude,
          });
          setZoomMeters(700);
        }
      }
    } catch {
      setPlaceResults([]);
      if (sortedFilteredPins[0]) {
        setViewCenter({
          latitude: sortedFilteredPins[0].latitude,
          longitude: sortedFilteredPins[0].longitude,
        });
        setZoomMeters(700);
      }
    } finally {
      setSearchingPlace(false);
    }
  }

  function handleSelectPlace(place: { latitude: number; longitude: number }) {
    const next = { latitude: place.latitude, longitude: place.longitude };
    setPlaceResults([]);
    setSearchQuery('');
    setViewCenter(next);
    setZoomMeters(1_200);
    void dispatch(loadNearby(next, { force: true })).catch(() => undefined);
  }

  if (locStatus === 'denied' || locStatus === 'services_disabled' || locStatus === 'error') {
    return <LocationErrorState message={locError} onRetry={retryLocation} />;
  }

  const loadingNearby = nearbyRequest?.status === RequestStatus.Loading && pins.length === 0;
  const highlightZone = hotZones.find((zone) => zone.id === selectedZoneId) ?? nearestZone;

  return (
    <View style={styles.root}>
      <NeonMapCanvas
        attributionBottomInset={bottom}
        userLocation={userCoord}
        viewCenter={effectiveCenter}
        pins={filteredPins}
        hotZones={hotZones}
        selectedPinId={selectedPin?.id ?? null}
        selectedZoneId={highlightZone?.id ?? null}
        metersPerScreenWidth={zoomMeters}
        showRouteLine={Boolean(selectedPin)}
        unlockRadiusM={policy.unlock_radius_m}
        onPanBy={(dLat, dLon) =>
          setViewCenter((prev) => {
            const base = prev ?? effectiveCenter;
            return { latitude: base.latitude + dLat, longitude: base.longitude + dLon };
          })
        }
        onZoomChange={setZoomMeters}
        onSelectPin={handlePinPress}
        onSelectZone={(zone) => {
          setSelectedZoneId(zone.id);
          setViewCenter(zone.center);
          setSheetMode('zone');
          setShowZoneSheet(true);
        }}
      />

      <View pointerEvents="none" style={[styles.systemNavBackdrop, { height: bottom }]} />

      {/* Top Overlay: Search + Filter Chips + Policy Banner */}
      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Pressable onPress={() => void handleSearchSubmit()} hitSlop={8}>
              {searchingPlace ? (
                <ActivityIndicator size="small" color={palette.pink} />
              ) : (
                <Ionicons name="search-outline" size={18} color={palette.muted} />
              )}
            </Pressable>
            <TextInput
              value={searchQuery}
              onChangeText={(text) => {
                setSearchQuery(text);
                if (!text.trim()) setPlaceResults([]);
              }}
              onSubmitEditing={() => void handleSearchSubmit()}
              placeholder={t('map.search')}
              placeholderTextColor={palette.subtle}
              style={styles.searchInput}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <Pressable
                accessibilityLabel={t('empty.clearSearch')}
                onPress={() => {
                  setSearchQuery('');
                  setPlaceResults([]);
                }}
                hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={palette.muted} />
              </Pressable>
            )}
          </View>
          <Pressable
            onPress={handleReloadGpsMap}
            accessibilityLabel={t('map.reloadGps')}
            style={styles.iconPill}>
            <Ionicons name="refresh-outline" size={20} color={palette.text} />
          </Pressable>
        </View>

        {placeResults.length > 0 && (
          <View style={styles.searchDropdown}>
            {placeResults.map((place) => (
              <Pressable
                key={place.id}
                onPress={() => handleSelectPlace(place)}
                style={styles.searchResultRow}>
                <Ionicons name="location-outline" size={16} color={palette.pinkText} />
                <Text numberOfLines={2} style={styles.searchResultText}>
                  {place.name}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}>
          {FILTERS.map((chip) => {
            const active = activeFilter === chip.key;
            return (
              <Pressable
                key={chip.key}
                onPress={() => setActiveFilter(chip.key)}
                style={[styles.chip, active && styles.chipActive]}>
                {chip.icon && (
                  <Ionicons
                    name={chip.icon}
                    size={13}
                    color={active ? palette.text : palette.muted}
                  />
                )}
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {t(chip.label)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Unlock rule pill + Offline/Cache banner */}
        <View style={styles.statusPills}>
          <View style={styles.ruleBadge}>
            <Ionicons name="lock-open-outline" size={12} color={palette.cyan} />
            <Text style={styles.ruleBadgeText}>
              {t('map.range', { radius: policy.unlock_radius_m, accuracy: policy.max_accuracy_m })}
            </Text>
          </View>

          {(pinsFromCache || nearbyOnline === false) && (
            <Pressable
              onPress={() =>
                userCoord &&
                void dispatch(loadNearby(userCoord, { force: true })).catch(() => undefined)
              }
              style={styles.offlineBadge}>
              <Ionicons name="cloud-offline-outline" size={12} color={palette.gold} />
              <Text style={styles.offlineText}>{t('map.cached')}</Text>
            </Pressable>
          )}
        </View>
      </SafeAreaView>

      {/* Right Floating Map Controls */}
      <View
        pointerEvents="box-none"
        style={[styles.mapControls, { bottom: tabBarClearance + 110 }]}>
        <Pressable
          onPress={() => setZoomMeters((z) => Math.max(400, z * 0.7))}
          style={styles.controlBtn}
          accessibilityLabel={t('map.zoomIn')}>
          <Ionicons name="add" size={20} color={palette.text} />
        </Pressable>
        <Pressable
          onPress={() => setZoomMeters((z) => Math.min(6000, z * 1.4))}
          style={styles.controlBtn}
          accessibilityLabel={t('map.zoomOut')}>
          <Ionicons name="remove" size={20} color={palette.text} />
        </Pressable>
        <Pressable
          onPress={handleRecenter}
          style={[styles.controlBtn, styles.recenterBtn]}
          accessibilityLabel={t('map.recenter')}>
          <Ionicons name="locate" size={20} color={palette.cyan} />
        </Pressable>
      </View>

      {/* Bottom Floating Card: Nearest Hot Zone or Empty/Loading */}
      <View pointerEvents="box-none" style={[styles.bottomDock, { bottom: tabBarClearance + 16 }]}>
        {loadingNearby ? (
          <View style={styles.loadingBanner}>
            <ActivityIndicator color={palette.pink} />
            <Text style={styles.loadingText}>{t('map.scanning')}</Text>
          </View>
        ) : filteredPins.length === 0 ? (
          emptyMinimized ? (
            <Pressable onPress={() => setEmptyMinimized(false)} style={styles.emptyMiniPill}>
              <View style={styles.emptyMiniLeft}>
                <Ionicons name="radio-outline" size={16} color={palette.purple} />
                <Text style={styles.emptyMiniText}>{t('empty.nearby')}</Text>
              </View>
              <View style={styles.emptyMiniRight}>
                <Text style={styles.emptyMiniAction}>{t('empty.expand')}</Text>
                <Ionicons name="chevron-up" size={16} color={palette.pinkText} />
              </View>
            </Pressable>
          ) : (
            <EmptyHuntState
              title={t('empty.nearby')}
              body={pins.length === 0 ? t('empty.noGems') : t('empty.noFilters')}
              primaryLabel={pins.length === 0 ? t('empty.first') : t('empty.clearFilters')}
              onPrimary={() => {
                if (pins.length === 0) {
                  router.push('/hunt/drop');
                } else {
                  setSearchQuery('');
                  setActiveFilter('all');
                }
              }}
              secondaryLabel={t('map.refresh')}
              onSecondary={handleRecenter}
              onMinimize={() => setEmptyMinimized(true)}
            />
          )
        ) : sortedFilteredPins.length > 0 ? (
          <View style={styles.hotZoneCard}>
            <View style={styles.hotZoneLeft}>
              <View style={styles.hotZoneBadgeRow}>
                <View style={styles.hotZoneIconCircle}>
                  <Ionicons name="flame" size={16} color={palette.pink} />
                </View>
                <View style={styles.hotZoneMeta}>
                  <Text style={styles.hotZoneEyebrow}>{t('map.nearbyBannerTitle')}</Text>
                  <Text style={styles.hotZoneTitle}>
                    {t('map.liveCount', { count: sortedFilteredPins.length })}
                  </Text>
                </View>
              </View>
            </View>

            <Pressable
              onPress={() => {
                setSheetMode('all');
                setShowZoneSheet(true);
              }}
              style={styles.goButtonWrap}>
              <LinearGradient
                colors={[palette.pink, palette.purple]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.goButton}>
                <Ionicons name="eye-outline" size={15} color={palette.text} />
                <Text style={styles.goButtonText}>{t('map.view')}</Text>
              </LinearGradient>
            </Pressable>
          </View>
        ) : null}
      </View>

      <GemPickerModal
        visible={pickerPins.length >= 2}
        pins={pickerPins}
        unlockedById={unlockedById}
        unlockRadiusM={policy.unlock_radius_m}
        onClose={() => setPickerPins([])}
        onSelect={(pin) => {
          setPickerPins([]);
          openPin(pin);
        }}
      />

      {/* Gem List / Hot Zone Bottom Sheet Modal */}
      <Modal
        visible={
          showZoneSheet &&
          (sheetMode === 'all' ? sortedFilteredPins.length > 0 : Boolean(highlightZone))
        }
        transparent
        animationType="slide"
        onRequestClose={() => setShowZoneSheet(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setShowZoneSheet(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            {(() => {
              const isZoneSheet = sheetMode === 'zone' && highlightZone;
              const sheetPins = isZoneSheet
                ? [...highlightZone.pins].sort((a, b) => a.distance_m - b.distance_m)
                : sortedFilteredPins;
              const sheetSeededCount = sheetPins.filter((p) => p.seeded).length;

              return (
                <>
                  <View style={styles.sheetHandle} />
                  <View style={styles.sheetHeader}>
                    <View style={styles.sheetBadge}>
                      <Ionicons name="flame" size={12} color={palette.pink} />
                      <Text style={styles.sheetBadgeText}>
                        {isZoneSheet ? t('map.zoneBadge') : t('map.nearbyBannerTitle')}
                      </Text>
                    </View>
                    <Pressable
                      accessibilityLabel={t('alerts.actions.close')}
                      onPress={() => setShowZoneSheet(false)}
                      hitSlop={10}>
                      <Ionicons name="close" size={22} color={palette.muted} />
                    </Pressable>
                  </View>

                  <Text style={styles.sheetTitle}>
                    {isZoneSheet
                      ? highlightZone.name
                      : t('map.liveCount', { count: sheetPins.length })}
                  </Text>
                  {isZoneSheet ? (
                    <Text style={styles.sheetSub}>
                      {t('map.walk', {
                        district: highlightZone.district,
                        distance: formatDistance(highlightZone.distanceM),
                        minutes: Math.max(1, Math.round(highlightZone.distanceM / 75)),
                      })}
                    </Text>
                  ) : (
                    <Text style={styles.sheetSub}>{t('discovery.within')}</Text>
                  )}

                  <View style={styles.statsRow}>
                    <View style={styles.statBox}>
                      <Text style={styles.statValue}>{sheetPins.length}</Text>
                      <Text style={styles.statLabel}>{t('map.active')}</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={[styles.statValue, { color: palette.gold }]}>
                        {sheetSeededCount}
                      </Text>
                      <Text style={styles.statLabel}>{t('map.official')}</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={[styles.statValue, { color: palette.cyan }]}>
                        ≤{policy.unlock_radius_m}m
                      </Text>
                      <Text style={styles.statLabel}>{t('map.radius')}</Text>
                    </View>
                  </View>

                  <Text style={styles.sectionLabel}>{t('map.featured')}</Text>
                  <ScrollView style={styles.zoneGemList} showsVerticalScrollIndicator={false}>
                    {sheetPins.map((pin) => {
                      const meta = getCategoryMeta(pin.category);
                      const unlocked = Boolean(unlockedById[pin.id]);
                      return (
                        <Pressable
                          key={pin.id}
                          onPress={() => {
                            setShowZoneSheet(false);
                            openPin(pin);
                          }}
                          style={styles.zoneGemRow}>
                          <View
                            style={[
                              styles.zoneGemIcon,
                              { backgroundColor: meta.bg, borderColor: meta.border },
                            ]}>
                            <Ionicons
                              name={unlocked ? 'lock-open-outline' : 'lock-closed-outline'}
                              size={16}
                              color={meta.color}
                            />
                          </View>
                          <View style={styles.zoneGemInfo}>
                            <Text numberOfLines={1} style={styles.zoneGemHint}>
                              {pin.hint || t('common.unknownMessage')}
                            </Text>
                            <Text style={styles.zoneGemMeta}>
                              {t(meta.label)} · {formatRemainingTime(pin.expires_at)}
                              {pin.seeded ? ` · ${t('common.official')}` : ''}
                            </Text>
                          </View>
                          <Text style={styles.zoneGemDist}>{formatDistance(pin.distance_m)}</Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </>
              );
            })()}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  systemNavBackdrop: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: palette.panel,
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    gap: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  searchBox: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(18, 13, 33, 0.92)',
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
  iconPill: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(18, 13, 33, 0.92)',
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: {
    gap: 8,
    paddingRight: 16,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(18, 13, 33, 0.9)',
    borderWidth: 1,
    borderColor: palette.border,
  },
  chipActive: {
    backgroundColor: 'rgba(155, 107, 255, 0.28)',
    borderColor: palette.pink,
  },
  chipText: {
    color: palette.muted,
    fontSize: 12.5,
    fontWeight: '600',
  },
  chipTextActive: {
    color: palette.text,
  },
  searchDropdown: {
    borderRadius: 16,
    backgroundColor: 'rgba(18, 13, 33, 0.96)',
    borderWidth: 1,
    borderColor: palette.border,
    overflow: 'hidden',
  },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  searchResultText: {
    flex: 1,
    color: palette.text,
    fontSize: 13,
    lineHeight: 18,
  },
  statusPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ruleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(16, 12, 29, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(51, 209, 235, 0.3)',
  },
  ruleBadgeText: {
    color: '#d4f6fc',
    fontSize: 11,
    fontWeight: '600',
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(35, 25, 16, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(247, 202, 69, 0.45)',
  },
  offlineText: {
    color: palette.gold,
    fontSize: 11,
    fontWeight: '600',
  },
  mapControls: {
    position: 'absolute',
    right: 16,
    gap: 8,
  },
  controlBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(18, 13, 33, 0.92)',
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recenterBtn: {
    borderColor: 'rgba(51, 209, 235, 0.45)',
  },
  bottomDock: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
  loadingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: 'rgba(22, 16, 37, 0.94)',
    borderWidth: 1,
    borderColor: palette.border,
  },
  loadingText: {
    color: palette.text,
    fontSize: 13.5,
    fontWeight: '600',
  },
  emptyMiniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: 'rgba(22, 16, 37, 0.94)',
    borderWidth: 1,
    borderColor: palette.border,
  },
  emptyMiniLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emptyMiniText: {
    color: palette.text,
    fontSize: 13.5,
    fontWeight: '700',
  },
  emptyMiniRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  emptyMiniAction: {
    color: palette.pinkText,
    fontSize: 12.5,
    fontWeight: '700',
  },
  hotZoneCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 14,
    borderRadius: 22,
    backgroundColor: 'rgba(22, 16, 37, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(245, 76, 168, 0.38)',
  },
  hotZoneLeft: {
    flex: 1,
  },
  hotZoneBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hotZoneIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(245, 76, 168, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(245, 76, 168, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotZoneMeta: {
    flex: 1,
    gap: 2,
  },
  hotZoneEyebrow: {
    color: palette.pinkText,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  hotZoneTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '800',
  },
  hotZoneSub: {
    color: palette.muted,
    fontSize: 12,
  },
  goButtonWrap: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  goButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  goButtonText: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 4, 12, 0.65)',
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
    paddingBottom: 28,
    maxHeight: '78%',
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.border,
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sheetBadge: {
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
  sheetBadgeText: {
    color: palette.pinkText,
    fontSize: 11,
    fontWeight: '800',
  },
  sheetTitle: {
    color: palette.text,
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  sheetSub: {
    color: palette.muted,
    fontSize: 13,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  statBox: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: palette.panelElevated,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 12,
    gap: 3,
  },
  statValue: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    color: palette.muted,
    fontSize: 11,
  },
  sectionLabel: {
    color: '#dcd3ee',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
  },
  zoneGemList: {
    maxHeight: 200,
    marginBottom: 16,
  },
  zoneGemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    marginBottom: 8,
  },
  zoneGemIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoneGemInfo: {
    flex: 1,
    gap: 2,
  },
  zoneGemHint: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  zoneGemMeta: {
    color: palette.muted,
    fontSize: 12,
  },
  zoneGemDist: {
    color: palette.pinkText,
    fontSize: 13,
    fontWeight: '800',
  },
});

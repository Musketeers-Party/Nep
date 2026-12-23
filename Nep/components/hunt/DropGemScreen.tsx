import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { uuidv7 } from 'uuidv7';

import { Action, AmbientGlow, palette, typography } from '~/components/onboarding/UI';
import { createGem } from '~/store/gems';
import { useAppDispatch, useAppSelector } from '~/store/store';
import { ApiCode } from '~/types/api';
import { type Category, type CreatedGem, GemLimits } from '~/types/gems';
import type { Timestamp, UUID } from '~/types/shared';
import { ApiError } from '~/utils/api';
import { DEFAULT_POLICY, formatRemainingTime, validateFix } from './geo';
import { CATEGORY_META } from './huntData';
import { LocationErrorState } from './HuntStates';
import { trackPostResult } from './huntTelemetry';
import { NeonMapCanvas } from './NeonMapCanvas';
import { useHuntLocation } from './useHuntLocation';

type ComposerMode = 'text' | 'voice' | 'image';
type TtlOption = '24h' | '7d';

const FALLBACK_CENTER = { latitude: 10.7769, longitude: 106.7009 };

export function DropGemScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const {
    fix,
    status: locStatus,
    errorMessage: locError,
    refresh: refreshLocation,
    getFreshFix,
  } = useHuntLocation(true);

  const policy = useAppSelector((s) => s.nep.policy) ?? DEFAULT_POLICY;
  const pass = useAppSelector((s) => s.nep.pass);
  const hasPro = pass?.plan === 'pro';

  const [mode, setMode] = useState<ComposerMode>('text');
  const [category, setCategory] = useState<Category>('story');
  const [message, setMessage] = useState('');
  const [ttl, setTtl] = useState<TtlOption>('24h');
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [createdGem, setCreatedGem] = useState<CreatedGem | null>(null);

  // Reuse the same request_id when retrying a failed submission so the server deduplicates safely.
  const requestIdRef = useRef<UUID>(uuidv7() as UUID);

  const userCoord = useMemo(
    () => (fix ? { latitude: fix.latitude, longitude: fix.longitude } : null),
    [fix]
  );

  if (locStatus === 'denied' || locStatus === 'services_disabled' || locStatus === 'error') {
    return <LocationErrorState message={locError} onRetry={refreshLocation} />;
  }

  function resetComposer() {
    requestIdRef.current = uuidv7() as UUID;
    setCreatedGem(null);
    setMessage('');
    setErrorText(null);
    setMode('text');
  }

  async function handleSubmit() {
    const trimmed = message.trim();
    if (!trimmed) {
      setErrorText('Hãy viết một lời nhắn trước khi thả Gem.');
      return;
    }
    if (trimmed.includes('\0') || Array.from(trimmed).length > GemLimits.maxMessageLength) {
      setErrorText(`Lời nhắn tối đa ${GemLimits.maxMessageLength} ký tự.`);
      return;
    }

    setSubmitting(true);
    setErrorText(null);
    const reqId = requestIdRef.current;

    try {
      const freshFix = await getFreshFix();
      const check = validateFix(freshFix, policy);
      if (!check.ok) {
        setErrorText(check.message);
        setSubmitting(false);
        return;
      }

      const expiresAt =
        ttl === '7d' && hasPro
          ? (new Date(Date.now() + 7 * 86_400_000).toISOString() as Timestamp)
          : undefined;

      const created = await dispatch(
        createGem({
          request_id: reqId,
          fix: freshFix,
          category,
          message: trimmed,
          expires_at: expiresAt,
        })
      );
      trackPostResult(reqId, 'created');
      setCreatedGem(created);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === ApiCode.NetworkError) {
          trackPostResult(reqId, 'network_error');
          setErrorText('Mất kết nối mạng. Bản nháp vẫn được giữ, bạn có thể thử lại.');
        } else if (err.status && err.status >= 500) {
          trackPostResult(reqId, 'server_error');
          setErrorText('Máy chủ tạm bận. Bản nháp vẫn được giữ, hãy thử lại sau.');
        } else {
          trackPostResult(reqId, 'expected_rejection');
          const msg = err.message?.toLowerCase() ?? '';
          if (msg.includes('outside approved')) {
            const coordText = fix
              ? ` (${fix.latitude.toFixed(5)}, ${fix.longitude.toFixed(5)})`
              : '';
            setErrorText(
              `Vị trí hiện tại${coordText} nằm ngoài khu vực được phép thả Gem. Hãy thêm tọa độ này vào bảng nep.zones trên Supabase để test.`
            );
          } else {
            setErrorText(err.message || 'Không thể thả Gem tại vị trí này.');
          }
        }
      } else {
        setErrorText(err instanceof Error ? err.message : 'Không thể lấy vị trí GPS chính xác.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  // Screen 3: Gem đã được giấu! (Confirmation)
  if (createdGem) {
    return (
      <SafeAreaView style={styles.safe}>
        <AmbientGlow color="#b8349d" secondaryColor="#5b3cc4" cy="36%" opacity={0.34} />
        <View style={styles.successWrap}>
          <View style={styles.heroStage}>
            <Image
              source={require('~/assets/onboarding/pin.png')}
              style={styles.heroPin}
              resizeMode="contain"
            />
            <LinearGradient
              pointerEvents="none"
              colors={[
                'rgba(11,7,20,0.82)',
                'rgba(11,7,20,0)',
                'rgba(11,7,20,0)',
                'rgba(11,7,20,0.94)',
              ]}
              locations={[0, 0.2, 0.8, 1]}
              style={StyleSheet.absoluteFill}
            />
          </View>

          <Text style={[typography.title, typography.center]}>Gem đã được giấu!</Text>
          <Text style={[typography.body, typography.center, styles.successSub]}>
            Lời nhắn của bạn đang phát sáng tại vị trí hiện tại. Chỉ ai đến tận nơi mới đọc được.
          </Text>

          <View style={styles.expiryPill}>
            <Ionicons name="hourglass-outline" size={14} color={palette.gold} />
            <Text style={styles.expiryPillText}>{formatRemainingTime(createdGem.expires_at)}</Text>
          </View>

          <View style={styles.infoPanel}>
            <Ionicons name="sparkles-outline" size={18} color={palette.purple} />
            <Text style={styles.infoPanelText}>
              Gem nhận nhiều Good sẽ sống lâu hơn. Gem bị chấm Trap sẽ nhanh tan biến.
            </Text>
          </View>

          <View style={styles.successActions}>
            <Action
              title="Xem trên bản đồ"
              icon="map-outline"
              onPress={() => router.replace('/(drawer)/(tabs)')}
            />
            <Action title="Thả thêm một Gem" kind="link" onPress={resetComposer} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const charCount = Array.from(message).length;
  const accuracyOk = fix ? fix.accuracy_m <= policy.max_accuracy_m : false;

  return (
    <SafeAreaView style={styles.safe}>
      <AmbientGlow color="#9b2f7e" secondaryColor="#4f267d" cy="22%" opacity={0.26} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.closeBtn} hitSlop={8}>
            <Ionicons name="close" size={20} color={palette.text} />
          </Pressable>
          <Text style={styles.headerTitle}>Thả Gem</Text>
          <Pressable onPress={refreshLocation} style={styles.closeBtn} hitSlop={8}>
            <Ionicons name="locate-outline" size={18} color={palette.cyan} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* Mini-map preview + GPS accuracy pill */}
          <View style={styles.miniMapCard}>
            <NeonMapCanvas
              userLocation={userCoord}
              viewCenter={userCoord ?? FALLBACK_CENTER}
              pins={[]}
              interactive={false}
              metersPerScreenWidth={450}
              height={118}
            />
            <View style={styles.gpsOverlay}>
              <View style={[styles.gpsPill, !accuracyOk && styles.gpsPillWarn]}>
                <Ionicons
                  name="location"
                  size={12}
                  color={accuracyOk ? palette.cyan : palette.gold}
                />
                <Text style={styles.gpsPillText}>
                  {fix
                    ? `Vị trí hiện tại · chính xác ±${Math.round(fix.accuracy_m)}m`
                    : 'Đang lấy tọa độ GPS...'}
                </Text>
              </View>
            </View>
          </View>

          {/* Mode Tabs (Chữ / Giọng nói / Hình ảnh) */}
          <View style={styles.modeRow}>
            <Pressable
              onPress={() => setMode('text')}
              style={[styles.modeTab, mode === 'text' && styles.modeTabActive]}>
              <Text style={[styles.modeTabText, mode === 'text' && styles.modeTabTextActive]}>
                T Chữ
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setMode('voice')}
              style={[styles.modeTab, mode === 'voice' && styles.modeTabActive]}>
              <Ionicons
                name="mic-outline"
                size={14}
                color={mode === 'voice' ? palette.text : palette.muted}
              />
              <Text style={[styles.modeTabText, mode === 'voice' && styles.modeTabTextActive]}>
                Giọng nói
              </Text>
              <Ionicons name="ribbon" size={12} color={palette.gold} />
            </Pressable>
            <Pressable
              onPress={() => setMode('image')}
              style={[styles.modeTab, mode === 'image' && styles.modeTabActive]}>
              <Ionicons
                name="image-outline"
                size={14}
                color={mode === 'image' ? palette.text : palette.muted}
              />
              <Text style={[styles.modeTabText, mode === 'image' && styles.modeTabTextActive]}>
                Hình ảnh
              </Text>
              <Ionicons name="ribbon" size={12} color={palette.gold} />
            </Pressable>
          </View>

          {mode !== 'text' ? (
            <View style={styles.premiumPreview}>
              <View style={styles.premiumBadge}>
                <Ionicons name="ribbon" size={12} color={palette.gold} />
                <Text style={styles.premiumBadgeText}>NÉP PREMIUM</Text>
              </View>
              <Text style={styles.premiumTitle}>
                {mode === 'voice'
                  ? 'Gem giọng nói đang phát triển'
                  : 'Gem hình ảnh yêu cầu Pro Pass'}
              </Text>
              <Text style={styles.premiumSub}>
                Phiên bản thử nghiệm ưu tiên lời nhắn chữ để đảm bảo tải nhanh và riêng tư.
              </Text>
              <Pressable onPress={() => setMode('text')} style={styles.backToTextBtn}>
                <Text style={styles.backToTextLabel}>Chuyển sang soạn chữ</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {/* Message Composer Box */}
              <View style={styles.composerBox}>
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  maxLength={GemLimits.maxMessageLength}
                  placeholder="Góc này chiều nào cũng có nắng xiên qua giàn hoa giấy. Ngồi đợi hoàng hôn rồi kể mình nghe bạn đã nghĩ gì nhé."
                  placeholderTextColor={palette.subtle}
                  style={styles.textInput}
                  textAlignVertical="top"
                />
                <View style={styles.composerFooter}>
                  <View style={styles.anonRow}>
                    <Ionicons name="eye-off-outline" size={13} color={palette.muted} />
                    <Text style={styles.anonText}>Không ký tên · ẩn danh</Text>
                  </View>
                  <Text
                    style={[
                      styles.charCount,
                      charCount >= GemLimits.maxMessageLength && { color: palette.pinkText },
                    ]}>
                    {charCount}/{GemLimits.maxMessageLength}
                  </Text>
                </View>
              </View>

              {/* Category Chips */}
              <Text style={styles.sectionLabel}>Danh mục</Text>
              <View style={styles.categoryRow}>
                {policy.categories.map((cat) => {
                  const meta = CATEGORY_META[cat] ?? CATEGORY_META.other;
                  const active = category === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setCategory(cat)}
                      style={[
                        styles.catChip,
                        active && { backgroundColor: meta.bg, borderColor: meta.color },
                      ]}>
                      <Ionicons
                        name={meta.icon}
                        size={14}
                        color={active ? meta.color : palette.muted}
                      />
                      <Text style={[styles.catChipText, active && { color: palette.text }]}>
                        {meta.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}

          {/* Thời gian tồn tại */}
          <Text style={styles.sectionLabel}>Thời gian tồn tại</Text>
          <View style={styles.ttlRow}>
            <Pressable
              onPress={() => setTtl('24h')}
              style={[styles.ttlCard, ttl === '24h' && styles.ttlCardActive]}>
              <Ionicons name="hourglass-outline" size={16} color={palette.cyan} />
              <Text style={styles.ttlTitle}>24 giờ</Text>
              <Text style={styles.ttlSub}>Miễn phí · Good giúp sống lâu hơn</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                // Without Pro, open the Premium screen that explains the 7-day option.
                if (hasPro) setTtl('7d');
                else router.push('/premium');
              }}
              style={[styles.ttlCard, ttl === '7d' && styles.ttlCardActive]}>
              <View style={styles.ttlHeaderRow}>
                <Ionicons name="infinite-outline" size={16} color={palette.gold} />
                <Ionicons name="ribbon" size={13} color={palette.gold} />
              </View>
              <Text style={styles.ttlTitle}>Bất tử 7 ngày</Text>
              <Text style={styles.ttlSub}>Gói Premium</Text>
            </Pressable>
          </View>

          {errorText && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle-outline" size={16} color={palette.gold} />
              <Text style={styles.errorText}>{errorText}</Text>
            </View>
          )}

          <View style={styles.submitWrap}>
            <Action
              title="Thả Gem tại đây"
              icon="sparkles-outline"
              busy={submitting}
              disabled={mode !== 'text'}
              onPress={handleSubmit}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 10,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: palette.text,
    fontSize: 17,
    fontWeight: '800',
  },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 28,
    gap: 14,
  },
  miniMapCard: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.panel,
  },
  gpsOverlay: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    alignItems: 'center',
  },
  gpsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(14, 10, 26, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(51, 209, 235, 0.4)',
  },
  gpsPillWarn: {
    borderColor: 'rgba(247, 202, 69, 0.5)',
  },
  gpsPillText: {
    color: palette.text,
    fontSize: 11.5,
    fontWeight: '700',
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeTab: {
    flex: 1,
    height: 40,
    borderRadius: 14,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  modeTabActive: {
    backgroundColor: 'rgba(155, 107, 255, 0.22)',
    borderColor: palette.pink,
  },
  modeTabText: {
    color: palette.muted,
    fontSize: 12.5,
    fontWeight: '700',
  },
  modeTabTextActive: {
    color: palette.text,
  },
  premiumPreview: {
    borderRadius: 20,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: 'rgba(247, 202, 69, 0.35)',
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(247, 202, 69, 0.14)',
  },
  premiumBadgeText: {
    color: palette.gold,
    fontSize: 10.5,
    fontWeight: '800',
  },
  premiumTitle: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  premiumSub: {
    color: palette.muted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  backToTextBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: 'rgba(155, 107, 255, 0.22)',
  },
  backToTextLabel: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '700',
  },
  composerBox: {
    borderRadius: 20,
    backgroundColor: palette.panel,
    borderWidth: 1.2,
    borderColor: 'rgba(245, 76, 168, 0.45)',
    padding: 14,
    minHeight: 150,
    justifyContent: 'space-between',
    gap: 10,
  },
  textInput: {
    color: palette.text,
    fontSize: 15,
    lineHeight: 22,
    minHeight: 104,
  },
  composerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
    paddingTop: 10,
  },
  anonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  anonText: {
    color: palette.muted,
    fontSize: 12,
  },
  charCount: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  sectionLabel: {
    color: '#dcd3ee',
    fontSize: 13.5,
    fontWeight: '700',
    marginTop: 2,
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
  },
  catChipText: {
    color: palette.muted,
    fontSize: 12.5,
    fontWeight: '700',
  },
  ttlRow: {
    flexDirection: 'row',
    gap: 10,
  },
  ttlCard: {
    flex: 1,
    borderRadius: 18,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 14,
    gap: 4,
  },
  ttlCardActive: {
    backgroundColor: 'rgba(155, 107, 255, 0.16)',
    borderColor: palette.pink,
  },
  ttlHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ttlTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  ttlSub: {
    color: palette.muted,
    fontSize: 11.5,
    lineHeight: 16,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(40, 28, 18, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(247, 202, 69, 0.4)',
  },
  errorText: {
    flex: 1,
    color: palette.gold,
    fontSize: 12.5,
    lineHeight: 18,
  },
  submitWrap: {
    marginTop: 4,
  },
  successWrap: {
    flex: 1,
    paddingHorizontal: 22,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  heroStage: {
    height: 210,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  heroPin: {
    width: 230,
    height: 210,
  },
  successSub: {
    maxWidth: 310,
  },
  expiryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: 'rgba(247, 202, 69, 0.35)',
    marginTop: 4,
  },
  expiryPillText: {
    color: palette.gold,
    fontSize: 12.5,
    fontWeight: '700',
  },
  infoPanel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 18,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    width: '100%',
    marginTop: 4,
  },
  infoPanelText: {
    flex: 1,
    color: '#dcd3ee',
    fontSize: 12.5,
    lineHeight: 18,
  },
  successActions: {
    width: '100%',
    gap: 6,
    marginTop: 10,
  },
});

import { useTranslation } from 'react-i18next';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppAlert } from '~/components/AppAlert';
import { Action, AmbientGlow, errorMessage, palette } from '~/components/onboarding/UI';
import { gemsApi } from '~/services';
import { rateGem, reportGem } from '~/store/gems';
import { useAppDispatch, useAppSelector } from '~/store/store';
import type { Choice, ReportInput } from '~/types/gems';
import type { UUID } from '~/types/shared';
import { DEFAULT_POLICY, formatRemainingTime } from './geo';
import { getCategoryMeta } from './huntData';
import { trackReportRecorded, trackVoteRecorded } from './huntTelemetry';
import { readSavedGems, saveGemToVault } from './vaultStorage';

const REPORT_REASONS: { reason: ReportInput['reason']; label: string; desc: string }[] = [
  { reason: 'unsafe', label: 'report.unsafe', desc: 'report.unsafeDetail' },
  { reason: 'spam', label: 'report.spam', desc: 'report.spamDetail' },
  { reason: 'abuse', label: 'report.abuse', desc: 'report.abuseDetail' },
  { reason: 'other', label: 'report.other', desc: 'report.otherDetail' },
];

export function UnlockedGemScreen() {
  const { t } = useTranslation();
  const showAlert = useAppAlert();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { id } = useLocalSearchParams<{ id: UUID }>();

  const detail = useAppSelector((s) => (id ? s.nep.unlockedById[id] : undefined));
  const policy = useAppSelector((s) => s.nep.policy) ?? DEFAULT_POLICY;

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [voting, setVoting] = useState<Choice | null>(null);
  const [saved, setSaved] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    if (!id) return;
    void readSavedGems().then((list) => {
      setSaved(list.some((item) => item.id === id));
    });
  }, [id]);

  useEffect(() => {
    if (!detail?.has_image || !id) return;
    let active = true;
    let objectUrl: string | null = null;
    void gemsApi
      .getGemImage(id)
      .then((blob) => {
        if (!active) return;
        const reader = new FileReader();
        reader.onloadend = () => {
          if (active && typeof reader.result === 'string') {
            setImageUri(reader.result);
          }
        };
        reader.readAsDataURL(blob);
      })
      .catch(() => undefined);

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [detail?.has_image, id]);

  if (!detail) {
    return (
      <SafeAreaView style={styles.emptySafe}>
        <Ionicons name="lock-closed-outline" size={34} color={palette.pink} />
        <Text style={styles.emptyTitle}>{t('unlocked.locked')}</Text>
        <Text style={styles.emptySub}>{t('unlocked.approach')}</Text>
        <View style={styles.emptyBtn}>
          <Action title={t('common.map')} onPress={() => router.replace('/(drawer)/(tabs)')} />
        </View>
      </SafeAreaView>
    );
  }

  const meta = getCategoryMeta(detail.category);
  const goodHours = Math.round(policy.good_delta_seconds / 3600);
  const trapHours = Math.abs(Math.round(policy.trap_delta_seconds / 3600));
  const remainingMs = Math.max(0, new Date(detail.expires_at).getTime() - nowMs);
  const baseTtlMs = Math.max(1, policy.base_ttl_seconds * 1000);
  const expiryPercent = Math.max(0, Math.min(100, (remainingMs / baseTtlMs) * 100));

  async function handleVote(choice: Choice) {
    if (!detail || voting || detail.rating) return;
    setVoting(choice);
    try {
      await dispatch(rateGem(detail.id, { choice }));
      setNowMs(Date.now());
      trackVoteRecorded(choice);
    } catch (err) {
      showAlert('ratingFailed', errorMessage(err));
    } finally {
      setVoting(null);
    }
  }

  async function handleSave() {
    if (!detail) return;
    await saveGemToVault(detail);
    setSaved(true);
  }

  async function handleReport(reason: ReportInput['reason']) {
    if (!detail || reporting) return;
    setReporting(true);
    try {
      await dispatch(reportGem(detail.id, { reason }));
      trackReportRecorded();
      setShowReport(false);
      showAlert('reportSent', 'reportThanks', { variant: 'success' });
    } catch (err) {
      showAlert('reportFailed', errorMessage(err));
    } finally {
      setReporting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <AmbientGlow color="#a83696" secondaryColor="#4f2888" cy="24%" opacity={0.28} />

      {/* Header */}
      <View style={styles.header}>
        <Pressable
          accessibilityLabel={t('alerts.actions.close')}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(drawer)/(tabs)'))}
          style={styles.headerBtn}
          hitSlop={8}>
          <Ionicons name="close" size={20} color={palette.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('unlocked.title')}</Text>
        <Pressable
          accessibilityLabel={t('unlocked.report')}
          onPress={() => setShowReport(true)}
          style={styles.headerBtn}
          hitSlop={8}>
          <Ionicons name="ellipsis-horizontal" size={18} color={palette.text} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Main Message Card (Figma Screen 5) */}
        <View style={styles.messageCard}>
          <View style={styles.cardTopRow}>
            <View style={[styles.catBadge, { backgroundColor: meta.bg, borderColor: meta.border }]}>
              <Text style={[styles.catBadgeText, { color: meta.color }]}>
                {meta.glyph} {t(meta.label)}
              </Text>
            </View>
            <View style={styles.hintRow}>
              <Ionicons name="location-outline" size={13} color={palette.muted} />
              <Text numberOfLines={1} style={styles.hintText}>
                {detail.hint || t('common.unknownSpot')}
              </Text>
            </View>
          </View>

          <Text style={styles.messageText}>“{detail.message}”</Text>

          {imageUri && (
            <Image source={{ uri: imageUri }} style={styles.gemImage} resizeMode="cover" />
          )}

          <View style={styles.authorRow}>
            <View style={styles.authorAvatar}>
              <Ionicons
                name={detail.seeded ? 'sparkles' : 'person-outline'}
                size={15}
                color={palette.purple}
              />
            </View>
            <View>
              <Text style={styles.authorName}>
                {detail.seeded ? t('common.official') : t('unlocked.stranger')}
              </Text>
            </View>
          </View>

          <View style={styles.expiryBox}>
            <View style={styles.expiryHeader}>
              <View style={styles.expiryLeft}>
                <Ionicons name="hourglass-outline" size={13} color={palette.cyan} />
                <Text style={styles.expiryText}>{formatRemainingTime(detail.expires_at)}</Text>
              </View>
            </View>
            <View style={styles.expiryTrack}>
              <View style={[styles.expiryFill, { width: `${expiryPercent}%` }]} />
            </View>
          </View>
        </View>

        {/* Good / Trap Vote Section (Figma Screen 5 & 6) */}
        <View style={styles.voteSection}>
          <Text style={styles.voteTitle}>{t('unlocked.vote')}</Text>
          <Text style={styles.voteSub}>{t('unlocked.voteBody')}</Text>

          <View style={styles.voteRow}>
            <Pressable
              disabled={Boolean(voting) || Boolean(detail.rating)}
              onPress={() => void handleVote('good')}
              style={[styles.voteBtn, detail.rating === 'good' && styles.voteBtnGoodActive]}>
              {voting === 'good' ? (
                <ActivityIndicator color={palette.cyan} size="small" />
              ) : (
                <>
                  <Ionicons
                    name="thumbs-up-outline"
                    size={20}
                    color={detail.rating === 'good' ? '#4ade80' : palette.text}
                  />
                  <Text style={styles.voteBtnTitle}>{t('common.good')}</Text>
                  <Text style={styles.voteBtnDelta}>
                    {t('unlocked.delta', { hours: `+${goodHours}` })}
                  </Text>
                </>
              )}
            </Pressable>

            <Pressable
              disabled={Boolean(voting) || Boolean(detail.rating)}
              onPress={() => void handleVote('trap')}
              style={[styles.voteBtn, detail.rating === 'trap' && styles.voteBtnTrapActive]}>
              {voting === 'trap' ? (
                <ActivityIndicator color={palette.pink} size="small" />
              ) : (
                <>
                  <Ionicons
                    name="warning-outline"
                    size={20}
                    color={detail.rating === 'trap' ? '#f87171' : palette.text}
                  />
                  <Text style={styles.voteBtnTitle}>{t('common.trap')}</Text>
                  <Text style={styles.voteBtnDelta}>
                    {t('unlocked.delta', { hours: `−${trapHours}` })}
                  </Text>
                </>
              )}
            </Pressable>
          </View>

          {detail.rating && (
            <View style={[styles.votedBanner, detail.rating === 'trap' && styles.votedBannerTrap]}>
              <Ionicons
                name="checkmark-circle"
                size={16}
                color={detail.rating === 'good' ? '#4ade80' : '#f87171'}
              />
              <Text
                style={[styles.votedBannerText, detail.rating === 'trap' && { color: '#fca5a5' }]}>
                {detail.rating === 'good'
                  ? t('unlocked.good', { hours: goodHours })
                  : t('unlocked.trap', { hours: trapHours })}
              </Text>
            </View>
          )}
        </View>

        {/* Bottom Actions: Save to Kho Gem & Report */}
        <View style={styles.bottomActions}>
          <Pressable onPress={() => void handleSave()} style={styles.vaultBtn}>
            <Ionicons
              name={saved ? 'bookmark' : 'bookmark-outline'}
              size={17}
              color={saved ? palette.pinkText : palette.text}
            />
            <Text style={styles.vaultBtnText}>
              {saved ? t('unlocked.saved') : t('unlocked.save')}
            </Text>
          </Pressable>

          <Pressable onPress={() => setShowReport(true)} style={styles.reportBtn}>
            <Ionicons name="flag-outline" size={16} color="#f87171" />
            <Text style={styles.reportBtnText}>{t('unlocked.report')}</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Report Modal */}
      <Modal
        visible={showReport}
        transparent
        animationType="slide"
        onRequestClose={() => setShowReport(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setShowReport(false)}>
          <Pressable style={styles.reportSheet} onPress={() => undefined}>
            <Text style={styles.reportTitle}>{t('report.title')}</Text>
            <Text style={styles.reportSub}>{t('report.body')}</Text>

            <View style={styles.reasonList}>
              {REPORT_REASONS.map((item) => (
                <Pressable
                  key={item.reason}
                  disabled={reporting}
                  onPress={() => void handleReport(item.reason)}
                  style={styles.reasonRow}>
                  <View style={styles.reasonBody}>
                    <Text style={styles.reasonLabel}>{t(item.label)}</Text>
                    <Text style={styles.reasonDesc}>{t(item.desc)}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={palette.muted} />
                </Pressable>
              ))}
            </View>

            <Action
              title={t('alerts.actions.close')}
              kind="link"
              onPress={() => setShowReport(false)}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  emptySafe: {
    flex: 1,
    backgroundColor: palette.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  emptyTitle: {
    color: palette.text,
    fontSize: 19,
    fontWeight: '800',
  },
  emptySub: {
    color: palette.muted,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyBtn: {
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 10,
  },
  headerBtn: {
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
    gap: 18,
  },
  messageCard: {
    borderRadius: 24,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: 'rgba(155, 107, 255, 0.35)',
    padding: 18,
    gap: 16,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  catBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  catBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  hintText: {
    color: palette.muted,
    fontSize: 12,
  },
  messageText: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 27,
  },
  gemImage: {
    width: '100%',
    height: 180,
    borderRadius: 16,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  authorAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(155, 107, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(155, 107, 255, 0.38)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorName: {
    color: palette.text,
    fontSize: 13.5,
    fontWeight: '700',
  },
  authorSub: {
    color: palette.muted,
    fontSize: 11.5,
  },
  expiryBox: {
    borderRadius: 14,
    backgroundColor: palette.panelElevated,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 12,
    gap: 8,
  },
  expiryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  expiryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  expiryText: {
    color: palette.cyan,
    fontSize: 12.5,
    fontWeight: '700',
  },
  expiryTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: '#251c3d',
    overflow: 'hidden',
  },
  expiryFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: palette.cyan,
  },
  voteSection: {
    gap: 8,
  },
  voteTitle: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '800',
  },
  voteSub: {
    color: palette.muted,
    fontSize: 12.5,
  },
  voteRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  voteBtn: {
    flex: 1,
    borderRadius: 18,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    paddingVertical: 16,
    alignItems: 'center',
    gap: 4,
  },
  voteBtnGoodActive: {
    backgroundColor: 'rgba(34, 197, 94, 0.14)',
    borderColor: '#4ade80',
  },
  voteBtnTrapActive: {
    backgroundColor: 'rgba(248, 113, 113, 0.14)',
    borderColor: '#f87171',
  },
  voteBtnTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '800',
  },
  voteBtnDelta: {
    color: palette.muted,
    fontSize: 11.5,
  },
  votedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(34, 197, 94, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.4)',
    marginTop: 4,
  },
  votedBannerTrap: {
    backgroundColor: 'rgba(248, 113, 113, 0.12)',
    borderColor: 'rgba(248, 113, 113, 0.4)',
  },
  votedBannerText: {
    flex: 1,
    color: '#86efac',
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '700',
  },
  bottomActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  vaultBtn: {
    flex: 1,
    height: 46,
    borderRadius: 15,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  vaultBtnText: {
    color: palette.text,
    fontSize: 13.5,
    fontWeight: '700',
  },
  reportBtn: {
    height: 46,
    paddingHorizontal: 18,
    borderRadius: 15,
    backgroundColor: 'rgba(248, 113, 113, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.25)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  reportBtnText: {
    color: '#f87171',
    fontSize: 13.5,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 4, 12, 0.7)',
    justifyContent: 'flex-end',
  },
  reportSheet: {
    backgroundColor: '#140e24',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    borderColor: palette.border,
    padding: 20,
    gap: 10,
  },
  reportTitle: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '800',
  },
  reportSub: {
    color: palette.muted,
    fontSize: 13,
    marginBottom: 4,
  },
  reasonList: {
    gap: 8,
    marginBottom: 6,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
  },
  reasonBody: {
    gap: 2,
  },
  reasonLabel: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  reasonDesc: {
    color: palette.muted,
    fontSize: 12,
  },
});

// Contribution record: ../../../AI_ASSISTANCE.md.
import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useAppDispatch } from '~/store/store';
import { changeUsername } from '~/store/users';
import { ApiError } from '~/utils/api';
import { supabase } from '~/utils/supabase';

import { useOnboarding } from './Onboarding';
import { Action, AmbientGlow, BackButton, errorMessage, Page, palette, typography } from './UI';

const colors = [
  { label: 'Hồng', value: '#f54ca8', gradientEnd: '#6e5cff' },
  { label: 'Tím', value: '#9b6bff', gradientEnd: '#5a3ec8' },
  { label: 'Lam', value: '#4d7cff', gradientEnd: '#3548b8' },
  { label: 'Xanh ngọc', value: '#33d1eb', gradientEnd: '#3578e5' },
  { label: 'Vàng', value: '#f7ca45', gradientEnd: '#e67e22', crown: true },
];

const nicknames = [
  'meo-dem-quan-3',
  'cu-dem-sai-gon',
  'gio-hem-51',
  'dom-dom-lac',
  'ke-lang-thang',
];

function GhostIcon({ size = 24, color = '#ffffff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3.2C7.8 3.2 4.5 6.5 4.5 10.7V20.2L7 18.4L9.5 20.2L12 18.4L14.5 20.2L17 18.4L19.5 20.2V10.7C19.5 6.5 16.2 3.2 12 3.2Z"
        stroke={color}
        strokeWidth={1.9}
        strokeLinejoin="round"
      />
      <Circle cx={9.5} cy={10.8} r={1.25} fill={color} />
      <Circle cx={14.5} cy={10.8} r={1.25} fill={color} />
    </Svg>
  );
}

function CrownIcon() {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 17L2.5 8L7.5 11.5L12 5.5L16.5 11.5L21.5 8L20 17H4Z"
        stroke="#2c1d08"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path d="M5 19.5H19" stroke="#2c1d08" strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function NicknameScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { finishNickname } = useOnboarding();
  const [nickname, setNickname] = useState(nicknames[0]);
  const [selectedColor, setSelectedColor] = useState(colors[0]);
  const [busy, setBusy] = useState(false);

  async function goBack() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    setBusy(true);
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch (error) {
      Alert.alert('Không thể quay lại', errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function shuffleNickname() {
    const currentIndex = nicknames.indexOf(nickname.trim().toLowerCase());
    const nextIndex = (currentIndex + 1) % nicknames.length;
    setNickname(nicknames[nextIndex]);
  }

  async function submit() {
    const value = nickname.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(value)) {
      Alert.alert(
        'Biệt danh không hợp lệ',
        'Nhập 3–32 ký tự: chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.'
      );
      return;
    }
    setBusy(true);
    try {
      const profile = await dispatch(changeUsername(value));
      if (!profile) throw new Error('Không nhận được hồ sơ sau khi lưu biệt danh.');
      await AsyncStorage.setItem(`onboarding.aura.${profile.id}`, selectedColor.value).catch(
        () => {}
      );
      finishNickname();
    } catch (error) {
      if (error instanceof ApiError && error.code === 'USERNAME_TAKEN') {
        Alert.alert('Biệt danh đã được sử dụng', 'Vui lòng chọn biệt danh khác.');
      } else {
        Alert.alert('Không lưu được biệt danh', errorMessage(error));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page
      backdrop={<AmbientGlow color={selectedColor.value} cy="37%" opacity={0.22} />}
      header={
        <View style={styles.topBar}>
          <BackButton onPress={() => void goBack()} disabled={busy} />
          <Text style={styles.stepText}>Bước 2/3</Text>
          <View style={styles.topSpacer} />
        </View>
      }
      footer={<Action title="Tiếp tục" busy={busy} onPress={submit} />}>
      <Text accessibilityRole="header" style={typography.title}>
        Chọn biệt danh ẩn danh
      </Text>
      <Text style={typography.body}>
        Người khác chỉ thấy biệt danh này, không bao giờ thấy tên thật hay vị trí của bạn.
      </Text>

      <View
        style={[
          styles.avatarRing,
          {
            borderColor: selectedColor.value,
            boxShadow: `0 0 28px ${selectedColor.value}55`,
          },
        ]}>
        <View style={styles.avatarInner}>
          <LinearGradient
            colors={[selectedColor.value, selectedColor.gradientEnd]}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <GhostIcon size={38} />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={typography.label}>Màu hào quang</Text>
        <View style={styles.swatchRow}>
          {colors.map((option) => {
            const active = selectedColor.value === option.value;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={option.label}
                accessibilityState={{ selected: active }}
                disabled={busy}
                hitSlop={6}
                key={option.value}
                onPress={() => setSelectedColor(option)}
                style={[
                  styles.swatchCircle,
                  { backgroundColor: option.value },
                  active && [styles.swatchSelected, { boxShadow: `0 0 14px ${option.value}88` }],
                ]}>
                {option.crown && <CrownIcon />}
              </Pressable>
            );
          })}
        </View>
      </View>

      <View
        style={[
          styles.inputBox,
          {
            borderColor: selectedColor.value,
            boxShadow: `0 0 18px ${selectedColor.value}2e`,
          },
        ]}>
        <GhostIcon size={19} color="#ded4ef" />
        <TextInput
          accessibilityLabel="Biệt danh ẩn danh"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!busy}
          maxLength={32}
          onChangeText={setNickname}
          placeholder="nhap-biet-danh"
          placeholderTextColor={palette.subtle}
          style={styles.input}
          value={nickname}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đổi biệt danh gợi ý"
          disabled={busy}
          hitSlop={10}
          onPress={shuffleNickname}
          style={({ pressed }) => pressed && styles.dim}>
          <Ionicons name="sync-outline" size={19} color="#ded4ef" />
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={typography.label}>Gợi ý cho bạn</Text>
        <View style={styles.chips}>
          {nicknames.slice(1).map((suggestion) => {
            const active = nickname.trim().toLowerCase() === suggestion;
            return (
              <Pressable
                key={suggestion}
                accessibilityRole="button"
                accessibilityLabel={suggestion}
                disabled={busy}
                onPress={() => setNickname(suggestion)}
                style={({ pressed }) => [
                  styles.chip,
                  active && { borderColor: selectedColor.value },
                  pressed && styles.dim,
                ]}>
                <Text style={styles.chipText}>{suggestion}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  stepText: { color: '#ece6f7', fontSize: 14, fontWeight: '700' },
  topSpacer: { width: 38 },
  avatarRing: {
    alignSelf: 'center',
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2.5,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 14,
  },
  avatarInner: {
    width: '100%',
    height: '100%',
    borderRadius: 42,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { gap: 10, marginTop: 4 },
  swatchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  swatchCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchSelected: { borderWidth: 2.5, borderColor: palette.text },
  inputBox: {
    minHeight: 54,
    borderRadius: 16,
    borderWidth: 1.5,
    backgroundColor: '#130e20',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
    marginTop: 6,
  },
  input: {
    flex: 1,
    color: palette.text,
    fontSize: 15.5,
    fontWeight: '500',
    paddingVertical: 12,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.panel,
  },
  chipText: { color: '#cfc5e0', fontSize: 13, fontWeight: '500' },
  dim: { opacity: 0.65 },
});

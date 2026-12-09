// Contribution record: ../../../AI_ASSISTANCE.md.
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { useOnboarding } from './Onboarding';
import { Action, errorMessage } from './UI';

export function ResetOnboardingButton() {
  const { resetOnboarding } = useOnboarding();
  const [busy, setBusy] = useState(false);

  return (
    <View style={styles.wrap}>
      <Action
        title="Xóa phiên và xem lại giới thiệu"
        busy={busy}
        onPress={() => {
          setBusy(true);
          void resetOnboarding()
            .catch((error) => {
              Alert.alert('Không thể đặt lại onboarding', errorMessage(error));
            })
            .finally(() => {
              setBusy(false);
            });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 20, width: '100%', maxWidth: 320 },
});

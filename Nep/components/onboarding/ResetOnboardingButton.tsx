// Contribution record: ../../../AI_ASSISTANCE.md.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppAlert } from '~/components/AppAlert';
import { useOnboarding } from './Onboarding';
import { Action, errorMessage } from './UI';

export function ResetOnboardingButton() {
  const showAlert = useAppAlert();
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
              showAlert('resetFailed', errorMessage(error));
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

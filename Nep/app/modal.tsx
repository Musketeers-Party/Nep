import { ScrollView } from 'react-native';

import { LanguageDropdown } from '~/components/LanguageDropdown';
import { palette } from '~/components/onboarding/UI';

export default function Modal() {
  return (
    <ScrollView style={{ backgroundColor: palette.bg }} contentContainerStyle={{ padding: 18 }}>
      <LanguageDropdown />
    </ScrollView>
  );
}

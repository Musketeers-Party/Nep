import '../global.css';
import '~/translation';

import { Provider } from 'react-redux';

import { LanguageProvider } from '~/components/LanguageDropdown';
import { RootLayout } from '~/components/onboarding/Navigation';
import { store } from '~/store/store';

export default function AppLayout() {
  return (
    <Provider store={store}>
      <LanguageProvider>
        <RootLayout />
      </LanguageProvider>
    </Provider>
  );
}

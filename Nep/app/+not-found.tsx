import { useTranslation } from 'react-i18next';
import { Link, Stack } from 'expo-router';

import { Text } from 'react-native';

import { Container } from '@/components/Container';

export default function NotFoundScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ title: t('nav.oops') }} />
      <Container>
        <Text className={styles.title}>{t('nav.notFound')}</Text>
        <Link href="/" className={styles.link}>
          <Text className={styles.linkText}>{t('nav.goHome')}</Text>
        </Link>
      </Container>
    </>
  );
}

const styles = {
  title: `text-xl font-bold`,
  link: `mt-4 pt-4`,
  linkText: `text-base text-[#2e78b7]`,
};

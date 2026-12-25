import * as Sentry from '@sentry/react-native';

// Android error reporting and tracing: see "Sentry" in AI_ASSISTANCE.md.
const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim();
if (dsn) {
  const base = process.env.EXPO_PUBLIC_API_BASE_URL?.trim()
    .replace(/\/+$/, '')
    .replace(/\/v1$/, '');
  const api = base && new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/v1/`);

  Sentry.init({
    dsn,
    environment: __DEV__ ? 'development' : process.env.EXPO_PUBLIC_NEP_ENV || 'production',
    tracesSampleRate: __DEV__ ? 1 : 0.1,
    sendDefaultPii: false,
    tracePropagationTargets: api ? [api] : [],
    integrations: [
      Sentry.reactNativeTracingIntegration({
        shouldCreateSpanForRequest: (url) => !!api && api.test(url) && !url.includes('?'),
      }),
    ],
    enableNetworkBreadcrumbs: false,
    beforeBreadcrumb: (crumb) => (crumb.category === 'navigation' ? crumb : null),
  });
}

export const wrapApp = dsn ? Sentry.wrap : null;

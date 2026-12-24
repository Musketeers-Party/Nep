import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import type { Coordinates, Pin } from '~/types/gems';
import type { HotZone } from './huntData';
import { buildLeafletHtml, buildMapPayload, zoomToMeters } from './leafletHtml';

export interface NeonMapCanvasProps {
  userLocation: Coordinates | null;
  viewCenter: Coordinates;
  pins: Pin[];
  hotZones?: HotZone[];
  selectedPinId?: string | null;
  selectedZoneId?: string | null;
  onSelectPin?: (pin: Pin) => void;
  onSelectZone?: (zone: HotZone) => void;
  onPan?: (nextCenter: Coordinates) => void;
  onPanBy?: (dLat: number, dLon: number) => void;
  onZoomChange?: (nextMetersPerScreenWidth: number) => void;
  interactive?: boolean;
  metersPerScreenWidth?: number;
  showRouteLine?: boolean;
  unlockRadiusM?: number;
  height?: number;
  attributionBottomInset?: number;
}

export function NeonMapCanvas({
  userLocation,
  viewCenter,
  pins,
  hotZones = [],
  selectedPinId,
  selectedZoneId,
  onSelectPin,
  onSelectZone,
  onPan,
  onPanBy,
  onZoomChange,
  interactive = true,
  metersPerScreenWidth = 1_800,
  showRouteLine = false,
  unlockRadiusM = 20,
  height,
  attributionBottomInset = 0,
}: NeonMapCanvasProps) {
  const { t } = useTranslation();
  const webViewRef = useRef<WebView | null>(null);
  const lastCenterRef = useRef(viewCenter);

  const payload = useMemo(
    () =>
      buildMapPayload({
        t,
        userLocation,
        viewCenter,
        pins,
        hotZones,
        selectedPinId,
        selectedZoneId,
        interactive,
        metersPerScreenWidth,
        showRouteLine,
        unlockRadiusM,
      }),
    [
      hotZones,
      interactive,
      metersPerScreenWidth,
      pins,
      selectedPinId,
      selectedZoneId,
      showRouteLine,
      t,
      unlockRadiusM,
      userLocation,
      viewCenter,
    ]
  );

  // Keep initial HTML stable so WebView never reloads when pins or GPS update.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initialHtml = useMemo(() => buildLeafletHtml(payload, attributionBottomInset), []);

  useEffect(() => {
    webViewRef.current?.injectJavaScript(
      `document.documentElement.style.setProperty('--attribution-bottom', '${attributionBottomInset}px'); true;`
    );
  }, [attributionBottomInset]);

  useEffect(() => {
    lastCenterRef.current = viewCenter;
    const js = `window.updateNepMap && window.updateNepMap(${JSON.stringify(payload)}); true;`;
    webViewRef.current?.injectJavaScript(js);
  }, [payload, viewCenter]);

  useFocusEffect(
    useCallback(() => {
      const triggerRedraw = () => {
        webViewRef.current?.injectJavaScript(
          'window.nepInvalidate && window.nepInvalidate(); window.dispatchEvent(new Event("resize")); true;'
        );
      };
      const t1 = setTimeout(triggerRedraw, 50);
      const t2 = setTimeout(triggerRedraw, 250);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }, [])
  );

  function handleMessage(event: WebViewMessageEvent) {
    try {
      const msg = JSON.parse(event.nativeEvent.data) as
        | { type: 'pin_press'; id: string }
        | { type: 'zone_press'; id: string }
        | { type: 'pan'; latitude: number; longitude: number; zoom?: number };

      if (msg.type === 'pin_press') {
        const pin = pins.find((p) => p.id === msg.id);
        if (pin) onSelectPin?.(pin);
      } else if (msg.type === 'zone_press') {
        const zone = hotZones.find((z) => z.id === msg.id);
        if (zone) onSelectZone?.(zone);
      } else if (msg.type === 'pan') {
        const dLat = msg.latitude - lastCenterRef.current.latitude;
        const dLon = msg.longitude - lastCenterRef.current.longitude;
        lastCenterRef.current = { latitude: msg.latitude, longitude: msg.longitude };
        if (typeof msg.zoom === 'number') {
          onZoomChange?.(zoomToMeters(msg.zoom));
        }
        if (onPan) {
          onPan({ latitude: msg.latitude, longitude: msg.longitude });
        } else if (onPanBy) {
          onPanBy(dLat, dLon);
        }
      }
    } catch {
      // Ignore malformed bridge messages.
    }
  }

  return (
    <View style={[styles.container, height ? { height } : StyleSheet.absoluteFill]}>
      <WebView
        ref={webViewRef}
        source={{ html: initialHtml, baseUrl: 'https://nep.app' }}
        style={[styles.webview, { opacity: 0.99 }]}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        overScrollMode="never"
        onMessage={handleMessage}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0c0818',
    overflow: 'hidden',
  },
  webview: {
    flex: 1,
    backgroundColor: '#0c0818',
  },
});

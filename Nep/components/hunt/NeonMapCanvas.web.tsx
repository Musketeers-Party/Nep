import { useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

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
}: NeonMapCanvasProps) {
  const { t } = useTranslation();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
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

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initialHtml = useMemo(() => buildLeafletHtml(payload), []);

  useEffect(() => {
    lastCenterRef.current = viewCenter;
    const win = iframeRef.current?.contentWindow as
      | (Window & { updateNepMap?: (next: typeof payload) => void })
      | null
      | undefined;
    win?.updateNepMap?.(payload);
  }, [payload, viewCenter]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      const frameWindow = iframeRef.current?.contentWindow;
      if (!frameWindow || event.source !== frameWindow) return;
      if (event.origin !== window.location.origin && event.origin !== 'null') return;
      if (typeof event.data !== 'string') return;
      try {
        const msg = JSON.parse(event.data) as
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
        // Ignore unrelated window messages.
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [hotZones, onPan, onPanBy, onSelectPin, onSelectZone, onZoomChange, pins]);

  return (
    <View style={[styles.container, height ? { height } : StyleSheet.absoluteFill]}>
      <iframe
        ref={iframeRef}
        title={t('map.name')}
        srcDoc={initialHtml}
        style={{ width: '100%', height: '100%', border: 'none', backgroundColor: '#0c0818' }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0c0818',
    overflow: 'hidden',
  },
});

import type { TFunction } from 'i18next';
import type { Coordinates, Pin } from '~/types/gems';
import { getCategoryMeta, type HotZone } from './huntData';

export interface MapBridgePayload {
  title: string;
  attribution: string;
  userLocation: Coordinates | null;
  viewCenter: Coordinates;
  zoom: number;
  interactive: boolean;
  showRouteLine: boolean;
  selectedPinId: string | null;
  selectedZoneId: string | null;
  pins: {
    id: string;
    latitude: number;
    longitude: number;
    color: string;
    glyph: string;
    label: string;
  }[];
  hotZones: {
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    countLabel: string;
    radius: number;
  }[];
}

export function metersToZoom(metersPerScreenWidth: number): number {
  if (metersPerScreenWidth <= 350) return 18;
  if (metersPerScreenWidth <= 700) return 17;
  if (metersPerScreenWidth <= 1200) return 16;
  if (metersPerScreenWidth <= 2200) return 15;
  if (metersPerScreenWidth <= 4000) return 14;
  return 13;
}

export function zoomToMeters(zoom: number): number {
  if (zoom >= 18) return 300;
  if (zoom >= 17) return 600;
  if (zoom >= 16) return 1000;
  if (zoom >= 15) return 1600;
  if (zoom >= 14) return 3200;
  return 5500;
}

export function buildMapPayload({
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
}: {
  t: TFunction;
  userLocation: Coordinates | null;
  viewCenter: Coordinates;
  pins: Pin[];
  hotZones: HotZone[];
  selectedPinId?: string | null;
  selectedZoneId?: string | null;
  interactive: boolean;
  metersPerScreenWidth: number;
  showRouteLine: boolean;
}): MapBridgePayload {
  return {
    title: t('map.name'),
    attribution: t('map.attribution'),
    userLocation,
    viewCenter,
    zoom: metersToZoom(metersPerScreenWidth),
    interactive,
    showRouteLine,
    selectedPinId: selectedPinId ?? null,
    selectedZoneId: selectedZoneId ?? null,
    pins: pins.map((pin) => {
      const meta = getCategoryMeta(pin.category);
      return {
        id: pin.id,
        latitude: pin.latitude,
        longitude: pin.longitude,
        color: meta.color,
        glyph: pin.category === 'story' ? 'T' : meta.glyph,
        label: pin.hint || t(meta.label),
      };
    }),
    hotZones: hotZones.map((zone) => ({
      id: zone.id,
      name: zone.name,
      latitude: zone.center.latitude,
      longitude: zone.center.longitude,
      countLabel: t('map.count', { count: zone.pins.length }),
      radius: Math.max(130, Math.min(260, 100 + zone.pins.length * 25)),
    })),
  };
}

export function buildLeafletHtml(initial: MapBridgePayload, attributionBottomInset = 0): string {
  const initialJson = JSON.stringify(initial).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: #0c0818;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .leaflet-container {
      background: #0c0818;
    }
    .leaflet-tile-pane {
      filter: invert(100%) hue-rotate(195deg) brightness(86%) contrast(94%) saturate(70%);
    }
    .leaflet-control-attribution {
      margin-bottom: var(--attribution-bottom, ${attributionBottomInset}px) !important;
      background: rgba(12, 8, 24, 0.72) !important;
      color: #74688c !important;
      font-size: 9px !important;
    }
    .leaflet-control-attribution a {
      color: #9f93b6 !important;
    }
    .user-pulse {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: rgba(51, 209, 235, 0.28);
      display: flex;
      align-items: center;
      justify-content: center;
      animation: pulse 2s infinite;
    }
    .user-dot {
      width: 11px;
      height: 11px;
      border-radius: 50%;
      background: #33d1eb;
      border: 2px solid #ffffff;
      box-shadow: 0 0 10px #33d1eb;
    }
    @keyframes pulse {
      0% { transform: scale(0.9); opacity: 0.9; }
      50% { transform: scale(1.25); opacity: 0.65; }
      100% { transform: scale(0.9); opacity: 0.9; }
    }
    .gem-pin {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 900;
      font-size: 14px;
      box-sizing: border-box;
      transition: transform 0.15s ease;
    }
    .gem-pin.selected {
      width: 40px;
      height: 40px;
      font-size: 16px;
    }
    .zone-pill {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(20, 14, 38, 0.92);
      border: 1px solid rgba(245, 76, 168, 0.55);
      color: #e8dcf8;
      font-size: 11px;
      font-weight: 700;
      white-space: nowrap;
      box-shadow: 0 2px 8px rgba(0,0,0,0.45);
    }
    .zone-pill.selected {
      border-color: #f54ca8;
      background: rgba(42, 20, 58, 0.96);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var state = ${initialJson};
    function emit(msg) {
      var raw = JSON.stringify(msg);
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(raw);
      } else if (window.parent && window.parent !== window) {
        window.parent.postMessage(raw, '*');
      }
    }

    var map = L.map('map', {
      center: [state.viewCenter.latitude, state.viewCenter.longitude],
      zoom: state.zoom,
      zoomControl: false,
      dragging: state.interactive,
      touchZoom: state.interactive,
      scrollWheelZoom: state.interactive,
      doubleClickZoom: state.interactive,
      boxZoom: state.interactive,
      keyboard: state.interactive
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <span id="osm-credit"></span>'
    }).addTo(map);

    var layerGroup = L.layerGroup().addTo(map);
    var prevPropKey = state.viewCenter.latitude.toFixed(5) + ',' + state.viewCenter.longitude.toFixed(5) + ',' + state.zoom;
    var suppressMoveEnd = false;

    map.on('moveend', function () {
      if (suppressMoveEnd || !state.interactive) return;
      var c = map.getCenter();
      var z = map.getZoom();
      emit({ type: 'pan', latitude: c.lat, longitude: c.lng, zoom: z });
    });

    function render(next) {
      state = next;
      document.title = next.title;
      var credit = document.getElementById('osm-credit');
      if (credit) credit.textContent = next.attribution;
      var nextPropKey = next.viewCenter.latitude.toFixed(5) + ',' + next.viewCenter.longitude.toFixed(5) + ',' + next.zoom;
      if (nextPropKey !== prevPropKey) {
        prevPropKey = nextPropKey;
        var currentCenter = map.getCenter();
        var distDiff = Math.abs(currentCenter.lat - next.viewCenter.latitude) + Math.abs(currentCenter.lng - next.viewCenter.longitude);
        if (distDiff > 0.00015 || map.getZoom() !== next.zoom) {
          suppressMoveEnd = true;
          map.setView([next.viewCenter.latitude, next.viewCenter.longitude], next.zoom, { animate: true });
          setTimeout(function () { suppressMoveEnd = false; }, 320);
        }
      }

      layerGroup.clearLayers();

      (next.hotZones || []).forEach(function (zone) {
        var isSel = zone.id === next.selectedZoneId;
        L.circle([zone.latitude, zone.longitude], {
          radius: zone.radius,
          color: isSel ? '#f54ca8' : 'rgba(245, 76, 168, 0.55)',
          weight: isSel ? 2 : 1.3,
          dashArray: '6 6',
          fillColor: '#f54ca8',
          fillOpacity: isSel ? 0.18 : 0.1
        }).addTo(layerGroup);

        var pill = document.createElement('div');
        pill.className = 'zone-pill' + (isSel ? ' selected' : '');
        pill.textContent = zone.name + ' · ' + zone.countLabel;
        var pillIcon = L.divIcon({
          className: '',
          html: pill,
          iconSize: [140, 24],
          iconAnchor: [70, 12]
        });
        var zm = L.marker([zone.latitude, zone.longitude], { icon: pillIcon }).addTo(layerGroup);
        zm.on('click', function () { emit({ type: 'zone_press', id: zone.id }); });
      });

      if (next.showRouteLine && next.userLocation && next.selectedPinId) {
        var target = (next.pins || []).find(function (p) { return p.id === next.selectedPinId; });
        if (target) {
          L.polyline(
            [[next.userLocation.latitude, next.userLocation.longitude], [target.latitude, target.longitude]],
            { color: '#33d1eb', weight: 3, dashArray: '6 6' }
          ).addTo(layerGroup);
        }
      }

      if (next.userLocation) {
        var userIcon = L.divIcon({
          className: '',
          html: '<div class="user-pulse"><div class="user-dot"></div></div>',
          iconSize: [22, 22],
          iconAnchor: [11, 11]
        });
        L.marker([next.userLocation.latitude, next.userLocation.longitude], { icon: userIcon, interactive: false }).addTo(layerGroup);
      }

      (next.pins || []).forEach(function (pin) {
        var isSel = pin.id === next.selectedPinId;
        var size = isSel ? 40 : 34;
        var bg = isSel ? pin.color : 'rgba(18, 12, 34, 0.94)';
        var border = isSel ? '#ffffff' : pin.color;
        var textColor = isSel ? '#ffffff' : pin.color;
        var pinIcon = L.divIcon({
          className: '',
          html: '<div class="gem-pin' + (isSel ? ' selected' : '') + '" style="border:2px solid ' + border + ';background:' + bg + ';color:' + textColor + ';box-shadow:0 0 12px ' + pin.color + '88;">' + pin.glyph + '</div>',
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2]
        });
        var pm = L.marker([pin.latitude, pin.longitude], { icon: pinIcon }).addTo(layerGroup);
        pm.getElement().setAttribute('aria-label', pin.label);
        pm.on('click', function () { emit({ type: 'pin_press', id: pin.id }); });
      });
    }

    window.updateNepMap = render;
    window.nepInvalidate = function () {
      if (map) {
        map.invalidateSize(true);
      }
    };
    render(state);
  </script>
</body>
</html>`;
}

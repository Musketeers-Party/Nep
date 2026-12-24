import type { TFunction } from 'i18next';
import type { Coordinates, Pin } from '~/types/gems';
import { haversineMeters } from './geo';
import { getCategoryMeta, type HotZone } from './huntData';

export interface MapBridgePayload {
  title: string;
  attribution: string;
  userLocation: Coordinates | null;
  viewCenter: Coordinates;
  zoom: number;
  interactive: boolean;
  showRouteLine: boolean;
  unlockRadiusM: number;
  selectedPinId: string | null;
  selectedZoneId: string | null;
  pins: {
    id: string;
    latitude: number;
    longitude: number;
    color: string;
    typeLabel: string;
    inRange: boolean;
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
  unlockRadiusM = 20,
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
  unlockRadiusM?: number;
}): MapBridgePayload {
  return {
    title: t('map.name'),
    attribution: t('map.attribution'),
    userLocation,
    viewCenter,
    zoom: metersToZoom(metersPerScreenWidth),
    interactive,
    showRouteLine,
    unlockRadiusM,
    selectedPinId: selectedPinId ?? null,
    selectedZoneId: selectedZoneId ?? null,
    pins: pins.map((pin) => {
      const meta = getCategoryMeta(pin.category);
      const distanceM = userLocation ? haversineMeters(userLocation, pin) : pin.distance_m;
      return {
        id: pin.id,
        latitude: pin.latitude,
        longitude: pin.longitude,
        color: meta.color,
        typeLabel: t(meta.label),
        inRange: distanceM <= unlockRadiusM,
        label: pin.hint || t(meta.label),
      };
    }),
    hotZones: hotZones
      .filter((zone) => zone.pins.length >= 2)
      .map((zone) => ({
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
    .gem-pin-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      pointer-events: auto;
    }
    .gem-type-pill {
      margin-bottom: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      background: rgba(14, 10, 26, 0.94);
      border: 1px solid rgba(255, 255, 255, 0.28);
      color: #ffffff;
      font-size: 10.5px;
      font-weight: 800;
      white-space: nowrap;
      line-height: 15px;
      box-shadow: 0 2px 6px rgba(0,0,0,0.5);
    }
    .gem-pin-svg {
      display: block;
      filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.45));
    }
    .zone-pill {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(20, 14, 38, 0.92);
      border: 1px solid rgba(155, 107, 255, 0.55);
      color: #dcd3ee;
      font-size: 11px;
      font-weight: 700;
      white-space: nowrap;
      box-shadow: 0 2px 8px rgba(0,0,0,0.45);
    }
    .zone-pill.selected {
      border-color: #9b6bff;
      background: rgba(34, 22, 62, 0.96);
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
        var zoneCircle = L.circle([zone.latitude, zone.longitude], {
          radius: zone.radius,
          color: isSel ? '#9b6bff' : 'rgba(155, 107, 255, 0.45)',
          weight: isSel ? 1.8 : 1.2,
          dashArray: '6 6',
          fillColor: '#9b6bff',
          fillOpacity: isSel ? 0.12 : 0.05
        }).addTo(layerGroup);
        zoneCircle.on('click', function () { emit({ type: 'zone_press', id: zone.id }); });

        var pill = document.createElement('div');
        pill.className = 'zone-pill' + (isSel ? ' selected' : '');
        pill.textContent = zone.countLabel;
        var pillIcon = L.divIcon({
          className: '',
          html: pill,
          iconSize: [116, 24],
          iconAnchor: [58, 12]
        });
        var edgeLat = zone.latitude - (zone.radius / 111320);
        var zm = L.marker([edgeLat, zone.longitude], { icon: pillIcon, zIndexOffset: -50 }).addTo(layerGroup);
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

      function buildPinSvg(w, h, isSel, uid) {
        var stroke = isSel ? '#ffffff' : '#ffb8e6';
        var strokeW = isSel ? '2.4' : '1.5';
        return '<svg class="gem-pin-svg" width="' + w + '" height="' + h + '" viewBox="0 0 40 46" fill="none" xmlns="http://www.w3.org/2000/svg">' +
          '<defs>' +
            '<linearGradient id="pb-' + uid + '" x1="8" y1="2" x2="32" y2="42" gradientUnits="userSpaceOnUse">' +
              '<stop offset="0%" stop-color="#ff6ac8"/><stop offset="52%" stop-color="#f5389c"/><stop offset="100%" stop-color="#9f1d82"/>' +
            '</linearGradient>' +
            '<linearGradient id="hf-' + uid + '" x1="12" y1="11" x2="28" y2="27" gradientUnits="userSpaceOnUse">' +
              '<stop offset="0%" stop-color="#fff0fa"/><stop offset="55%" stop-color="#f7b3e6"/><stop offset="100%" stop-color="#c97be8"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<path d="M20 2C11.16 2 4 9.16 4 18C4 28.5 16.3 39.8 19.05 42.9C19.55 43.46 20.45 43.46 20.95 42.9C23.7 39.8 36 28.5 36 18C36 9.16 28.84 2 20 2Z" fill="url(#pb-' + uid + ')" stroke="' + stroke + '" stroke-width="' + strokeW + '"/>' +
          '<path d="M20 3.6C12.3 3.6 6.2 9.7 6.2 17.4C6.2 21.8 8.3 26.2 11.4 30.2C9.6 25.4 9.4 19.2 11.9 13.8C14.1 9 18.7 5.8 23.6 4.1C22.4 3.8 21.2 3.6 20 3.6Z" fill="#ffffff" fill-opacity="0.22"/>' +
          '<path d="M20 26.6L13.3 20.2C10.9 17.9 10.9 14.1 13.2 11.8C15.3 9.7 18.5 10 20 12.4C21.5 10 24.7 9.7 26.8 11.8C29.1 14.1 29.1 17.9 26.7 20.2L20 26.6Z" fill="url(#hf-' + uid + ')" stroke="#ffffff" stroke-width="1.1" stroke-linejoin="round"/>' +
          '<path d="M20 12.4L16.2 16.5L20 26.6L23.8 16.5L20 12.4Z" fill="#ffffff" fill-opacity="0.28"/>' +
        '</svg>';
      }

      (next.pins || []).forEach(function (pin, idx) {
        var isSel = pin.id === next.selectedPinId;
        L.circle([pin.latitude, pin.longitude], {
          radius: next.unlockRadiusM || 20,
          color: pin.inRange ? '#f54ca8' : 'rgba(245, 76, 168, 0.6)',
          weight: pin.inRange ? 2 : 1.3,
          fillColor: '#f54ca8',
          fillOpacity: pin.inRange ? 0.2 : 0.09,
          interactive: false
        }).addTo(layerGroup);
        var pinW = isSel ? 40 : 34;
        var pinH = isSel ? 46 : 39;
        var wrap = document.createElement('div');
        wrap.className = 'gem-pin-wrap';
        if (pin.inRange) {
          var badge = document.createElement('div');
          badge.className = 'gem-type-pill';
          badge.style.borderColor = pin.color;
          badge.textContent = pin.typeLabel;
          wrap.appendChild(badge);
        }
        var svgBox = document.createElement('div');
        svgBox.innerHTML = buildPinSvg(pinW, pinH, isSel, idx);
        wrap.appendChild(svgBox);

        var totalW = pin.inRange ? 120 : pinW;
        var totalH = pin.inRange ? pinH + 24 : pinH;
        var pinIcon = L.divIcon({
          className: '',
          html: wrap,
          iconSize: [totalW, totalH],
          iconAnchor: [totalW / 2, totalH]
        });
        var pm = L.marker([pin.latitude, pin.longitude], { icon: pinIcon, zIndexOffset: isSel ? 200 : 50 }).addTo(layerGroup);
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

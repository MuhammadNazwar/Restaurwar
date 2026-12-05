import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { COLORS } from '../theme/tokens';
import { Coordinates, Restaurant } from '../types/models';

const MapWebView = WebView as unknown as React.ComponentType<any>;

export interface LeafletGisMapProps {
  mode: 'explore' | 'picker' | 'tracking';
  userCoords: Coordinates;
  restaurants?: Restaurant[];
  selectedRestaurantId?: number | null;
  radiusKm?: number; // 0 = semua
  routeCoords?: [number, number][];
  restaurantPin?: Coordinates & { name?: string };
  customerPin?: Coordinates & { name?: string };
  courierPin?: Coordinates | null;
  recenterSignal?: number;
  interactive?: boolean;
  onSelectRestaurant?: (restaurantId: number) => void;
  onPickLocation?: (coords: Coordinates) => void;
}

export const LeafletGisMap: React.FC<LeafletGisMapProps> = ({
  mode,
  userCoords,
  restaurants = [],
  selectedRestaurantId = null,
  radiusKm = 0,
  routeCoords = [],
  restaurantPin,
  customerPin,
  courierPin,
  recenterSignal = 0,
  interactive = true,
  onSelectRestaurant,
  onPickLocation,
}) => {
  const webRef = useRef<any>(null);
  const readyRef = useRef(false);

  const payload = useMemo(
    () => ({
      mode,
      userCoords,
      restaurants: restaurants.map((r) => ({
        id: r.restaurant_id,
        nama: r.nama.split(' ').slice(0, 2).join(' '),
        rating: r.rating,
        lat: r.latitude,
        lng: r.longitude,
      })),
      selectedRestaurantId,
      radiusKm,
      routeCoords,
      restaurantPin: restaurantPin || null,
      customerPin: customerPin || null,
      courierPin: courierPin || null,
      interactive,
    }),
    [
      mode,
      userCoords,
      restaurants,
      selectedRestaurantId,
      radiusKm,
      routeCoords,
      restaurantPin,
      customerPin,
      courierPin,
      interactive,
    ]
  );

  const syncToMap = () => {
    if (!webRef.current || !readyRef.current) return;
    const escaped = JSON.stringify(payload).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    webRef.current.injectJavaScript(`window.renderRestaurwarMap && window.renderRestaurwarMap(JSON.parse('${escaped}')); true;`);
  };

  useEffect(() => {
    syncToMap();
  }, [payload]);

  useEffect(() => {
    if (!webRef.current || !readyRef.current || recenterSignal === 0) return;
    webRef.current.injectJavaScript(
      `window.recenterRestaurwarMap && window.recenterRestaurwarMap(${userCoords.latitude}, ${userCoords.longitude}); true;`
    );
  }, [recenterSignal]);

  const initialHtml = useMemo(() => {
    return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map { width: 100%; height: 100%; overflow: hidden; background: #EEF4F8; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .leaflet-control-attribution { font-size: 9px !important; opacity: 0.7; }
    .gps-pulse {
      width: 18px; height: 18px; border-radius: 9999px;
      background: #0EA5E9; border: 3px solid #FFFFFF;
      box-shadow: 0 0 0 8px rgba(14, 165, 233, 0.25), 0 2px 6px rgba(10, 61, 98, 0.3);
    }
    .rest-pin-wrap {
      display: flex; flex-direction: column; align-items: center; transform: translate(-50%, -100%);
      pointer-events: auto;
    }
    .rest-pill {
      padding: 3px 8px; border-radius: 9999px; font-size: 11px; font-weight: 700;
      white-space: nowrap; box-shadow: 0 2px 6px rgba(10, 61, 98, 0.25);
      border: 1.5px solid #FFFFFF;
    }
    .rest-pill-normal { background: #0A3D62; color: #FFFFFF; }
    .rest-pill-active { background: #F97316; color: #FFFFFF; transform: scale(1.06); }
    .rest-dot {
      width: 10px; height: 10px; border-radius: 9999px; margin-top: 2px;
      border: 2px solid #FFFFFF; box-shadow: 0 1px 4px rgba(0,0,0,0.28);
    }
    .track-circle {
      width: 28px; height: 28px; border-radius: 9999px; display: flex; align-items: center; justify-content: center;
      color: #FFFFFF; font-size: 12px; font-weight: 800; border: 3px solid #FFFFFF;
      box-shadow: 0 3px 10px rgba(15, 23, 42, 0.35);
    }
    .courier-circle {
      width: 30px; height: 30px; border-radius: 9999px; display: flex; align-items: center; justify-content: center;
      background: #F97316; color: #FFFFFF; font-size: 14px; font-weight: 800; border: 3px solid #FFFFFF;
      box-shadow: 0 0 0 10px rgba(249, 115, 22, 0.25), 0 3px 10px rgba(15, 23, 42, 0.35);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map', {
      zoomControl: false,
      attributionControl: true
    }).setView([${userCoords.latitude}, ${userCoords.longitude}], ${mode === 'picker' ? 15 : 13});

    var osmLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    });
    var esriLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      attribution: '&copy; Esri &copy; OpenStreetMap'
    });

    var osmErrors = 0;
    var switchedToFallback = false;
    osmLayer.on('tileerror', function() {
      osmErrors++;
      if (!switchedToFallback && osmErrors >= 2) {
        switchedToFallback = true;
        map.removeLayer(osmLayer);
        esriLayer.addTo(map);
      }
    });
    osmLayer.addTo(map);

    var mainLayer = L.layerGroup().addTo(map);
    var routeLayer = L.layerGroup().addTo(map);
    var courierLayer = L.layerGroup().addTo(map);
    var hasFittedInitial = false;
    var hasFittedRoute = false;
    var currentMode = '${mode}';

    map.on('click', function(e) {
      if (currentMode === 'picker' && window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'pick_location',
          latitude: Number(e.latlng.lat.toFixed(6)),
          longitude: Number(e.latlng.lng.toFixed(6))
        }));
      }
    });

    window.recenterRestaurwarMap = function(lat, lng) {
      map.setView([lat, lng], 14, { animate: true });
    };

    window.renderRestaurwarMap = function(data) {
      currentMode = data.mode;
      if (!data.interactive) {
        map.dragging.disable();
        map.touchZoom.disable();
        map.scrollWheelZoom.disable();
        map.doubleClickZoom.disable();
      } else {
        map.dragging.enable();
        map.touchZoom.enable();
        map.scrollWheelZoom.enable();
        map.doubleClickZoom.enable();
      }

      mainLayer.clearLayers();
      routeLayer.clearLayers();
      courierLayer.clearLayers();

      if (data.mode === 'explore') {
        var uLat = data.userCoords.latitude;
        var uLng = data.userCoords.longitude;

        if (data.radiusKm && data.radiusKm > 0) {
          L.circle([uLat, uLng], {
            radius: data.radiusKm * 1000,
            color: '#0EA5E9',
            weight: 2,
            dashArray: '6, 5',
            fillColor: '#0EA5E9',
            fillOpacity: 0.13
          }).addTo(mainLayer);
        }

        var userIcon = L.divIcon({
          className: '',
          html: '<div class="gps-pulse"></div>',
          iconSize: [18, 18],
          iconAnchor: [9, 9]
        });
        L.marker([uLat, uLng], { icon: userIcon, zIndexOffset: 900 }).addTo(mainLayer);

        if (data.routeCoords && data.routeCoords.length >= 2) {
          L.polyline(data.routeCoords, { color: '#FFFFFF', weight: 8, opacity: 0.9 }).addTo(routeLayer);
          L.polyline(data.routeCoords, { color: '#0EA5E9', weight: 5, opacity: 0.95 }).addTo(routeLayer);
        }

        (data.restaurants || []).forEach(function(r) {
          var active = Number(r.id) === Number(data.selectedRestaurantId);
          var icon = L.divIcon({
            className: '',
            html: '<div class="rest-pin-wrap">' +
              '<div class="rest-pill ' + (active ? 'rest-pill-active' : 'rest-pill-normal') + '">' +
              r.nama + ' &#9733;' + r.rating + '</div>' +
              '<div class="rest-dot" style="background:' + (active ? '#F97316' : '#0A3D62') + ';"></div>' +
              '</div>',
            iconSize: [0, 0],
            iconAnchor: [0, 0]
          });
          L.marker([r.lat, r.lng], { icon: icon, zIndexOffset: active ? 1100 : 800 })
            .on('click', function() {
              if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'select_restaurant',
                  id: r.id
                }));
              }
            })
            .addTo(mainLayer);
        });

        if (data.routeCoords && data.routeCoords.length >= 2) {
          map.fitBounds(L.latLngBounds(data.routeCoords), { padding: [55, 55] });
        } else if (!hasFittedInitial) {
          hasFittedInitial = true;
          map.setView([uLat, uLng], data.radiusKm && data.radiusKm <= 2 ? 14 : 13);
        }
      }

      if (data.mode === 'picker') {
        var pLat = data.userCoords.latitude;
        var pLng = data.userCoords.longitude;
        var pinIcon = L.divIcon({
          className: '',
          html: '<div class="gps-pulse"></div>',
          iconSize: [18, 18],
          iconAnchor: [9, 9]
        });
        L.marker([pLat, pLng], { icon: pinIcon }).addTo(mainLayer);
        map.setView([pLat, pLng], 15, { animate: true });
      }

      if (data.mode === 'tracking') {
        var boundsPts = [];
        if (data.routeCoords && data.routeCoords.length >= 2) {
          L.polyline(data.routeCoords, { color: '#FFFFFF', weight: 9, opacity: 0.9 }).addTo(routeLayer);
          L.polyline(data.routeCoords, { color: '#0EA5E9', weight: 5.5, opacity: 0.98 }).addTo(routeLayer);
          data.routeCoords.forEach(function(pt) { boundsPts.push(pt); });
        }

        if (data.restaurantPin) {
          var rIcon = L.divIcon({
            className: '',
            html: '<div class="track-circle" style="background:#0A3D62;">R</div>',
            iconSize: [28, 28],
            iconAnchor: [14, 14]
          });
          L.marker([data.restaurantPin.latitude, data.restaurantPin.longitude], { icon: rIcon, zIndexOffset: 900 }).addTo(mainLayer);
          boundsPts.push([data.restaurantPin.latitude, data.restaurantPin.longitude]);
        }

        if (data.customerPin) {
          var cIcon = L.divIcon({
            className: '',
            html: '<div class="track-circle" style="background:#10B981;">H</div>',
            iconSize: [28, 28],
            iconAnchor: [14, 14]
          });
          L.marker([data.customerPin.latitude, data.customerPin.longitude], { icon: cIcon, zIndexOffset: 950 }).addTo(mainLayer);
          boundsPts.push([data.customerPin.latitude, data.customerPin.longitude]);
        }

        if (data.courierPin) {
          var kIcon = L.divIcon({
            className: '',
            html: '<div class="courier-circle">&#128757;</div>',
            iconSize: [30, 30],
            iconAnchor: [15, 15]
          });
          L.marker([data.courierPin.latitude, data.courierPin.longitude], { icon: kIcon, zIndexOffset: 1200 }).addTo(courierLayer);
          boundsPts.push([data.courierPin.latitude, data.courierPin.longitude]);
        }

        var hasRoute = data.routeCoords && data.routeCoords.length >= 2;
        if ((!hasFittedInitial || (hasRoute && !hasFittedRoute)) && boundsPts.length >= 2) {
          hasFittedInitial = true;
          if (hasRoute) hasFittedRoute = true;
          map.fitBounds(L.latLngBounds(boundsPts), { padding: [55, 55] });
        }
      }
    };

    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'map_ready' }));
    }
  </script>
</body>
</html>`;
  }, [mode]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === 'map_ready') {
        readyRef.current = true;
        syncToMap();
      } else if (msg.type === 'select_restaurant' && onSelectRestaurant) {
        onSelectRestaurant(Number(msg.id));
      } else if (msg.type === 'pick_location' && onPickLocation) {
        onPickLocation({ latitude: Number(msg.latitude), longitude: Number(msg.longitude) });
      }
    } catch {
      // ignore invalid message
    }
  };

  return (
    <View style={styles.container}>
      <MapWebView
        ref={webRef}
        originWhitelist={['*']}
        source={{ html: initialHtml, baseUrl: 'https://restaurwar.app' }}
        userAgent="Mozilla/5.0 (Linux; Android 13; RestaurwarGIS) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"
        mixedContentMode="always"
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        style={styles.webview}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surfaceLow,
    overflow: 'hidden',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});

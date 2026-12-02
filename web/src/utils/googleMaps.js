export const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
export const GOOGLE_MAPS_LIBRARIES = ['places'];
export const DEFAULT_MAP_CENTER = { lat: 12.8797, lng: 121.7740 };
export const DEFAULT_MAP_ZOOM = 6;
export const MAP_CONTAINER_STYLE = { width: '100%', height: '100%' };

export const URGENCY_COLORS = {
  LOW: '#2e7d32',
  MEDIUM: '#1565c0',
  HIGH: '#ef6c00',
  CRITICAL: '#c62828',
};

export const URGENCY_LABELS = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

export const parseCoordinates = (latitude, longitude) => {
  if (latitude === '' || longitude === '' || latitude == null || longitude == null) return null;
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
};

const getGeocoder = () => {
  if (!GOOGLE_MAPS_API_KEY || typeof window === 'undefined' || !window.google?.maps) return null;
  return new window.google.maps.Geocoder();
};

export const geocodeAddress = (address) => {
  const geocoder = getGeocoder();
  const value = address?.trim();
  if (!geocoder || !value) return Promise.resolve(null);
  return new Promise((resolve) => {
    geocoder.geocode({ address: value }, (results, status) => {
      const location = results?.[0]?.geometry?.location;
      if (status === 'OK' && location) {
        resolve({
          latitude: location.lat(),
          longitude: location.lng(),
          formattedAddress: results[0].formatted_address || value,
        });
      } else {
        resolve(null);
      }
    });
  });
};

export const reverseGeocode = (latitude, longitude) => {
  const geocoder = getGeocoder();
  if (!geocoder || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return Promise.resolve(null);
  return new Promise((resolve) => {
    geocoder.geocode({ location: { lat: latitude, lng: longitude } }, (results, status) => {
      if (status === 'OK' && results?.[0]) {
        resolve({
          latitude,
          longitude,
          formattedAddress: results[0].formatted_address || '',
        });
      } else {
        resolve(null);
      }
    });
  });
};

export const getCurrentCoordinates = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) {
    reject(new Error('Geolocation is not supported by this browser.'));
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (position) => resolve({
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    }),
    () => reject(new Error('Unable to access your current location. Check browser permissions.')),
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
  );
});

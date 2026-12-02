import { useEffect, useState } from 'react';
import { Autocomplete, GoogleMap, Marker, useJsApiLoader } from '@react-google-maps/api';
import Alert from './Alert';
import Button from './Button';
import Input from './Input';
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  GOOGLE_MAPS_API_KEY,
  GOOGLE_MAPS_LIBRARIES,
  MAP_CONTAINER_STYLE,
  getCurrentCoordinates,
  parseCoordinates,
  reverseGeocode,
} from '../utils/googleMaps';

const MAP_OPTIONS = {
  streetViewControl: false,
  mapTypeControl: false,
  fullscreenControl: false,
  clickableIcons: false,
};

const AUTOCOMPLETE_OPTIONS = {
  componentRestrictions: { country: 'ph' },
  fields: ['formatted_address', 'name', 'geometry'],
};

function CoordinateInputs({ latitude, longitude, errors, onChange }) {
  return (
    <div className="grid grid--two">
      <Input
        label="Latitude (optional)"
        name="latitude"
        type="number"
        step="any"
        placeholder="e.g. 10.3157"
        value={latitude}
        onChange={(event) => onChange({ latitude: event.target.value })}
        error={errors.latitude}
      />
      <Input
        label="Longitude (optional)"
        name="longitude"
        type="number"
        step="any"
        placeholder="e.g. 123.8854"
        value={longitude}
        onChange={(event) => onChange({ longitude: event.target.value })}
        error={errors.longitude}
      />
    </div>
  );
}

function LocationPickerFallback({ location, latitude, longitude, errors, onChange, message }) {
  const [status, setStatus] = useState('');
  const [locating, setLocating] = useState(false);

  const handleUseCurrent = async () => {
    setLocating(true);
    setStatus('');
    try {
      const coordinates = await getCurrentCoordinates();
      onChange({
        latitude: String(coordinates.latitude),
        longitude: String(coordinates.longitude),
      });
      setStatus('Current coordinates captured.');
    } catch (err) {
      setStatus(err.message);
    } finally {
      setLocating(false);
    }
  };

  return (
    <div className="location-picker">
      <Alert variant="warning" title="Map picker unavailable">{message}</Alert>
      <div className="field">
        <label className="field__label" htmlFor="location">Affected location</label>
        <input
          id="location"
          name="location"
          className={`input ${errors.location ? 'input--error' : ''}`.trim()}
          placeholder="Barangay, city, or landmark"
          value={location}
          onChange={(event) => onChange({ location: event.target.value, latitude: '', longitude: '' })}
          aria-invalid={errors.location ? 'true' : undefined}
        />
        {errors.location && <small className="field__error">{errors.location}</small>}
      </div>
      <CoordinateInputs latitude={latitude} longitude={longitude} errors={errors} onChange={onChange} />
      <div className="form-actions">
        <Button type="button" variant="secondary" loading={locating} onClick={handleUseCurrent}>
          Use my current coordinates
        </Button>
      </div>
      {status && <p className="small muted">{status}</p>}
    </div>
  );
}

function GoogleLocationPicker({ location, latitude, longitude, errors, onChange }) {
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'relieflink-google-maps',
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
    libraries: GOOGLE_MAPS_LIBRARIES,
  });
  const [map, setMap] = useState(null);
  const [autocomplete, setAutocomplete] = useState(null);
  const [status, setStatus] = useState('');
  const [locating, setLocating] = useState(false);
  const markerPosition = parseCoordinates(latitude, longitude);
  const markerLat = markerPosition?.lat;
  const markerLng = markerPosition?.lng;
  const center = markerPosition || DEFAULT_MAP_CENTER;

  useEffect(() => {
    if (map && markerLat != null && markerLng != null) {
      map.panTo({ lat: markerLat, lng: markerLng });
      if (map.getZoom() < 10) map.setZoom(13);
    }
  }, [map, markerLat, markerLng]);

  if (loadError) {
    return (
      <LocationPickerFallback
        location={location}
        latitude={latitude}
        longitude={longitude}
        errors={errors}
        onChange={onChange}
        message="Google Maps could not be loaded. Check your connection, API key, and enabled APIs, or enter coordinates manually."
      />
    );
  }

  if (!isLoaded) {
    return (
      <div className="location-picker">
        <div className="map-shell map-shell--picker map-shell--loading">Loading map picker...</div>
        <CoordinateInputs latitude={latitude} longitude={longitude} errors={errors} onChange={onChange} />
      </div>
    );
  }

  const handleLocationChange = (event) => {
    onChange({ location: event.target.value, latitude: '', longitude: '' });
    setStatus('');
  };

  const handlePlaceChanged = () => {
    const place = autocomplete?.getPlace();
    if (!place?.geometry?.location) {
      setStatus('Select a location from the suggestions to pin it on the map.');
      return;
    }
    const lat = place.geometry.location.lat();
    const lng = place.geometry.location.lng();
    onChange({
      location: place.formatted_address || place.name || location,
      latitude: String(lat),
      longitude: String(lng),
    });
    map?.panTo({ lat, lng });
    map?.setZoom(15);
    setStatus('');
  };

  const applyCoordinates = async (lat, lng) => {
    onChange({ latitude: String(lat), longitude: String(lng) });
    const result = await reverseGeocode(lat, lng);
    if (result?.formattedAddress) onChange({ location: result.formattedAddress });
  };

  const handleMapClick = async (event) => {
    if (!event.latLng) return;
    setStatus('Finding the nearest address...');
    await applyCoordinates(event.latLng.lat(), event.latLng.lng());
    setStatus('Location pinned. Edit the location label if needed.');
  };

  const handleMarkerDragEnd = async (event) => {
    if (!event.latLng) return;
    setStatus('Finding the nearest address...');
    await applyCoordinates(event.latLng.lat(), event.latLng.lng());
    setStatus('Location updated. Edit the location label if needed.');
  };

  const handleUseCurrent = async () => {
    setLocating(true);
    setStatus('Getting your current location...');
    try {
      const coordinates = await getCurrentCoordinates();
      map?.panTo({ lat: coordinates.latitude, lng: coordinates.longitude });
      map?.setZoom(15);
      await applyCoordinates(coordinates.latitude, coordinates.longitude);
      setStatus('Using your current location.');
    } catch (err) {
      setStatus(err.message);
    } finally {
      setLocating(false);
    }
  };

  return (
    <div className="location-picker">
      <div className="field">
        <label className="field__label" htmlFor="location">Affected location</label>
        <Autocomplete
          onLoad={setAutocomplete}
          onPlaceChanged={handlePlaceChanged}
          options={AUTOCOMPLETE_OPTIONS}
        >
          <input
            id="location"
            name="location"
            className={`input ${errors.location ? 'input--error' : ''}`.trim()}
            placeholder="Search a barangay, city, or landmark"
            value={location}
            onChange={handleLocationChange}
            aria-invalid={errors.location ? 'true' : undefined}
            autoComplete="off"
          />
        </Autocomplete>
        {errors.location && <small className="field__error">{errors.location}</small>}
      </div>

      <div className="location-picker__map">
        <div className="map-shell map-shell--picker">
          <GoogleMap
            mapContainerStyle={MAP_CONTAINER_STYLE}
            mapContainerClassName="map-canvas"
            center={center}
            zoom={markerPosition ? 13 : DEFAULT_MAP_ZOOM}
            options={MAP_OPTIONS}
            onClick={handleMapClick}
            onLoad={setMap}
            onUnmount={() => setMap(null)}
          >
            {markerPosition && (
              <Marker
                position={markerPosition}
                draggable
                onDragEnd={handleMarkerDragEnd}
                title="Drag to adjust the affected location"
              />
            )}
          </GoogleMap>
        </div>
        <p className="map-picker-hint">
          Search for a place, click the map, or drag the pin. Google Maps may reverse-geocode the pinned point.
        </p>
      </div>

      <CoordinateInputs latitude={latitude} longitude={longitude} errors={errors} onChange={onChange} />
      <div className="form-actions">
        <Button type="button" variant="secondary" loading={locating} onClick={handleUseCurrent}>
          Use my current location
        </Button>
      </div>
      {status && <p className="small muted">{status}</p>}
    </div>
  );
}

export default function LocationPicker(props) {
  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <LocationPickerFallback
        {...props}
        message="Add VITE_GOOGLE_MAPS_API_KEY to web/.env to enable the map picker. You can still enter coordinates manually."
      />
    );
  }
  return <GoogleLocationPicker {...props} />;
}

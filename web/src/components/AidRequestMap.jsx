import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { GoogleMap, InfoWindow, Marker, useJsApiLoader } from '@react-google-maps/api';
import Alert from './Alert';
import Badge from './Badge';
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  GOOGLE_MAPS_API_KEY,
  GOOGLE_MAPS_LIBRARIES,
  MAP_CONTAINER_STYLE,
  URGENCY_COLORS,
  URGENCY_LABELS,
  parseCoordinates,
} from '../utils/googleMaps';

const MAP_OPTIONS = {
  streetViewControl: false,
  mapTypeControl: false,
  fullscreenControl: true,
  clickableIcons: false,
};

const STATUS_META = {
  APPROVED: { label: 'Approved', tone: 'approved' },
  IN_PROGRESS: { label: 'In Progress', tone: 'in-progress' },
};

const URGENCY_TONE = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
};

function MapFallback({ message }) {
  return (
    <div className="map-fallback">
      <Alert variant="warning" title="Map unavailable">{message}</Alert>
      <Link className="btn btn--secondary" to="/requests">Continue with list view</Link>
    </div>
  );
}

function GoogleAidRequestMap({ requests }) {
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'relieflink-google-maps',
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
    libraries: GOOGLE_MAPS_LIBRARIES,
  });
  const [map, setMap] = useState(null);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    setSelected((current) => (
      current && requests.some((request) => request.id === current.id) ? current : null
    ));
  }, [requests]);

  const mappedRequests = useMemo(() => requests
    .map((request) => ({ ...request, coordinates: parseCoordinates(request.latitude, request.longitude) }))
    .filter((request) => request.coordinates), [requests]);
  const missingCount = requests.length - mappedRequests.length;

  const center = useMemo(() => {
    if (!mappedRequests.length) return DEFAULT_MAP_CENTER;
    const totals = mappedRequests.reduce((sum, request) => ({
      lat: sum.lat + request.coordinates.lat,
      lng: sum.lng + request.coordinates.lng,
    }), { lat: 0, lng: 0 });
    return {
      lat: totals.lat / mappedRequests.length,
      lng: totals.lng / mappedRequests.length,
    };
  }, [mappedRequests]);

  useEffect(() => {
    if (!map || !mappedRequests.length) return;
    if (mappedRequests.length === 1) {
      map.setCenter(mappedRequests[0].coordinates);
      map.setZoom(12);
      return;
    }
    const bounds = new window.google.maps.LatLngBounds();
    mappedRequests.forEach((request) => bounds.extend(request.coordinates));
    map.fitBounds(bounds, 48);
  }, [map, mappedRequests]);

  if (loadError) {
    return (
      <MapFallback message="Google Maps could not be loaded. Check your connection and API key, then try again." />
    );
  }

  if (!isLoaded) {
    return <div className="map-shell map-shell--loading">Loading map...</div>;
  }

  return (
    <div>
      <div className="map-summary">
        <span><strong>{mappedRequests.length}</strong> verified request{mappedRequests.length === 1 ? '' : 's'} mapped</span>
        {missingCount > 0 && (
          <span>{missingCount} request{missingCount === 1 ? '' : 's'} not shown because coordinates are missing.</span>
        )}
        <Link className="map-summary__link" to="/requests">Open list view</Link>
      </div>

      <div className="map-shell">
        <GoogleMap
          mapContainerStyle={MAP_CONTAINER_STYLE}
          mapContainerClassName="map-canvas"
          center={center}
          zoom={DEFAULT_MAP_ZOOM}
          options={MAP_OPTIONS}
          onLoad={setMap}
          onUnmount={() => setMap(null)}
        >
          {mappedRequests.map((request) => (
            <Marker
              key={request.id}
              position={request.coordinates}
              title={`${request.title} - ${URGENCY_LABELS[request.urgencyLevel] || request.urgencyLevel}`}
              onClick={() => setSelected(request)}
              icon={{
                path: window.google.maps.SymbolPath.CIRCLE,
                fillColor: URGENCY_COLORS[request.urgencyLevel] || '#64748b',
                fillOpacity: 1,
                strokeColor: '#ffffff',
                strokeWeight: 2,
                scale: selected?.id === request.id ? 13 : 10,
              }}
            />
          ))}

          {selected && (
            <InfoWindow
              position={selected.coordinates}
              onCloseClick={() => setSelected(null)}
            >
              <div className="map-info-window">
                <div className="map-info-window__meta">
                  <Badge tone={URGENCY_TONE[selected.urgencyLevel] || 'neutral'}>
                    {URGENCY_LABELS[selected.urgencyLevel] || selected.urgencyLevel}
                  </Badge>
                  <Badge tone={STATUS_META[selected.status]?.tone || 'neutral'}>
                    {STATUS_META[selected.status]?.label || selected.status}
                  </Badge>
                </div>
                <h3>{selected.title}</h3>
                <p className="small muted">{selected.location}</p>
                <ul className="resource-tags">
                  {selected.resources.map((resource) => (
                    <li key={resource.id}>
                      <span>{resource.resourceName}</span>
                      <strong>{resource.quantityNeeded} {resource.unit}</strong>
                    </li>
                  ))}
                </ul>
                <Link className="btn btn--primary btn--sm" to={`/requests/${selected.id}`}>View & Donate</Link>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>

        {mappedRequests.length === 0 && (
          <div className="map-empty-note">
            No verified requests with coordinates are available yet.
          </div>
        )}

        <div className="map-legend" aria-label="Urgency color legend">
          {Object.entries(URGENCY_LABELS).map(([urgency, label]) => (
            <span className="map-legend__item" key={urgency}>
              <span className="map-legend__dot" style={{ background: URGENCY_COLORS[urgency] }} />
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AidRequestMap({ requests = [] }) {
  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <MapFallback message="Add VITE_GOOGLE_MAPS_API_KEY to web/.env to enable the aid request map. You can continue with the list view." />
    );
  }
  return <GoogleAidRequestMap requests={requests} />;
}

import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, LocateFixed, MapPin, RefreshCw } from 'lucide-react';
import { api } from '../services/api.js';

function loadGoogleMaps(mapsKey) {
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (window.trimuryaMapsPromise) return window.trimuryaMapsPromise;
  window.trimuryaMapsPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(mapsKey)}&v=weekly`;
    script.async = true;
    script.onload = () => resolve(window.google.maps);
    script.onerror = () => {
      window.trimuryaMapsPromise = null;
      script.remove();
      reject(new Error('Google Maps could not load. Check the Maps API key and enabled APIs.'));
    };
    document.head.appendChild(script);
  });
  return window.trimuryaMapsPromise;
}

export default function DemandMap({ onBack }) {
  const mapElement = useRef(null);
  const mapRef = useRef(null);
  const overlayRefs = useRef([]);
  const [position, setPosition] = useState(null);
  const [demand, setDemand] = useState([]);
  const [permission, setPermission] = useState('pending');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mapReady, setMapReady] = useState(false);
  const [mapsKey, setMapsKey] = useState('');

  useEffect(() => {
    let cancelled = false;
    api.get('/rider/integrations/google-maps-key')
      .then(({ data }) => { if (!cancelled) setMapsKey(data.data.apiKey || ''); })
      .catch((err) => { if (!cancelled) setError(err.response?.data?.message || 'Could not load Google Maps settings.'); });
    return () => { cancelled = true; };
  }, []);

  function locate() {
    if (!navigator.geolocation) {
      setPermission('denied');
      setError('Location is not available in this browser.');
      return;
    }
    setBusy(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosition({ lat: coords.latitude, lng: coords.longitude });
        setPermission('granted');
      },
      () => {
        setPermission('denied');
        setError('Allow location access to find delivery demand near you.');
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  }

  useEffect(() => { locate(); }, []);

  useEffect(() => {
    if (!position) return;
    let cancelled = false;
    setBusy(true);
    api.get('/rider/demand-map', { params: position })
      .then(({ data }) => { if (!cancelled) setDemand(data.data.demand || []); })
      .catch((err) => { if (!cancelled) setError(err.response?.data?.message || 'Could not load nearby delivery demand.'); })
      .finally(() => { if (!cancelled) setBusy(false); });
    return () => { cancelled = true; };
  }, [position]);

  useEffect(() => {
    if (!position || !mapsKey || !mapElement.current) return;
    let cancelled = false;
    loadGoogleMaps(mapsKey).then((maps) => {
      if (cancelled || !mapElement.current) return;
      const map = mapRef.current || new maps.Map(mapElement.current, {
        center: position,
        zoom: 13,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
        clickableIcons: false,
      });
      mapRef.current = map;
      map.setCenter(position);
      overlayRefs.current.forEach((overlay) => overlay.setMap(null));
      overlayRefs.current = [];
      overlayRefs.current.push(new maps.Circle({
        map,
        center: position,
        radius: 75,
        fillColor: '#2878e8',
        fillOpacity: 0.95,
        strokeColor: '#ffffff',
        strokeWeight: 3,
        clickable: false,
      }));
      const colors = { HIGH: '#128C55', MEDIUM: '#FF8A32', LOW: '#FFC857' };
      demand.forEach((area) => {
        const color = colors[area.level] || colors.LOW;
        const circle = new maps.Circle({
          map,
          center: { lat: area.lat, lng: area.lng },
          radius: area.level === 'HIGH' ? 650 : area.level === 'MEDIUM' ? 420 : 240,
          fillColor: color,
          fillOpacity: 0.35,
          strokeColor: color,
          strokeOpacity: 0.9,
          strokeWeight: 2,
        });
        const info = new maps.InfoWindow({ content: `<div style="font:13px Arial,sans-serif"><b>${area.level} DEMAND</b><br>${area.orderCount} ONDC orders in the last 24 hours<br>${area.storeCount} pickup locations</div>` });
        circle.addListener('click', () => info.open({ map, anchor: circle }));
        overlayRefs.current.push(circle);
      });
      setMapReady(true);
    }).catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [position, demand, mapsKey]);

  const googleMapsUrl = position
    ? `https://www.google.com/maps/search/?api=1&query=${position.lat},${position.lng}`
    : 'https://www.google.com/maps';

  return <section className="demand-page">
    <button className="text-link demand-back" onClick={onBack}><ArrowLeft size={16}/> Rider home</button>
    <div className="demand-heading"><div><div className="eyebrow">RIDER TOOLS</div><h1>Demand near you</h1><p>Live demand based on ONDC orders received in the last 24 hours.</p></div><button className="secondary-btn demand-refresh" onClick={locate} disabled={busy}><RefreshCw size={15}/> Refresh</button></div>
    {error && <div className="error-box demand-error">{error}</div>}
    {permission === 'pending' || busy && !position ? <div className="panel demand-loading"><LocateFixed size={20}/><span>Finding nearby demand…</span></div> : null}
    {permission === 'denied' && <button className="primary-btn" onClick={locate}>Enable location</button>}
    {position && <>
      <div className="demand-map-shell panel">
        {mapsKey ? <div className="demand-map-canvas" ref={mapElement} aria-label="Google map showing nearby delivery demand"/> : <div className="demand-map-missing"><MapPin size={28}/><b>Google Maps key is not configured</b><span>Ask a superadmin to add and enable the Google Maps integration in Settings.</span><a className="primary-btn" href={googleMapsUrl} target="_blank" rel="noreferrer">Open my location in Google Maps</a></div>}
        <div className="demand-map-legend"><span><i className="high"/>High</span><span><i className="medium"/>Medium</span><span><i className="low"/>Low</span><small>{demand.length} demand areas</small></div>
      </div>
      <div className="demand-summary"><b>{demand.reduce((sum, area) => sum + area.orderCount, 0)} orders</b><span>within 20 km · last 24 hours</span><a href={googleMapsUrl} target="_blank" rel="noreferrer">Open Google Maps ↗</a></div>
      {!demand.length && <div className="panel demand-empty"><div className="demand-empty-icon"><MapPin/></div><b>No delivery demand nearby right now</b><span>New demand areas appear as ONDC orders arrive with pickup coordinates.</span></div>}
    </>}
    {mapReady && <span className="sr-only">Google map ready</span>}
  </section>;
}

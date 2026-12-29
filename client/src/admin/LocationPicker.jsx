import { useEffect, useRef, useState } from 'react';
import MapView, { placed } from '../components/MapView.jsx';

export function LocationPicker({ g, put, addressLabel }) {
  const [q, setQ] = useState(g.address || ''),
    [found, setFound] = useState([]),
    [msg, setMsg] = useState(''),
    [loading, setLoading] = useState(false),
    [locating, setLocating] = useState(false);
  const selectedAddress = useRef(g.address || '');
  const pick = (lat, lng) => {
    put('lat', lat);
    put('lng', lng);
  };
  useEffect(() => {
    const text = q.trim();
    if (text === selectedAddress.current || text.length < 2) {
      setFound([]);
      setMsg(text.length === 1 ? 'Enter at least two characters.' : '');
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setMsg('');
      try {
        const params = new URLSearchParams({ q: text, limit: '5', lang: 'en' });
        const res = await fetch(`https://photon.komoot.io/api/?${params}`, { signal: controller.signal });
        if (!res.ok) throw new Error(`Location search failed (${res.status})`);
        const data = await res.json();
        if (!Array.isArray(data.features)) throw new Error('Invalid location search response');
        const rows = data.features
          .filter((feature) => feature.geometry?.coordinates?.length === 2)
          .map((feature) => {
            const p = feature.properties || {};
            const name = [p.name, p.street, p.housenumber, p.city, p.state, p.country]
              .filter(Boolean)
              .filter((value, index, values) => values.indexOf(value) === index)
              .join(', ');
            return { ...feature, label: name || p.osm_key || '', id: `${p.osm_type}-${p.osm_id}` };
          })
          .filter((feature) => feature.label);
        setFound(rows);
        setMsg(rows.length ? '' : 'No places found. You can select a location on the map.');
      } catch (error) {
        if (error.name === 'AbortError') return;
        setFound([]);
        setMsg('Location search failed. Check your connection or click the map.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q]);

  const changeAddress = (value) => {
    selectedAddress.current = '';
    setQ(value);
    put('address', value);
  };
  const clearPin = () => {
    put('lat', '');
    put('lng', '');
    setMsg('Map pin removed.');
  };
  const select = (feature) => {
    const [lng, lat] = feature.geometry.coordinates;
    selectedAddress.current = feature.label;
    setQ(feature.label);
    put('address', feature.label);
    pick(lat, lng);
    setFound([]);
    setMsg('');
  };
  const locate = () => {
    if (!navigator.geolocation) {
      setMsg('Location is not supported by this browser. Search for a place or click the map.');
      return;
    }
    setLocating(true);
    setMsg('');
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const lat = Number(coords.latitude.toFixed(6));
        const lng = Number(coords.longitude.toFixed(6));
        pick(lat, lng);
        try {
          const params = new URLSearchParams({ lat: String(lat), lon: String(lng), lang: 'en' });
          const res = await fetch(`https://photon.komoot.io/reverse?${params}`);
          if (!res.ok) throw new Error(`Location lookup failed (${res.status})`);
          const data = await res.json();
          const feature = data.features?.find((item) => item.geometry?.coordinates?.length === 2);
          const p = feature?.properties || {};
          const label = [p.name, p.street, p.housenumber, p.city, p.state, p.country]
            .filter(Boolean)
            .filter((value, index, values) => values.indexOf(value) === index)
            .join(', ');
          if (!label) throw new Error('No address found for current location');
          selectedAddress.current = label;
          setQ(label);
          put('address', label);
          setFound([]);
          setMsg('');
        } catch {
          setMsg(
            'The map pin is set, but the address could not be found. Enter the address manually.',
          );
        } finally {
          setLocating(false);
        }
      },
      (error) => {
        setLocating(false);
        setMsg(
          error.code === 1
            ? 'Location permission was denied. Allow access in your browser settings.'
            : error.code === 3
              ? 'Location request timed out. Try again or search for a place.'
              : 'Current location is unavailable. Search for a place or click the map.',
        );
      },
    );
  };

  return (
    <div className="card location-picker">
      <h3>Location</h3>
      <label className="location-search">
        {addressLabel}
        <input
          type="search"
          autoComplete="off"
          aria-label="Address or place name"
          aria-autocomplete="list"
          aria-controls="location-suggestions"
          aria-expanded={found.length > 0}
          placeholder="Type an address or place name"
          value={q}
          disabled={locating}
          onChange={(e) => changeAddress(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setFound([]);
          }}
        />
      </label>
      {found.length > 0 && (
        <div id="location-suggestions" className="location-suggestions" role="listbox">
          {found.map((feature) => (
            <button
              type="button"
              className="result"
              role="option"
              aria-selected="false"
              key={feature.id}
              onClick={() => select(feature)}
            >
              {feature.label}
            </button>
          ))}
        </div>
      )}
      <div className="location-actions">
        <button type="button" onClick={locate} disabled={locating}>
          {locating ? 'Locating…' : 'Use my current location'}
        </button>
        {placed(g) && (
          <button type="button" className="button-secondary" onClick={clearPin}>
            Remove map pin
          </button>
        )}
      </div>
      <p className="location-status" aria-live="polite">
        {loading ? 'Searching places…' : msg}
      </p>
      <p className="location-hint">
        Search for a place or use your current location. Click the map to place a pin, drag it to adjust, or remove it with the button.
      </p>
      <MapView
        points={placed(g) ? [{ lat: Number(g.lat), lng: Number(g.lng), label: 'Selected location' }] : []}
        onPick={pick}
        clockwiseLabel="Hold to rotate map clockwise"
        counterclockwiseLabel="Hold to rotate map counterclockwise"
      />
    </div>
  );
}

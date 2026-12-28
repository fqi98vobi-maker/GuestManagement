import { useEffect, useRef, useState } from 'react';
import MapView, { placed } from '../components/MapView.jsx';

export function LocationPicker({ g, put, zh, addressLabel }) {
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
      setMsg(text.length === 1 ? (zh ? '请至少输入两个字符。' : 'Enter at least two characters.') : '');
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setMsg('');
      try {
        const params = new URLSearchParams({ q: text, limit: '5', lang: zh ? 'zh' : 'en' });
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
        setMsg(rows.length ? '' : zh ? '未找到地点。可在地图上直接选择位置。' : 'No places found. You can select a location on the map.');
      } catch (error) {
        if (error.name === 'AbortError') return;
        setFound([]);
        setMsg(zh ? '位置搜索失败，请检查网络或直接点击地图。' : 'Location search failed. Check your connection or click the map.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, zh]);

  const changeAddress = (value) => {
    selectedAddress.current = '';
    setQ(value);
    put('address', value);
  };
  const clearPin = () => {
    put('lat', '');
    put('lng', '');
    setMsg(zh ? '已移除地图标记。' : 'Map pin removed.');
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
      setMsg(zh ? '此浏览器不支持定位。请搜索地址或点击地图。' : 'Location is not supported by this browser. Search for a place or click the map.');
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
          const params = new URLSearchParams({ lat: String(lat), lon: String(lng), lang: zh ? 'zh' : 'en' });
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
          setMsg(zh ? '已定位到当前位置。' : 'Pinned your current location.');
        } catch {
          setMsg(
            zh
              ? '地图标记已放置，但未能识别地址。请手动填写地址。'
              : 'The map pin is set, but the address could not be found. Enter the address manually.',
          );
        } finally {
          setLocating(false);
        }
      },
      (error) => {
        setLocating(false);
        setMsg(
          error.code === 1
            ? zh
              ? '定位权限被拒绝。请在浏览器设置中允许位置访问。'
              : 'Location permission was denied. Allow access in your browser settings.'
            : error.code === 3
              ? zh
                ? '定位超时，请重试或搜索地址。'
                : 'Location request timed out. Try again or search for a place.'
              : zh
                ? '无法获取当前位置。请搜索地址或点击地图。'
                : 'Current location is unavailable. Search for a place or click the map.',
        );
      },
    );
  };

  return (
    <div className="card location-picker">
      <h3>{zh ? '位置' : 'Location'}</h3>
      <label className="location-search">
        {addressLabel}
        <input
          type="search"
          autoComplete="off"
          aria-label={zh ? '地址或地名' : 'Address or place name'}
          aria-autocomplete="list"
          aria-controls="location-suggestions"
          aria-expanded={found.length > 0}
          placeholder={zh ? '输入地址或地名' : 'Type an address or place name'}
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
          {locating ? (zh ? '正在定位…' : 'Locating…') : zh ? '使用当前位置' : 'Use my current location'}
        </button>
        {placed(g) && (
          <button type="button" className="button-secondary" onClick={clearPin}>
            {zh ? '移除地图标记' : 'Remove map pin'}
          </button>
        )}
      </div>
      <p className="location-status" aria-live="polite">
        {loading ? (zh ? '正在搜索地点…' : 'Searching places…') : msg}
      </p>
      <p className="location-hint">
        {zh
          ? '可搜索地址或使用当前位置；点击地图可放置标记，拖动可调整，使用“移除地图标记”清除。'
          : 'Search for a place or use your current location. Click the map to place a pin, drag it to adjust, or remove it with the button.'}
      </p>
      <MapView
        points={placed(g) ? [{ lat: Number(g.lat), lng: Number(g.lng), label: zh ? '选定位置' : 'Selected location' }] : []}
        onPick={pick}
        clockwiseLabel={zh ? '按住可顺时针旋转地图' : 'Hold to rotate map clockwise'}
        counterclockwiseLabel={zh ? '按住可逆时针旋转地图' : 'Hold to rotate map counterclockwise'}
      />
    </div>
  );
}

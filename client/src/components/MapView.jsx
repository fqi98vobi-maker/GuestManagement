import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet-rotate';
import 'leaflet/dist/leaflet.css';

const pin = L.divIcon({ className: 'pin', iconSize: [26, 26], iconAnchor: [13, 31] });
export const placed = (g) => {
  if (!g || [g.lat, g.lng].some((value) => value === '' || value == null)) return false;
  const lat = Number(g.lat);
  const lng = Number(g.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
};

// points: [{lat, lng, label, href}], onPick를 주면 지도에서 위치 지정
export default function MapView({
  points,
  onPick,
  clockwiseLabel = 'Hold to rotate map clockwise',
  counterclockwiseLabel = 'Hold to rotate map counterclockwise',
}) {
  const box = useRef(),
    map = useRef(),
    layer = useRef(),
    pick = useRef(),
    rotateButtons = useRef([]);
  pick.current = onPick;
  const set = (p) => pick.current?.(Number(p.lat.toFixed(6)), Number(p.lng.toFixed(6)));
  useEffect(() => {
    const m = (map.current = L.map(box.current, {
      zoomControl: false,
      scrollWheelZoom: true,
      rotate: true,
      rotateControl: false,
      shiftKeyRotate: false,
      pitchDrag: false,
      touchRotate: false,
      touchPitch: false,
    }).setView([37.5665, 126.978], 7));
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(m);
    let frame = 0,
      stopRotation = () => {},
      previousTime,
      direction = 1;
    const control = L.control({ position: 'topright' });
    control.onAdd = () => {
      const group = L.DomUtil.create('div', 'rotate-map-control-group');
      const buttons = [
        { icon: '↶', label: counterclockwiseLabel, direction: -1 },
        { icon: '↷', label: clockwiseLabel, direction: 1 },
      ];
      const rotate = (time) => {
        if (previousTime !== undefined)
          m.setBearing((m.getBearing() + direction * (time - previousTime) * 0.02 + 360) % 360);
        previousTime = time;
        frame = requestAnimationFrame(rotate);
      };
      const start = (event, turn) => {
        if (event.type === 'pointerdown') {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
        } else {
          if (![' ', 'Enter'].includes(event.key)) return;
          event.preventDefault();
          if (event.repeat) return;
        }
        direction = turn;
        if (!frame) {
          previousTime = undefined;
          frame = requestAnimationFrame(rotate);
        }
      };
      const stop = () => {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        previousTime = undefined;
      };
      stopRotation = stop;
      rotateButtons.current = buttons.map(({ icon, label, direction: turn }) => {
        const button = L.DomUtil.create('button', 'rotate-map-control', group);
        button.type = 'button';
        button.textContent = icon;
        button.title = label;
        button.setAttribute('aria-label', label);
        L.DomEvent.disableClickPropagation(button);
        L.DomEvent.disableScrollPropagation(button);
        button.addEventListener('pointerdown', (event) => start(event, turn));
        button.addEventListener('pointerup', stop);
        button.addEventListener('pointercancel', stop);
        button.addEventListener('lostpointercapture', stop);
        button.addEventListener('keydown', (event) => start(event, turn));
        button.addEventListener('keyup', stop);
        button.addEventListener('blur', stop);
        button.addEventListener('contextmenu', (event) => event.preventDefault());
        return button;
      });
      return group;
    };
    control.addTo(m);
    layer.current = L.layerGroup().addTo(m);
    m.on('click', (e) => set(e.latlng.wrap()));
    return () => {
      stopRotation();
      rotateButtons.current = [];
      m.remove();
    };
  }, []);
  useEffect(() => {
    rotateButtons.current.forEach((button, i) => {
      const label = i === 0 ? counterclockwiseLabel : clockwiseLabel;
      button.title = label;
      button.setAttribute('aria-label', label);
    });
  }, [clockwiseLabel, counterclockwiseLabel]);
  const key = JSON.stringify(points);
  useEffect(() => {
    layer.current.clearLayers();
    for (const p of points) {
      const mark = L.marker([p.lat, p.lng], { icon: pin, draggable: !!pick.current, title: p.label }).addTo(layer.current);
      mark.on('dragend', () => set(mark.getLatLng().wrap()));
      if (p.href) mark.on('click', () => (location.hash = p.href));
    }
    if (points.length > 1) map.current.fitBounds(points.map((p) => [p.lat, p.lng]), { padding: [40, 40], maxZoom: 15 });
    else if (points.length) map.current.setView([points[0].lat, points[0].lng], Math.max(map.current.getZoom(), 16));
  }, [key]);
  return <div className="map" ref={box} />;
}

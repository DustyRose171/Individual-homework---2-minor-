import L from 'leaflet';
import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { TURKEY_CENTER, TURKEY_ZOOM } from '../constants.js';

// Кнопка под зумом: возвращает исходный обзор Турции после панорамирования.
export default function ResetViewControl() {
  const map = useMap();

  useEffect(() => {
    const control = L.control({ position: 'topleft' });

    control.onAdd = () => {
      const container = L.DomUtil.create('div', 'leaflet-bar reset-view-control');
      const button = L.DomUtil.create('button', 'reset-view-button', container);
      button.type = 'button';
      button.title = 'Вернуть обзор Турции';
      button.setAttribute('aria-label', 'Вернуть обзор Турции');
      button.innerHTML =
        '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false">' +
        '<path d="M13.2 8a5.2 5.2 0 1 1-1.5-3.7" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
        '<path d="M13.2 2.8v3.1h-3.1" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>';

      L.DomEvent.disableClickPropagation(container);
      L.DomEvent.on(button, 'click', () => {
        map.setView(TURKEY_CENTER, TURKEY_ZOOM);
      });

      return container;
    };

    control.addTo(map);
    return () => control.remove();
  }, [map]);

  return null;
}

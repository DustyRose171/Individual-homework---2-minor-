import L from 'leaflet';
import { useEffect, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, ZoomControl, useMap } from 'react-leaflet';
import { NO_DESCRIPTION, TURKEY_CENTER, TURKEY_ZOOM, TYPE_COLOR, TYPE_LABEL } from '../constants.js';
import { useAuth } from '../auth/AuthContext.jsx';
import PlaceNote from './PlaceNote.jsx';
import PlaceFavorite from './PlaceFavorite.jsx';
import PlacePhoto from './PlacePhoto.jsx';
import ResetViewControl from './ResetViewControl.jsx';

const ICON_SIZE = 15;
const FAVORITE_ICON_SIZE = 19;
const POPUP_DESCRIPTION_LIMIT = 300;

function iconFor(place, favorite) {
  const size = favorite ? FAVORITE_ICON_SIZE : ICON_SIZE;
  return L.divIcon({
    className: favorite ? 'site-marker site-marker--favorite' : 'site-marker',
    html: `<span data-site-id="${place.id}" style="color:${TYPE_COLOR[place.type]}"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function truncate(text, limit) {
  return text.length > limit ? `${text.slice(0, limit).trimEnd()}…` : text;
}

// Панель управления перекрывает левую часть карты. Если попап открылся под ней,
// сдвигаем карту ровно настолько, чтобы облачко стало видно целиком.
function PopupPanIntoView() {
  const map = useMap();

  useEffect(() => {
    const handlePopupOpen = (event) => {
      // Ждём, пока Leaflet закончит собственную расстановку попапа.
      setTimeout(() => {
        const popupElement = event.popup.getElement();
        // Правая колонка: панель и блок аккаунта под ней
        const panelElement = document.querySelector('.sidebar') ?? document.querySelector('.panel');
        if (!popupElement || !panelElement) return;

        const panelRect = panelElement.getBoundingClientRect();
        if (panelRect.width >= window.innerWidth) return; // мобильная раскладка: панель сверху

        const gap = 12;
        const popupRect = popupElement.getBoundingClientRect();
        const shift = popupRect.right - (panelRect.left - gap);
        if (shift > 0) {
          map.panBy([shift, 0], { animate: false });
        }
      }, 0);
    };

    map.on('popupopen', handlePopupOpen);
    return () => {
      map.off('popupopen', handlePopupOpen);
    };
  }, [map]);

  return null;
}

// На телефоне панель занимает верх экрана, и карточка выше оставшейся карты.
// Ограничиваем её высоту остатком карты — Leaflet включает внутреннюю прокрутку.
function usePopupMaxHeight() {
  const [maxHeight, setMaxHeight] = useState(null);

  useEffect(() => {
    const update = () => {
      const sidebar = document.querySelector('.sidebar') ?? document.querySelector('.panel');
      if (window.innerWidth >= 768 || !sidebar) {
        setMaxHeight(null);
        return;
      }
      const available = window.innerHeight - sidebar.getBoundingClientRect().bottom - 24;
      setMaxHeight(Math.max(150, Math.round(available)));
    };

    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return maxHeight ?? undefined;
}

export default function MapView({ places }) {
  const { favorites } = useAuth();
  const popupMaxHeight = usePopupMaxHeight();

  return (
    <MapContainer className="map" center={TURKEY_CENTER} zoom={TURKEY_ZOOM} minZoom={4} zoomControl={false}>
      <ZoomControl position="topleft" />
      <ResetViewControl />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <PopupPanIntoView />
      {places.map((place) => (
        <Marker key={place.id} position={[place.lat, place.lon]} icon={iconFor(place, Boolean(favorites[place.id]))}>
          <Popup maxHeight={popupMaxHeight}>
            <div className="popup">
              <h3 className="h6 mb-1">{place.name}</h3>
              <p className="popup-type small text-body-secondary fst-italic mb-2">{TYPE_LABEL[place.type]}</p>
              <PlaceFavorite placeId={place.id} />
              <PlacePhoto place={place} />
              <p className="popup-description small mb-2">
                {place.description ? truncate(place.description, POPUP_DESCRIPTION_LIMIT) : NO_DESCRIPTION}
              </p>
              {place.source_url && (
                <a className="popup-link" href={place.source_url} target="_blank" rel="noreferrer">
                  Источник
                </a>
              )}
              <PlaceNote placeId={place.id} />
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

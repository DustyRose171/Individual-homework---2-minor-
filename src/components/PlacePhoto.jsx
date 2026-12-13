import { useState } from 'react';
import { placePhotoUrl } from '../place-photo.js';

// Одно фото в карточке. Если ссылка битая или изображение не загрузилось,
// блок не показывается — карточка остаётся рабочей.
export default function PlacePhoto({ place }) {
  const [failed, setFailed] = useState(false);
  const url = placePhotoUrl(place);

  if (!url || failed) return null;

  const image = (
    <img src={url} alt={`Фото: ${place.name}`} loading="lazy" decoding="async" onError={() => setFailed(true)} />
  );

  return (
    <figure className="popup-photo">
      {place.source_url ? (
        <a href={place.source_url} target="_blank" rel="noreferrer" title="Открыть источник">
          {image}
        </a>
      ) : (
        image
      )}
    </figure>
  );
}

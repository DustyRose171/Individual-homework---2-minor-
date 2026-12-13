// Фото для карточки объекта: берём image_url из датасета.
// Часть ссылок ведёт на служебные заглушки (карта Турции, иконка книги) —
// их пропускаем, чтобы в карточке не появлялось «фото», не относящееся к месту.
const PLACEHOLDER = /location_map|Question_book|relief_location|Kiepert|Map_of_/i;

// Wikimedia разрешает горячие ссылки только на стандартные ширины превью
// (20, 40, 60, 120, 250, 330, 500, 960, 1280…); на прочие отвечает 400.
// 500px — ближайший стандарт, достаточный для карточки 268px на экранах 2x.
const THUMB_WIDTH = 500;

export function placePhotoUrl(place) {
  const url = String(place?.image_url ?? '').trim();
  if (!url) return null;
  if (PLACEHOLDER.test(url)) return null;
  if (!url.includes('/thumb/')) return null;
  return url.replace(/\/\d+px-/, `/${THUMB_WIDTH}px-`);
}

export const TYPES = [
  { id: 'all', label: 'Все' },
  { id: 'greek', label: 'Греческие', color: '#2C5F7C' },
  { id: 'roman', label: 'Римские', color: '#8B2E2E' },
  { id: 'mixed', label: 'Смешанные', color: '#4F6B3F' },
];

export const TYPE_LABEL = {
  greek: 'Греческий',
  roman: 'Римский',
  mixed: 'Смешанный',
};

export const TYPE_COLOR = {
  greek: '#2C5F7C',
  roman: '#8B2E2E',
  mixed: '#4F6B3F',
};

export const REGIONS = [
  { id: 'west', label: 'Запад' },
  { id: 'center', label: 'Центр и Юг' },
  { id: 'east', label: 'Восток' },
];

export const NO_DESCRIPTION = 'Описание отсутствует';

// Исходный обзор карты: середина Турции и масштаб, на котором видны все 332 маркера.
export const TURKEY_CENTER = [39, 35];
export const TURKEY_ZOOM = 6;

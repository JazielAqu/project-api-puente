export const LOTERIA_CARD_CATALOG_SEED = [
  { code: 'bed', displayName: 'Bed', imageKey: 'graphics/loteria/bed.png' },
  { code: 'fridge', displayName: 'Fridge', imageKey: 'graphics/loteria/fridge.png' },
  { code: 'key', displayName: 'Key', imageKey: 'graphics/loteria/key.png' },
  { code: 'lamp', displayName: 'Lamp', imageKey: 'graphics/loteria/lamp.png' },
  { code: 'marker', displayName: 'Marker', imageKey: 'graphics/loteria/marker.png' },
  { code: 'mirror', displayName: 'Mirror', imageKey: 'graphics/loteria/mirror.png' },
  { code: 'mug', displayName: 'Mug', imageKey: 'graphics/loteria/mug.png' },
  { code: 'pencil', displayName: 'Pencil', imageKey: 'graphics/loteria/pencil.png' },
  { code: 'pillow', displayName: 'Pillow', imageKey: 'graphics/loteria/pillow.png' },
  { code: 'plate', displayName: 'Plate', imageKey: 'graphics/loteria/plate.png' },
  { code: 'pot', displayName: 'Pot', imageKey: 'graphics/loteria/pot.png' },
  { code: 'soap', displayName: 'Soap', imageKey: 'graphics/loteria/soap.png' },
  { code: 'table', displayName: 'Table', imageKey: 'graphics/loteria/table.png' },
  { code: 'television', displayName: 'Television', imageKey: 'graphics/loteria/television.png' },
  { code: 'toilet', displayName: 'Toilet', imageKey: 'graphics/loteria/toilet.png' },
  { code: 'wallet', displayName: 'Wallet', imageKey: 'graphics/loteria/wallet.png' },
];

export function normalizeLoteriaCatalogSeed(cards = LOTERIA_CARD_CATALOG_SEED) {
  return cards.map((card) => ({
    code: String(card.code).trim(),
    displayName: String(card.displayName).trim(),
    imageKey: String(card.imageKey).trim(),
    imageUrl: card.imageUrl ? String(card.imageUrl).trim() : null,
    isActive: card.isActive !== false,
  }));
}

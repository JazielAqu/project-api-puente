export const LOTERIA_CARD_CATALOG_SEED = [
  { code: 'el_gallo', displayName: 'El Gallo', imageKey: 'loteria/el_gallo.png' },
  { code: 'el_diablito', displayName: 'El Diablito', imageKey: 'loteria/el_diablito.png' },
  { code: 'la_dama', displayName: 'La Dama', imageKey: 'loteria/la_dama.png' },
  { code: 'el_catrin', displayName: 'El Catrin', imageKey: 'loteria/el_catrin.png' },
  { code: 'el_paraguas', displayName: 'El Paraguas', imageKey: 'loteria/el_paraguas.png' },
  { code: 'la_sirena', displayName: 'La Sirena', imageKey: 'loteria/la_sirena.png' },
  { code: 'la_escalera', displayName: 'La Escalera', imageKey: 'loteria/la_escalera.png' },
  { code: 'la_botella', displayName: 'La Botella', imageKey: 'loteria/la_botella.png' },
  { code: 'el_barril', displayName: 'El Barril', imageKey: 'loteria/el_barril.png' },
  { code: 'el_arbol', displayName: 'El Arbol', imageKey: 'loteria/el_arbol.png' },
  { code: 'el_melon', displayName: 'El Melon', imageKey: 'loteria/el_melon.png' },
  { code: 'el_valiente', displayName: 'El Valiente', imageKey: 'loteria/el_valiente.png' },
  { code: 'el_gorrito', displayName: 'El Gorrito', imageKey: 'loteria/el_gorrito.png' },
  { code: 'la_muerte', displayName: 'La Muerte', imageKey: 'loteria/la_muerte.png' },
  { code: 'la_pera', displayName: 'La Pera', imageKey: 'loteria/la_pera.png' },
  { code: 'la_bandera', displayName: 'La Bandera', imageKey: 'loteria/la_bandera.png' },
  { code: 'el_bandolon', displayName: 'El Bandolon', imageKey: 'loteria/el_bandolon.png' },
  { code: 'el_violoncello', displayName: 'El Violoncello', imageKey: 'loteria/el_violoncello.png' },
  { code: 'la_garza', displayName: 'La Garza', imageKey: 'loteria/la_garza.png' },
  { code: 'el_pajaro', displayName: 'El Pajaro', imageKey: 'loteria/el_pajaro.png' },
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

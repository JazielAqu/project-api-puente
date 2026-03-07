import prisma from './db.js';
import { normalizeLoteriaCatalogSeed } from './data/loteriaCardCatalogSeed.js';

let didSeedCatalog = false;

function mapCard(card) {
  return {
    cardId: card.id,
    code: card.code,
    displayName: card.displayName,
    imageKey: card.imageKey,
    imageUrl: card.imageUrl,
    isActive: card.isActive,
    createdAt: card.createdAt,
    updatedAt: card.updatedAt,
  };
}

async function ensureCatalogSeeded() {
  if (didSeedCatalog) {
    return;
  }

  const existingCount = await prisma.loteriaCardCatalog.count();
  if (existingCount > 0) {
    didSeedCatalog = true;
    return;
  }

  const seedCards = normalizeLoteriaCatalogSeed();
  for (const card of seedCards) {
    await prisma.loteriaCardCatalog.upsert({
      where: { code: card.code },
      update: card,
      create: card,
    });
  }

  didSeedCatalog = true;
}

export async function listLoteriaCards() {
  await ensureCatalogSeeded();

  const cards = await prisma.loteriaCardCatalog.findMany({
    where: { isActive: true },
    orderBy: { code: 'asc' },
  });

  return cards.map(mapCard);
}

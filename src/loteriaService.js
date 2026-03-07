import prisma from './db.js';
import { ApiError } from './coLearningService.js';
import { normalizeLoteriaCatalogSeed } from './data/loteriaCardCatalogSeed.js';

let didSeedCatalog = false;
const CELL_INDEX_MIN = 0;
const CELL_INDEX_MAX = 15;

function nowIso() {
  return new Date().toISOString();
}

function normalizeString(value) {
  return String(value ?? '').trim();
}

function requireValue(value, code, message) {
  const normalized = normalizeString(value);
  if (!normalized) {
    throw new ApiError(400, code, message);
  }
  return normalized;
}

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

// Compatibility endpoint payload for current frontend lobby-start flow.
export async function startLoteriaLobby(lobbyId, payload = {}) {
  const normalizedLobbyId = requireValue(
    lobbyId,
    'MISSING_LOBBY_ID',
    'lobbyId is required to start a loteria game.',
  );

  return {
    lobbyId: normalizedLobbyId,
    gameId: `game_${normalizedLobbyId}`,
    status: 'active',
    requestedBy: normalizeString(payload.requestedBy) || null,
    startedAt: nowIso(),
  };
}

// Compatibility endpoint payload for current frontend marks flow.
export async function submitLoteriaMark(gameId, payload = {}) {
  const normalizedGameId = requireValue(
    gameId,
    'MISSING_GAME_ID',
    'gameId is required to submit a loteria mark.',
  );
  const userId = requireValue(payload.userId, 'MISSING_USER_ID', 'userId is required.');
  const cardId = requireValue(payload.cardId, 'MISSING_CARD_ID', 'cardId is required.');
  const cellIndex = Number.parseInt(String(payload.cellIndex), 10);
  if (!Number.isInteger(cellIndex) || cellIndex < CELL_INDEX_MIN || cellIndex > CELL_INDEX_MAX) {
    throw new ApiError(
      400,
      'INVALID_CELL_INDEX',
      `cellIndex must be an integer from ${CELL_INDEX_MIN} to ${CELL_INDEX_MAX}.`,
    );
  }

  return {
    gameId: normalizedGameId,
    userId,
    cardId,
    cellIndex,
    status: 'accepted',
    markedAt: nowIso(),
  };
}

// Compatibility endpoint payload for current frontend win flow.
export async function declareLoteriaWin(gameId, payload = {}) {
  const normalizedGameId = requireValue(
    gameId,
    'MISSING_GAME_ID',
    'gameId is required to declare loteria win.',
  );
  const userId = requireValue(payload.userId, 'MISSING_USER_ID', 'userId is required.');

  return {
    gameId: normalizedGameId,
    winnerUserId: userId,
    status: 'completed',
    completedAt: nowIso(),
  };
}

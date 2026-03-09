import prisma from './db.js';
import { ApiError } from './coLearningService.js';
import { normalizeLoteriaCatalogSeed } from './data/loteriaCardCatalogSeed.js';

let didSeedCatalog = false;
const CELL_INDEX_MIN = 0;
const CELL_INDEX_MAX = 15;
const DEFAULT_MAX_PLAYERS = 8;
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 8;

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

function parseMaxPlayers(value) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return DEFAULT_MAX_PLAYERS;
  }

  const parsed = Number.parseInt(String(value), 10);
  if (!Number.isInteger(parsed) || parsed < MIN_PLAYERS || parsed > MAX_PLAYERS) {
    throw new ApiError(
      400,
      'INVALID_MAX_PLAYERS',
      `maxPlayers must be an integer between ${MIN_PLAYERS} and ${MAX_PLAYERS}.`,
    );
  }
  return parsed;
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

function mapLobbyPlayer(player) {
  return {
    userId: player.userId,
    displayName: player.displayName,
    joinedAt: player.joinedAt,
  };
}

function mapLobby(lobby) {
  return {
    lobbyId: lobby.id,
    hostUserId: lobby.hostUserId,
    status: lobby.status,
    maxPlayers: lobby.maxPlayers,
    players: (lobby.players || []).map(mapLobbyPlayer),
    createdAt: lobby.createdAt,
    updatedAt: lobby.updatedAt,
  };
}

function parseDrawIndex(value) {
  const parsed = Number.parseInt(String(value), 10);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new ApiError(400, 'INVALID_DRAW_INDEX', 'drawIndex must be a non-negative integer.');
  }
  return parsed;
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

async function requireLobbyRecord(lobbyId) {
  const normalizedLobbyId = requireValue(
    lobbyId,
    'MISSING_LOBBY_ID',
    'lobbyId is required.',
  );

  const lobby = await prisma.loteriaLobby.findUnique({
    where: { id: normalizedLobbyId },
    include: {
      players: {
        orderBy: { joinedAt: 'asc' },
      },
    },
  });

  if (!lobby) {
    throw new ApiError(404, 'LOBBY_NOT_FOUND', `Loteria lobby ${normalizedLobbyId} was not found.`);
  }

  return lobby;
}

function inferLobbyIdFromGameId(gameId) {
  const normalizedGameId = normalizeString(gameId);
  if (!normalizedGameId.startsWith('game_')) {
    return '';
  }
  return normalizedGameId.slice('game_'.length);
}

async function ensureCompatibilityLobby(lobbyId, hostUserId = 'host_local') {
  const normalizedLobbyId = requireValue(
    lobbyId,
    'MISSING_LOBBY_ID',
    'lobbyId is required.',
  );
  const normalizedHostUserId = normalizeString(hostUserId) || 'host_local';

  try {
    return await requireLobbyRecord(normalizedLobbyId);
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'LOBBY_NOT_FOUND') {
      throw error;
    }
  }

  try {
    return await prisma.loteriaLobby.create({
      data: {
        id: normalizedLobbyId,
        hostUserId: normalizedHostUserId,
        status: 'waiting',
        maxPlayers: DEFAULT_MAX_PLAYERS,
        players: {
          create: {
            userId: normalizedHostUserId,
            displayName: normalizedHostUserId === 'host_local' ? 'You (Host)' : normalizedHostUserId,
          },
        },
      },
      include: {
        players: {
          orderBy: { joinedAt: 'asc' },
        },
      },
    });
  } catch (_error) {
    // If another request created the lobby concurrently, load that row.
    return requireLobbyRecord(normalizedLobbyId);
  }
}

async function requireGameRecord(gameId) {
  const normalizedGameId = requireValue(
    gameId,
    'MISSING_GAME_ID',
    'gameId is required.',
  );

  const game = await prisma.loteriaGame.findUnique({
    where: { id: normalizedGameId },
  });

  if (!game) {
    throw new ApiError(404, 'GAME_NOT_FOUND', `Loteria game ${normalizedGameId} was not found.`);
  }

  return game;
}

async function resolveCatalogCard(cardReference) {
  const normalizedCardReference = requireValue(
    cardReference,
    'MISSING_CARD_ID',
    'cardId is required.',
  );

  const byId = await prisma.loteriaCardCatalog.findUnique({
    where: { id: normalizedCardReference },
  });
  if (byId) return byId;

  const byCode = await prisma.loteriaCardCatalog.findUnique({
    where: { code: normalizedCardReference },
  });
  if (byCode) return byCode;

  throw new ApiError(
    404,
    'CARD_NOT_FOUND',
    `Loteria card ${normalizedCardReference} was not found in catalog.`,
  );
}

function nextLobbyCode() {
  return String(Math.floor(10000 + Math.random() * 90000));
}

async function generateUniqueLobbyId() {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const lobbyId = `lot_${nextLobbyCode()}`;
    const existing = await prisma.loteriaLobby.findUnique({
      where: { id: lobbyId },
      select: { id: true },
    });

    if (!existing) {
      return lobbyId;
    }
  }

  throw new ApiError(500, 'LOBBY_ID_GENERATION_FAILED', 'Could not allocate a loteria lobby ID.');
}

export async function listLoteriaCards() {
  await ensureCatalogSeeded();

  const cards = await prisma.loteriaCardCatalog.findMany({
    where: { isActive: true },
    orderBy: { code: 'asc' },
  });

  return cards.map(mapCard);
}

export async function createLoteriaLobby(payload = {}) {
  const hostUserId = requireValue(
    payload.hostUserId,
    'MISSING_HOST_USER_ID',
    'hostUserId is required to create a loteria lobby.',
  );
  const displayName = normalizeString(payload.displayName) || 'You (Host)';
  const maxPlayers = parseMaxPlayers(payload.maxPlayers);
  const requestedLobbyId = normalizeString(payload.lobbyId);
  const lobbyId = requestedLobbyId || await generateUniqueLobbyId();

  const existingLobby = await prisma.loteriaLobby.findUnique({
    where: { id: lobbyId },
    select: { id: true },
  });
  if (existingLobby) {
    throw new ApiError(409, 'LOBBY_ID_ALREADY_EXISTS', `Loteria lobby ${lobbyId} already exists.`);
  }

  const lobby = await prisma.loteriaLobby.create({
    data: {
      id: lobbyId,
      hostUserId,
      status: 'waiting',
      maxPlayers,
      players: {
        create: {
          userId: hostUserId,
          displayName,
        },
      },
    },
    include: {
      players: {
        orderBy: { joinedAt: 'asc' },
      },
    },
  });

  return mapLobby(lobby);
}

export async function getLoteriaLobby(lobbyId) {
  const lobby = await requireLobbyRecord(lobbyId);
  return mapLobby(lobby);
}

export async function joinLoteriaLobby(lobbyId, payload = {}) {
  const userId = requireValue(payload.userId, 'MISSING_USER_ID', 'userId is required.');
  const displayName = normalizeString(payload.displayName) || userId;

  const lobby = await requireLobbyRecord(lobbyId);
  if (lobby.status !== 'waiting') {
    throw new ApiError(409, 'LOBBY_NOT_JOINABLE', 'Lobby is no longer accepting players.');
  }

  const alreadyJoined = lobby.players.some((player) => player.userId === userId);
  if (!alreadyJoined && lobby.players.length >= lobby.maxPlayers) {
    throw new ApiError(409, 'LOBBY_FULL', 'Lobby already has the maximum number of players.');
  }

  await prisma.loteriaLobbyPlayer.upsert({
    where: {
      lobbyId_userId: {
        lobbyId: lobby.id,
        userId,
      },
    },
    update: {
      displayName,
    },
    create: {
      lobbyId: lobby.id,
      userId,
      displayName,
    },
  });

  const refreshedLobby = await requireLobbyRecord(lobby.id);
  return mapLobby(refreshedLobby);
}

// Compatibility endpoint payload for current frontend lobby-start flow.
export async function startLoteriaLobby(lobbyId, payload = {}) {
  const requestedBy = normalizeString(payload.requestedBy) || 'host_local';
  const lobby = await ensureCompatibilityLobby(lobbyId, requestedBy);
  if (lobby.status === 'cancelled') {
    throw new ApiError(409, 'LOBBY_CANCELLED', 'Lobby is cancelled and cannot be started.');
  }

  const gameId = `game_${lobby.id}`;
  const existingGame = await prisma.loteriaGame.findUnique({
    where: { id: gameId },
  });

  const game = existingGame || await prisma.loteriaGame.create({
    data: {
      id: gameId,
      lobbyId: lobby.id,
      status: 'active',
      winRule: 'line_4',
    },
  });

  if (lobby.status !== 'locked') {
    await prisma.loteriaLobby.update({
      where: { id: lobby.id },
      data: { status: 'locked' },
    });
  }

  return {
    lobbyId: lobby.id,
    gameId: game.id,
    status: game.status,
    requestedBy,
    startedAt: game.startedAt || nowIso(),
    completedAt: game.completedAt || null,
  };
}

export async function getLoteriaCalledCards(gameId) {
  const normalizedGameId = requireValue(
    gameId,
    'MISSING_GAME_ID',
    'gameId is required to list called loteria cards.',
  );
  const game = await requireGameRecord(normalizedGameId);

  const deckEntries = await prisma.loteriaGameDeck.findMany({
    where: {
      gameId: normalizedGameId,
      calledAt: {
        not: null,
      },
    },
    include: {
      card: {
        select: {
          id: true,
          code: true,
          displayName: true,
          imageKey: true,
          imageUrl: true,
        },
      },
    },
    orderBy: { drawIndex: 'asc' },
  });

  const calledCards = deckEntries.map((entry) => ({
    drawIndex: entry.drawIndex,
    cardId: entry.card.code,
    catalogCardId: entry.card.id,
    displayName: entry.card.displayName,
    imageKey: entry.card.imageKey,
    imageUrl: entry.card.imageUrl,
    calledAt: entry.calledAt,
  }));

  return {
    gameId: normalizedGameId,
    status: game.status,
    drawCount: calledCards.length,
    currentCardId: calledCards.length > 0 ? calledCards[calledCards.length - 1].cardId : null,
    calledCards,
  };
}

// Compatibility endpoint payload for current frontend card-call flow.
export async function submitLoteriaCallCard(gameId, payload = {}) {
  const normalizedGameId = requireValue(
    gameId,
    'MISSING_GAME_ID',
    'gameId is required to call a loteria card.',
  );
  const userId = requireValue(payload.userId, 'MISSING_USER_ID', 'userId is required.');
  const drawIndex = parseDrawIndex(payload.drawIndex);

  await ensureCatalogSeeded();
  let game;
  try {
    game = await requireGameRecord(normalizedGameId);
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'GAME_NOT_FOUND') {
      throw error;
    }

    const inferredLobbyId = inferLobbyIdFromGameId(normalizedGameId);
    if (!inferredLobbyId) {
      throw error;
    }

    const lobby = await ensureCompatibilityLobby(inferredLobbyId, userId);
    try {
      game = await prisma.loteriaGame.create({
        data: {
          id: normalizedGameId,
          lobbyId: lobby.id,
          status: 'active',
          winRule: 'line_4',
        },
      });
    } catch (_createError) {
      game = await requireGameRecord(normalizedGameId);
    }

    if (lobby.status !== 'locked') {
      await prisma.loteriaLobby.update({
        where: { id: lobby.id },
        data: { status: 'locked' },
      });
    }
  }

  if (game.status !== 'active') {
    throw new ApiError(409, 'GAME_NOT_ACTIVE', 'Cannot call a card for a non-active game.');
  }

  const lobby = await prisma.loteriaLobby.findUnique({
    where: { id: game.lobbyId },
    select: {
      id: true,
      hostUserId: true,
    },
  });

  if (!lobby) {
    throw new ApiError(404, 'LOBBY_NOT_FOUND', `Loteria lobby ${game.lobbyId} was not found.`);
  }

  if (normalizeString(userId) !== normalizeString(lobby.hostUserId)) {
    throw new ApiError(
      403,
      'ONLY_HOST_CAN_CALL_CARD',
      'Only the host can call the next loteria card.',
    );
  }

  const latestCalled = await prisma.loteriaGameDeck.findFirst({
    where: {
      gameId: normalizedGameId,
      calledAt: {
        not: null,
      },
    },
    orderBy: { drawIndex: 'desc' },
    select: { drawIndex: true },
  });

  const expectedDrawIndex = latestCalled ? latestCalled.drawIndex + 1 : 0;
  if (drawIndex > expectedDrawIndex) {
    throw new ApiError(
      409,
      'DRAW_INDEX_OUT_OF_ORDER',
      `Expected drawIndex ${expectedDrawIndex} but received ${drawIndex}.`,
    );
  }

  const card = await resolveCatalogCard(payload.cardId);

  const existingByIndex = await prisma.loteriaGameDeck.findUnique({
    where: {
      gameId_drawIndex: {
        gameId: normalizedGameId,
        drawIndex,
      },
    },
  });

  if (existingByIndex) {
    if (existingByIndex.cardId !== card.id) {
      throw new ApiError(
        409,
        'DRAW_INDEX_CONFLICT',
        `Draw index ${drawIndex} is already associated with a different card.`,
      );
    }

    const calledAt = existingByIndex.calledAt || new Date();
    if (!existingByIndex.calledAt) {
      await prisma.loteriaGameDeck.update({
        where: { id: existingByIndex.id },
        data: { calledAt },
      });
    }

    return {
      gameId: normalizedGameId,
      drawIndex,
      cardId: card.code,
      catalogCardId: card.id,
      calledBy: userId,
      status: 'accepted',
      calledAt,
    };
  }

  const existingByCard = await prisma.loteriaGameDeck.findUnique({
    where: {
      gameId_cardId: {
        gameId: normalizedGameId,
        cardId: card.id,
      },
    },
  });

  if (existingByCard) {
    if (existingByCard.drawIndex !== drawIndex) {
      throw new ApiError(
        409,
        'CARD_ALREADY_CALLED',
        `Card ${card.code} was already called at draw index ${existingByCard.drawIndex}.`,
      );
    }

    const calledAt = existingByCard.calledAt || new Date();
    if (!existingByCard.calledAt) {
      await prisma.loteriaGameDeck.update({
        where: { id: existingByCard.id },
        data: { calledAt },
      });
    }

    return {
      gameId: normalizedGameId,
      drawIndex,
      cardId: card.code,
      catalogCardId: card.id,
      calledBy: userId,
      status: 'accepted',
      calledAt,
    };
  }

  const calledAt = new Date();
  await prisma.loteriaGameDeck.create({
    data: {
      gameId: normalizedGameId,
      drawIndex,
      cardId: card.id,
      calledAt,
    },
  });

  return {
    gameId: normalizedGameId,
    drawIndex,
    cardId: card.code,
    catalogCardId: card.id,
    calledBy: userId,
    status: 'accepted',
    calledAt,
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
  const completedAt = nowIso();

  await prisma.loteriaGame.updateMany({
    where: { id: normalizedGameId },
    data: {
      status: 'completed',
      completedAt,
    },
  });

  return {
    gameId: normalizedGameId,
    winnerUserId: userId,
    status: 'completed',
    completedAt,
  };
}

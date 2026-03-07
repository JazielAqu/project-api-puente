-- CreateEnum
CREATE TYPE "LoteriaLobbyStatus" AS ENUM ('waiting', 'locked', 'cancelled');

-- CreateEnum
CREATE TYPE "LoteriaGameStatus" AS ENUM ('active', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "LoteriaWinRule" AS ENUM ('line_4');

-- CreateTable
CREATE TABLE "LoteriaCardCatalog" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "imageKey" TEXT NOT NULL,
    "imageUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LoteriaCardCatalog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoteriaLobby" (
    "id" TEXT NOT NULL,
    "hostUserId" TEXT NOT NULL,
    "status" "LoteriaLobbyStatus" NOT NULL DEFAULT 'waiting',
    "maxPlayers" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LoteriaLobby_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoteriaLobbyPlayer" (
    "id" TEXT NOT NULL,
    "lobbyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LoteriaLobbyPlayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoteriaGame" (
    "id" TEXT NOT NULL,
    "lobbyId" TEXT NOT NULL,
    "status" "LoteriaGameStatus" NOT NULL DEFAULT 'active',
    "winRule" "LoteriaWinRule" NOT NULL DEFAULT 'line_4',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LoteriaGame_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoteriaGameDeck" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "drawIndex" INTEGER NOT NULL,
    "cardId" TEXT NOT NULL,
    "calledAt" TIMESTAMP(3),

    CONSTRAINT "LoteriaGameDeck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoteriaGameBoard" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "boardSize" INTEGER NOT NULL DEFAULT 4,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LoteriaGameBoard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoteriaGameBoardCell" (
    "id" TEXT NOT NULL,
    "boardId" TEXT NOT NULL,
    "cellIndex" INTEGER NOT NULL,
    "rowIndex" INTEGER NOT NULL,
    "colIndex" INTEGER NOT NULL,
    "cardId" TEXT NOT NULL,

    CONSTRAINT "LoteriaGameBoardCell_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "LoteriaGameBoardCell_cellIndex_check" CHECK ("cellIndex" BETWEEN 0 AND 15)
);

-- CreateIndex
CREATE UNIQUE INDEX "LoteriaCardCatalog_code_key" ON "LoteriaCardCatalog"("code");

-- CreateIndex
CREATE INDEX "LoteriaCardCatalog_isActive_idx" ON "LoteriaCardCatalog"("isActive");

-- CreateIndex
CREATE INDEX "LoteriaLobby_status_idx" ON "LoteriaLobby"("status");

-- CreateIndex
CREATE UNIQUE INDEX "LoteriaLobbyPlayer_lobbyId_userId_key" ON "LoteriaLobbyPlayer"("lobbyId", "userId");

-- CreateIndex
CREATE INDEX "LoteriaLobbyPlayer_lobbyId_idx" ON "LoteriaLobbyPlayer"("lobbyId");

-- CreateIndex
CREATE INDEX "LoteriaGame_lobbyId_idx" ON "LoteriaGame"("lobbyId");

-- CreateIndex
CREATE INDEX "LoteriaGame_status_idx" ON "LoteriaGame"("status");

-- CreateIndex
CREATE UNIQUE INDEX "LoteriaGameDeck_gameId_drawIndex_key" ON "LoteriaGameDeck"("gameId", "drawIndex");

-- CreateIndex
CREATE UNIQUE INDEX "LoteriaGameDeck_gameId_cardId_key" ON "LoteriaGameDeck"("gameId", "cardId");

-- CreateIndex
CREATE INDEX "LoteriaGameDeck_gameId_drawIndex_idx" ON "LoteriaGameDeck"("gameId", "drawIndex");

-- CreateIndex
CREATE UNIQUE INDEX "LoteriaGameBoard_gameId_userId_key" ON "LoteriaGameBoard"("gameId", "userId");

-- CreateIndex
CREATE INDEX "LoteriaGameBoard_gameId_idx" ON "LoteriaGameBoard"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "LoteriaGameBoardCell_boardId_cellIndex_key" ON "LoteriaGameBoardCell"("boardId", "cellIndex");

-- CreateIndex
CREATE UNIQUE INDEX "LoteriaGameBoardCell_boardId_cardId_key" ON "LoteriaGameBoardCell"("boardId", "cardId");

-- CreateIndex
CREATE INDEX "LoteriaGameBoardCell_boardId_rowIndex_colIndex_idx" ON "LoteriaGameBoardCell"("boardId", "rowIndex", "colIndex");

-- AddForeignKey
ALTER TABLE "LoteriaLobbyPlayer" ADD CONSTRAINT "LoteriaLobbyPlayer_lobbyId_fkey" FOREIGN KEY ("lobbyId") REFERENCES "LoteriaLobby"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoteriaGame" ADD CONSTRAINT "LoteriaGame_lobbyId_fkey" FOREIGN KEY ("lobbyId") REFERENCES "LoteriaLobby"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoteriaGameDeck" ADD CONSTRAINT "LoteriaGameDeck_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "LoteriaGame"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoteriaGameDeck" ADD CONSTRAINT "LoteriaGameDeck_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "LoteriaCardCatalog"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoteriaGameBoard" ADD CONSTRAINT "LoteriaGameBoard_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "LoteriaGame"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoteriaGameBoardCell" ADD CONSTRAINT "LoteriaGameBoardCell_boardId_fkey" FOREIGN KEY ("boardId") REFERENCES "LoteriaGameBoard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoteriaGameBoardCell" ADD CONSTRAINT "LoteriaGameBoardCell_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "LoteriaCardCatalog"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

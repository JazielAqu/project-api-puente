# Puente API

Puente API is the persistent REST service for Puente, a multiplayer language-learning app with co-learning dialogue practice and Loteria gameplay.

This service owns database-backed data for lesson scripts, co-learning sessions, Loteria card catalog data, lobbies, games, deck calls, and board records. Realtime room broadcasts live in the separate Socket.IO service.

## Architecture

Puente uses three deployable services:

- `project-puente`: React + Vite frontend.
- `project-api-puente`: this Express + Prisma + PostgreSQL REST API.
- `Puente-Socket-BACKEND`: Socket.IO realtime server for multiplayer lobby/session events.

The API is responsible for durable data and validation. The socket server is responsible for realtime client updates.

## Tech Stack

- Node.js
- Express
- PostgreSQL
- Prisma ORM
- Prisma migrations
- CORS
- dotenv
- morgan
- Render web service deployment

## Data Model

The Prisma schema includes:

- `User` and `Lesson` starter models.
- `CoLearningScriptLesson` and `CoLearningScriptLine` for scripted dialogue content.
- `CoLearningSession`, `CoLearningParticipant`, and `CoLearningTurn` for co-learning room/session state.
- `LoteriaCardCatalog` for reusable card metadata.
- `LoteriaLobby` and `LoteriaLobbyPlayer` for pre-game state.
- `LoteriaGame`, `LoteriaGameDeck`, `LoteriaGameBoard`, and `LoteriaGameBoardCell` for started matches, draw order, and player boards.

## Key Endpoints

Health and status:

```text
GET /health
GET /api/hello
```

Co-learning:

```text
GET  /api/co-learning/lessons
GET  /api/co-learning/lessons/:lessonId/script
GET  /api/co-learning/scripts
GET  /api/co-learning/scripts/:scriptId
POST /api/co-learning/sessions
GET  /api/co-learning/sessions/:sessionId
POST /api/co-learning/sessions/:sessionId/join
POST /api/co-learning/sessions/join
GET  /api/co-learning/sessions/:sessionId/script
```

Loteria:

```text
GET  /api/loteria/cards
POST /api/loteria/lobbies
GET  /api/loteria/lobbies/:lobbyId
POST /api/loteria/lobbies/:lobbyId/join
POST /api/loteria/lobbies/:lobbyId/start
GET  /api/loteria/games/:gameId/calls
POST /api/loteria/games/:gameId/call-card
POST /api/loteria/games/:gameId/marks
POST /api/loteria/games/:gameId/declare-win
```

## Local Setup

Install dependencies:

```bash
npm install
```

Create a local `.env` from `.env.example`:

```bash
cp .env.example .env
```

Example local `.env`:

```bash
PORT=4000
DATABASE_URL="postgresql://<db_user>:<db_password>@localhost:5432/puente?schema=public"
```

If your local PostgreSQL user has no password configured, this may work instead:

```bash
DATABASE_URL="postgresql://<db_user>@localhost:5432/puente?schema=public"
```

Create the local database if needed:

```bash
createdb puente
```

Apply migrations and generate the Prisma client:

```bash
npm run prisma:migrate
npm run prisma:generate
```

Run the API server:

```bash
npm run dev
```

Quick checks:

```bash
curl http://localhost:4000/health
curl http://localhost:4000/api/hello
curl http://localhost:4000/api/co-learning/lessons
curl http://localhost:4000/api/loteria/cards
```

## Useful Scripts

```bash
npm run dev
npm start
npm run prisma:generate
npm run prisma:migrate
npm run prisma:studio
```

## Deployment

The API can be deployed as a Render web service with a Render PostgreSQL database.

Required environment variables:

```bash
PORT=4000
DATABASE_URL=<postgres connection string>
```

For local development, use the public/external PostgreSQL URL. For Render-hosted services, use the internal database URL when the API and database are in the same Render environment.

## Project Notes

Co-learning scripts are seeded through service logic when lesson endpoints are requested. Loteria card catalog data is also seeded on demand from the catalog seed file.

The Loteria API treats backend card calls as canonical so clients can synchronize draw order across host and joiner views.

## Authors

- Alex Cruz-Valencia
- Gaelle Valmir
- Elizabeth Dalton
- Jaziel Aquino

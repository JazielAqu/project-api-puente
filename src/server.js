const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { PrismaClient } = require('@prisma/client');

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/hello', (_req, res) => {
  res.json({ message: 'Hello from Puente API' });
});

app.get('/api/users', async (_req, res) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { id: 'desc' },
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.post('/api/users', async (req, res) => {
  const { name, language } = req.body;

  if (!name || !language) {
    return res.status(400).json({ error: 'name and language are required' });
  }

  try {
    const user = await prisma.user.create({
      data: { name, language },
    });
    return res.status(201).json(user);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create user' });
  }
});

app.get('/api/lessons', async (_req, res) => {
  try {
    const lessons = await prisma.lesson.findMany({
      include: {
        user: true,
      },
      orderBy: { id: 'desc' },
    });
    res.json(lessons);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch lessons' });
  }
});

app.post('/api/lessons', async (req, res) => {
  const { topic, durationMin, userId } = req.body;

  if (!topic || typeof durationMin !== 'number' || typeof userId !== 'number') {
    return res.status(400).json({ error: 'topic, durationMin, and userId are required' });
  }

  try {
    const lesson = await prisma.lesson.create({
      data: { topic, durationMin, userId },
    });
    return res.status(201).json(lesson);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create lesson' });
  }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Unexpected server error' });
});

app.listen(PORT, () => {
  console.log(`Puente API listening on port ${PORT}`);
});

process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

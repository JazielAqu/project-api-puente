import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import router from './router.js'
import { Server } from 'socket.io'
import { createServer } from 'node:http'

import * as game from './controllers/gameRoomController.js'

// init app and port
const app = express();
const PORT = Number(process.env.PORT || 3000);
const server = createServer(app);

// need to use cors to allow a specific url to connect
const io = new Server(3001, {
  cors: {
    origin: 'http://localhost:5173'
  }
})

// set up cors, morgan, json middleware
app.use(cors())
app.use(morgan('dev'))
app.use(express.json())

// link router to base url
app.use('/', router)

// basic fallback error handler
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status( err.status || 500).json({ error: (err.message || 'Unexpected server error') });
});

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);
  
  socket.on('disconnect', () => {
    console.log('user disconnected');
  });

  socket.on('reqCreate', (data) => {
    game.createRoom(socket, data);
  })

  socket.on('exitRoom', (data) => {
    let roomData = game.leaveRoom(socket, data)
    io.to(data).emit('roomUpdate', roomData)
    // emit null to user so they remove all gameData info
    socket.emit('roomUpdate', null)
  })

  socket.on('reqJoin', (data) => {
    let roomData = game.joinRoom(socket, data)
    if (!roomData) {
      socket.emit('roomJoinError', { message: 'Invalid room code.' })
      return
    }

    const roomCode = String(Array.isArray(data) ? data[0] : data ?? '').trim()
    io.to(roomCode).emit('roomUpdate', roomData)
    // send to socket that just joined, doesn't seem to get it from emit
    socket.emit('roomUpdate', roomData)
  })
});

// the docs LIE TO YOU 
// YOU DO NOT NEED THIS
// only put server to listen
// // io.listen(PORT)

// set server to listen on port
server.listen(PORT, () => {
  console.log(`Puente API listening on port ${PORT}`);
});

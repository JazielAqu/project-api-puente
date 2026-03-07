import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import router from './router.js'
import { createServer } from 'node:http'

// init app and port
const app = express();
const PORT = Number(process.env.PORT || 3000);
const server = createServer(app);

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

// set server to listen on port
server.listen(PORT, () => {
  console.log(`Puente API listening on port ${PORT}`);
});

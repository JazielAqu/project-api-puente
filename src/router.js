import { Router } from "express"
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const router = Router()

router.get('/', (req, res) => {
    // res.sendFile(join(__dirname, '/index.html'));
    res.json({message: 'welcome to (new) puente api!'})
})

export default router
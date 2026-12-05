const express = require('express');
const database = require('../database/postgres');

const router = express.Router();

router.get('/live', (req, res) => {
  res.status(200).json({ status: 'UP' });
});

router.get('/ready', async (req, res) => {
  try {
    await database.query('SELECT 1');
    res.status(200).json({ status: 'READY', database: 'UP' });
  } catch {
    res.status(503).json({ status: 'NOT_READY', database: 'DOWN' });
  }
});

module.exports = router;

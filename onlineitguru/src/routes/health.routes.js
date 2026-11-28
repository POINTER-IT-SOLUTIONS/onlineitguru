const express = require('express');

const { checkDatabaseConnection } = require('../db/mysql');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    uptime: process.uptime()
  });
});

router.get('/ready', async (req, res, next) => {
  try {
    await checkDatabaseConnection();
    res.status(200).json({
      success: true,
      status: 'ready'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

const express = require('express');

module.exports = (reportController, authenticate, authorizeRoles) => {
  const router = express.Router();

  router.get('/dashboard', authenticate, authorizeRoles('ADMIN'), (req, res) =>
    reportController.dashboard(req, res)
  );

  return router;
};

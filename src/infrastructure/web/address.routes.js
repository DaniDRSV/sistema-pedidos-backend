const express = require('express');

module.exports = (
  addressController,
  authenticate,
  authorizeRoles
) => {
  const router = express.Router();

  const clientOnly = [
    authenticate,
    authorizeRoles('CLIENT')
  ];

  router.get('/', ...clientOnly, (req, res) =>
    addressController.getMine(req, res)
  );

  router.post('/', ...clientOnly, (req, res) =>
    addressController.create(req, res)
  );

  router.put('/:id', ...clientOnly, (req, res) =>
    addressController.update(req, res)
  );

  router.delete('/:id', ...clientOnly, (req, res) =>
    addressController.delete(req, res)
  );

  return router;
};
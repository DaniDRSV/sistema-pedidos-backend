const { sendSuccess } = require('./response');

class AddressController {
  constructor({
    getMyAddresses,
    createAddress,
    updateAddress,
    deleteAddress
  }) {
    this.getMyAddresses = getMyAddresses;
    this.createAddress = createAddress;
    this.updateAddress = updateAddress;
    this.deleteAddress = deleteAddress;
  }

  async getMine(req, res) {
    const result = await this.getMyAddresses.execute(req.user.id);
    return sendSuccess(res, result);
  }

  async create(req, res) {
    const result = await this.createAddress.execute(
      req.user.id,
      req.body
    );

    return sendSuccess(res, result, {
      status: 201,
      message: 'Dirección creada'
    });
  }

  async update(req, res) {
    const result = await this.updateAddress.execute(
      req.params.id,
      req.user.id,
      req.body
    );

    return sendSuccess(res, result, {
      message: 'Dirección actualizada'
    });
  }

  async delete(req, res) {
    const result = await this.deleteAddress.execute(
      req.params.id,
      req.user.id
    );

    return sendSuccess(res, result, {
      message: 'Dirección eliminada'
    });
  }
}

module.exports = AddressController;
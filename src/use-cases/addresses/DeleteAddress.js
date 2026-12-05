const AppError = require('../../domain/errors/AppError');

class DeleteAddress {
  constructor({ addressRepository }) {
    this.addressRepository = addressRepository;
  }

  async execute(id, userId) {
    const deleted = await this.addressRepository.delete(id, userId);

    if (!deleted) {
      throw new AppError('Dirección no encontrada.', 404);
    }

    return { id };
  }
}

module.exports = DeleteAddress;
const AppError = require('../../domain/errors/AppError');

class UpdateAddress {
  constructor({ addressRepository }) {
    this.addressRepository = addressRepository;
  }

  async execute(id, userId, data = {}) {
    const existing = await this.addressRepository.findById(id, userId);

    if (!existing) {
      throw new AppError('Dirección no encontrada.', 404);
    }

    const title = data.title === undefined
      ? existing.title : data.title;

    const addressLine = data.addressLine === undefined
      ? existing.addressLine : data.addressLine;

    const city = data.city === undefined
      ? existing.city : data.city;

    const isDefault = data.isDefault === undefined
      ? existing.isDefault : data.isDefault;

    if (typeof title !== 'string' || !title.trim()) {
      throw new AppError('El título es obligatorio.', 400);
    }

    if (title.trim().length > 50) {
      throw new AppError('El título no puede superar 50 caracteres.', 400);
    }

    if (
      typeof addressLine !== 'string' ||
      addressLine.trim().length < 15
    ) {
      throw new AppError(
        'La dirección debe tener al menos 15 caracteres.',
        400
      );
    }

    if (typeof city !== 'string' || !city.trim()) {
      throw new AppError('La ciudad no es válida.', 400);
    }

    if (typeof isDefault !== 'boolean') {
      throw new AppError('isDefault debe ser booleano.', 400);
    }

    const updated = await this.addressRepository.update(id, userId, {
      title: title.trim(),
      addressLine: addressLine.trim(),
      city: city.trim(),
      isDefault
    });

    if (!updated) {
      throw new AppError('Dirección no encontrada.', 404);
    }

    return updated.toResponse();
  }
}

module.exports = UpdateAddress;
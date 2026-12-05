const AppError = require('../../domain/errors/AppError');

class CreateAddress {
  constructor({ addressRepository }) {
    this.addressRepository = addressRepository;
  }

  async execute(
    userId,
    { title, addressLine, city = 'San Miguel', isDefault = false } = {}
  ) {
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

    const total = await this.addressRepository.countByUserId(userId);

    if (total >= 5) {
      throw new AppError(
        'No puede registrar más de 5 direcciones.',
        409
      );
    }

    const address = await this.addressRepository.create(userId, {
      title: title.trim(),
      addressLine: addressLine.trim(),
      city: city.trim(),
      isDefault
    });

    if (address?.limitReached) {
      throw new AppError(
        'No puede registrar más de 5 direcciones.',
        409
      );
    }

    return address.toResponse();
  }
}

module.exports = CreateAddress;
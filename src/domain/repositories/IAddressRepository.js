class IAddressRepository {
  async findAllByUserId(userId) {
    throw new Error("Not implemented");
  }
  async findById(id, userId) {
    throw new Error("Not implemented");
  }
  async countByUserId(userId) {
    throw new Error("Not implemented");
  }
  async create(userId, addressData) {
    throw new Error("Not implemented");
  }

  async update(id, userId, addressData) {
    throw new Error("Not implemented");
  }

  async delete(id, userId) {
    throw new Error("Not implemented");
  }
}

module.exports = IAddressRepository;

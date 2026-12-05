class GetMyAddresses {
  constructor({ addressRepository }) {
    this.addressRepository = addressRepository;
  }

  async execute(userId) {
    const addresses =
      await this.addressRepository.findAllByUserId(userId);

    return addresses.map(address => address.toResponse());
  }
}

module.exports = GetMyAddresses;
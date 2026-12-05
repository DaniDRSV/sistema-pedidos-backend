class Address {
  constructor({ id, title, addressLine, city, isDefault, createdAt }) {
    this.id = id;
    this.title = title;
    this.addressLine = addressLine;
    this.city = city;
    this.isDefault = isDefault;
    this.createdAt = createdAt;
  }

  toResponse() {
    return {
      id: this.id,
      title: this.title,
      addressLine: this.addressLine,
      city: this.city,
      isDefault: this.isDefault,
      createdAt: this.createdAt
    };
  }
}

module.exports = Address;
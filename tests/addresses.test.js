
const test = require('node:test');
const assert = require('node:assert/strict');

const Address = require('../src/domain/entities/Address');

const GetMyAddresses = require('../src/use-cases/addresses/GetMyAddresses');
const CreateAddress = require('../src/use-cases/addresses/CreateAddress');
const UpdateAddress = require('../src/use-cases/addresses/UpdateAddress');
const DeleteAddress = require('../src/use-cases/addresses/DeleteAddress');

const sampleAddress = (data = {}) => new Address({
  id: 1,
  title: 'Casa',
  addressLine: 'Residencial Las Flores, pasaje 2',
  city: 'San Miguel',
  isDefault: true,
  createdAt: new Date(),
  ...data
});

const validData = {
  title: 'Casa',
  addressLine: 'Residencial Las Flores, pasaje 2',
  city: 'San Miguel'
};

const createRepository = (overrides = {}) => ({
  findAllByUserId: async () => [sampleAddress()],
  findById: async () => sampleAddress(),
  countByUserId: async () => 0,
  create: async (userId, data) => sampleAddress({
    ...data,
    id: 2
  }),
  update: async (id, userId, data) => sampleAddress({
    id,
    ...data
  }),
  delete: async () => true,
  ...overrides
});

// ENTITY

test('Address.toResponse devuelve los campos públicos', () => {
  const address = sampleAddress();

  assert.deepEqual(
    Object.keys(address.toResponse()),
    ['id', 'title', 'addressLine', 'city', 'isDefault', 'createdAt']
  );

  assert.equal(address.toResponse().title, 'Casa');
});

// GET MY ADDRESSES

test('GetMyAddresses devuelve las direcciones del cliente', async () => {
  const useCase = new GetMyAddresses({
    addressRepository: createRepository()
  });

  const result = await useCase.execute(10);

  assert.equal(result.length, 1);
  assert.equal(result[0].title, 'Casa');
});

// CREATE ADDRESS

test('CreateAddress crea la primera dirección con ciudad predeterminada', async () => {
  let savedData;

  const useCase = new CreateAddress({
    addressRepository: createRepository({
      create: async (userId, data) => {
        savedData = data;
        return sampleAddress(data);
      }
    })
  });

  const result = await useCase.execute(10, {
    title: 'Casa',
    addressLine: 'Residencial Las Flores, pasaje 2'
  });

  assert.equal(savedData.city, 'San Miguel');
  assert.equal(result.title, 'Casa');
  assert.equal(result.city, 'San Miguel');
});


test('UpdateAddress permite actualizar una dirección propia', async () => {
  const useCase = new UpdateAddress({
    addressRepository: createRepository()
  });

  const result = await useCase.execute(1, 10, {
    title: 'Trabajo'
  });

  assert.equal(result.title, 'Trabajo');
});

test('UpdateAddress rechaza modificar una dirección ajena', async () => {
  const useCase = new UpdateAddress({
    addressRepository: createRepository({
      findById: async () => null
    })
  });

  await assert.rejects(
    useCase.execute(1, 20, { title: 'Trabajo' }),
    { statusCode: 404 }
  );
});


// DELETE ADDRESS

test('DeleteAddress elimina una dirección propia', async () => {
  const useCase = new DeleteAddress({
    addressRepository: createRepository()
  });

  const result = await useCase.execute(1, 10);

  assert.deepEqual(result, { id: 1 });
});

test('DeleteAddress rechaza eliminar una dirección ajena', async () => {
  const useCase = new DeleteAddress({
    addressRepository: createRepository({
      delete: async () => false
    })
  });

  await assert.rejects(
    useCase.execute(1, 20),
    { statusCode: 404 }
  );
});

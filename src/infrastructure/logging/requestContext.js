const { AsyncLocalStorage } = require('async_hooks');

const storage = new AsyncLocalStorage();

module.exports = {
  run: (context, callback) => storage.run(context, callback),
  get: () => storage.getStore() || {}
};

class IReportRepository {
  async getSummary() { throw new Error('Not implemented'); }
  async getDailySales(days) { throw new Error('Not implemented'); }
  async getTopProducts(days, limit) { throw new Error('Not implemented'); }
  async getStatusBreakdown() { throw new Error('Not implemented'); }
}

module.exports = IReportRepository;

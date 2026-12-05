const AppError = require('../../domain/errors/AppError');

const ALLOWED_RANGES = [7, 14, 30];

class GetSalesDashboard {
  constructor({ reportRepository }) {
    this.reportRepository = reportRepository;
  }

  async execute({ days = 7 } = {}) {
    const range = Number(days);
    if (!ALLOWED_RANGES.includes(range)) {
      throw new AppError(`El rango debe ser de ${ALLOWED_RANGES.join(', ')} días.`, 400);
    }

    const [summary, dailySales, topProducts, statusBreakdown] = await Promise.all([
      this.reportRepository.getSummary(),
      this.reportRepository.getDailySales(range),
      this.reportRepository.getTopProducts(range, 5),
      this.reportRepository.getStatusBreakdown()
    ]);

    return { range, summary, dailySales, topProducts, statusBreakdown };
  }
}

module.exports = GetSalesDashboard;

const { sendSuccess } = require('./response');

class ReportController {
  constructor({ getSalesDashboard }) {
    this.getSalesDashboard = getSalesDashboard;
  }

  async dashboard(req, res) {
    const result = await this.getSalesDashboard.execute({ days: req.query.days || 7 });
    sendSuccess(res, result);
  }
}

module.exports = ReportController;

import { z } from 'zod';
import { Order } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const dashboardChart = asyncHandler(async (req, res) => {
  const days = z.coerce.number().int().refine(value => [7, 30].includes(value), 'Choose a 7- or 30-day range').parse(req.query.days ?? 7);
  const end = new Date();
  end.setUTCHours(23, 59, 59, 999);
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - days + 1);

  const dailyOrders = await Order.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        orders: { $sum: 1 },
        delivered: { $sum: { $cond: [{ $eq: ['$status', 'DELIVERED'] }, 1, 0] } }
      }
    }
  ]);
  const byDate = new Map(dailyOrders.map(item => [item._id, item]));
  const chart = Array.from({ length: days }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    const values = byDate.get(key);
    return {
      date: key,
      label: date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', ...(days === 30 ? { month: 'short' } : {}) }),
      orders: values?.orders || 0,
      delivered: values?.delivered || 0
    };
  });

  res.json({ success: true, data: { chart, days, lastUpdated: new Date() } });
});

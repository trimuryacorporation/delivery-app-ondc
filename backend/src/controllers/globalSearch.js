import { z } from 'zod';
import { Order, User } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const globalSearch = asyncHandler(async (req, res) => {
  const query = z.string().trim().min(2).max(100).parse(req.query.q);
  const match = new RegExp(escapeRegex(query), 'i');
  const filters = { $or: [{ name: match }, { email: match }, { phone: match }] };
  const searches = [
    Order.find({ $or: [{ displayId: match }, { 'restaurant.name': match }, { 'customer.name': match }, { status: match }] })
      .select('displayId restaurant.name customer.name status source')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    User.find({ role: 'RIDER', ...filters })
      .select('name email phone availabilityStatus active')
      .sort({ name: 1 })
      .limit(5)
      .lean()
  ];

  if (req.user.role === 'SUPER_ADMIN') {
    searches.push(User.find({ role: 'ADMIN', ...filters }).select('name email phone active').sort({ name: 1 }).limit(5).lean());
  }

  const [orders, riders, admins = []] = await Promise.all(searches);
  const results = [
    ...orders.map(order => ({
      id: String(order._id),
      type: 'Order',
      title: `Order #${order.displayId || String(order._id).slice(-7).toUpperCase()}`,
      subtitle: [order.restaurant?.name, order.customer?.name, order.status?.replaceAll('_', ' ')].filter(Boolean).join(' · '),
      href: `/orders?q=${encodeURIComponent(query)}`
    })),
    ...riders.map(rider => ({
      id: String(rider._id),
      type: 'Rider',
      title: rider.name,
      subtitle: [rider.email, rider.phone, rider.availabilityStatus].filter(Boolean).join(' · '),
      href: `/riders?q=${encodeURIComponent(query)}`
    })),
    ...admins.map(admin => ({
      id: String(admin._id),
      type: 'Admin',
      title: admin.name,
      subtitle: [admin.email, admin.phone].filter(Boolean).join(' · '),
      href: `/team?q=${encodeURIComponent(query)}`
    }))
  ];

  res.json({ success: true, data: { results } });
});

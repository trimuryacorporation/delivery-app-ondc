import { Notification, User } from '../models/index.js';

export async function notifyUser(io, recipient, { title, body, type, metadata = {} }) {
  if (!recipient) return null;
  const notification = await Notification.create({ recipient, title, body, type, metadata });
  io?.to(`user:${recipient}`).emit('notification:new', notification.toObject());
  return notification;
}

export async function notifyRoles(io, roles, notification, exclude = []) {
  const recipients = await User.find({ role: { $in: roles }, active: true, _id: { $nin: exclude } }).select('_id').lean();
  if (!recipients.length) return [];
  const created = await Notification.insertMany(recipients.map(({ _id }) => ({ recipient: _id, ...notification })));
  created.forEach(item => io?.to(`user:${item.recipient}`).emit('notification:new', item.toObject()));
  return created;
}

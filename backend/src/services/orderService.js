import { Order, RiderAssignment, OrderEvent, AuditLog, User, RiderDocument } from '../models/index.js';
import { HttpError } from '../utils/httpError.js';
import { notifyRoles, notifyUser } from './notifications.js';
const transitions={NEW:['PENDING','CONFIRMED','CANCELLED'],PENDING:['CONFIRMED','CANCELLED'],CONFIRMED:['ASSIGNED','CANCELLED'],ASSIGNED:['ACCEPTED','CONFIRMED','CANCELLED'],ACCEPTED:['ARRIVED_AT_PICKUP','CANCELLED'],ARRIVED_AT_PICKUP:['PICKED_UP','FAILED'],PICKED_UP:['IN_TRANSIT','FAILED'],IN_TRANSIT:['ARRIVED_AT_CUSTOMER','DELIVERED','FAILED'],ARRIVED_AT_CUSTOMER:['DELIVERED','FAILED']};
async function notifyCustomer(io,order,notification){
  const phone=order.customer?.phone?.trim();
  if(!phone)return;
  const customers=await User.find({role:'USER',active:true,phone}).select('_id').limit(2).lean();
  if(customers.length===1)await notifyUser(io,customers[0]._id,notification);
}
export async function changeStatus(orderId,status,actor,io){
  const order=await Order.findById(orderId);
  if(!order)throw new HttpError(404,'Order not found');
  if(!transitions[order.status]?.includes(status))throw new HttpError(409,`Cannot change order from ${order.status} to ${status}`);
  order.status=status;
  order.history.push({status,actor});
  await order.save();
  await OrderEvent.create({order:order._id,type:'ORDER_STATUS',payload:{status},actor});
  await AuditLog.create({actor:actor._id,action:'order.status',resource:'Order',resourceId:String(order._id),metadata:{status}});
  const orderLabel=order.displayId||String(order._id).slice(-7).toUpperCase();
  await notifyRoles(io,['SUPER_ADMIN','ADMIN'],{title:'Order status changed',body:`Order #${orderLabel} is now ${status.replaceAll('_',' ').toLowerCase()}.`,type:'ORDER_STATUS',metadata:{orderId:String(order._id),status}});
  if(actor.role!=='RIDER'&&order.rider)await notifyUser(io,order.rider,{title:'Delivery status updated',body:`Order #${orderLabel} is now ${status.replaceAll('_',' ').toLowerCase()}.`,type:'ORDER_STATUS',metadata:{orderId:String(order._id),status}});
  await notifyCustomer(io,order,{title:'Your order was updated',body:`Order #${orderLabel} is now ${status.replaceAll('_',' ').toLowerCase()}.`,type:'ORDER_STATUS',metadata:{orderId:String(order._id),status}});
  io?.to(`order:${order._id}`).emit('order:status',{orderId:order._id,status,at:new Date()});
  io?.to('operations').emit('order:updated',{orderId:order._id,status});
  return order;
}
export async function assignRider(orderId,riderId,actor,io){
  const order=await Order.findById(orderId);
  if(!order)throw new HttpError(404,'Order not found');
  const rider=await User.findOne({_id:riderId,role:'RIDER',active:true});
  if(!rider)throw new HttpError(404,'Active rider not found');
  const verified=await RiderDocument.exists({rider:riderId,type:'AADHAAR',status:'VERIFIED'});
  if(!verified)throw new HttpError(409,'Rider Aadhaar KYC must be verified before assignment');
  if(order.rider&&String(order.rider)!==riderId)throw new HttpError(409,'Order already has a rider; reassign explicitly');
  const active=await RiderAssignment.findOne({rider:riderId,status:{$in:['OFFERED','ACCEPTED']},expiresAt:{$gt:new Date()}});
  if(active&&String(active.order)!==orderId)throw new HttpError(409,'Rider already has an active assignment');
  order.rider=rider._id;
  order.status='ASSIGNED';
  order.history.push({status:'ASSIGNED',actor});
  await order.save();
  await RiderAssignment.create({order:order._id,rider:rider._id,status:'OFFERED',expiresAt:new Date(Date.now()+120000)});
  const orderLabel=order.displayId||String(order._id).slice(-7).toUpperCase();
  const metadata={orderId:String(order._id),status:'ASSIGNED'};
  await notifyUser(io,rider._id,{title:'New delivery assigned',body:`Order #${orderLabel} is ready for you.`,type:'ORDER_ASSIGNED',metadata});
  await notifyCustomer(io,order,{title:'Your order was assigned',body:`A rider has been assigned to order #${orderLabel}.`,type:'ORDER_ASSIGNED',metadata});
  await notifyRoles(io,['SUPER_ADMIN','ADMIN'],{title:'Order assigned',body:`Order #${orderLabel} was assigned to ${rider.name}.`,type:'ORDER_ASSIGNED',metadata});
  io?.to(`rider:${riderId}`).emit('assignment:new',{orderId:order._id});
  io?.to('operations').emit('order:updated',{orderId:order._id,status:'ASSIGNED'});
  return order;
}

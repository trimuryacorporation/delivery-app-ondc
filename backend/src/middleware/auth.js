import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { HttpError } from '../utils/httpError.js';
export async function authenticate(req,res,next){try{const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,'');if(!token)throw new Error();const claims=jwt.verify(token,process.env.JWT_SECRET);const user=await User.findById(claims.sub);if(!user?.active)throw new Error();req.user=user;next();}catch{next(new HttpError(401,'Authentication required'));}}
export const authorize=(...roles)=>(req,res,next)=>roles.includes(req.user?.role)?next():next(new HttpError(403,'Insufficient permissions'));
export const hasPermission=permission=>(req,res,next)=>req.user?.role==='SUPER_ADMIN'||req.user?.permissions?.includes(permission)?next():next(new HttpError(403,'Permission denied'));

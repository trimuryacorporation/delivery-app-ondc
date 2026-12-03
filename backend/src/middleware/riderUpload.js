import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { HttpError } from '../utils/httpError.js';

const here=path.dirname(fileURLToPath(import.meta.url));
export const privateUploadDir=path.resolve(here,'../../private-uploads');
fs.mkdirSync(privateUploadDir,{recursive:true});
const allowed=new Set(['image/jpeg','image/png','image/webp','application/pdf']);
const storage=multer.diskStorage({destination:privateUploadDir,filename:(req,file,cb)=>cb(null,`${req.user.id}-${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`)});
export const riderDocumentUpload=multer({storage,limits:{fileSize:5*1024*1024,files:1},fileFilter:(req,file,cb)=>allowed.has(file.mimetype)?cb(null,true):cb(new HttpError(400,'Upload a JPG, PNG, WEBP, or PDF file'))}).single('file');

import mongoose from 'mongoose';
const auditLogSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  actorRole: { type: String, default: 'anonymous' },
  actorEmail: { type: String, default: '' },
  actorName: { type: String, default: '' },
  action: { type: String, required: true, index: true },
  method: String,
  path: String,
  resource: String,
  resourceId: String,
  statusCode: Number,
  ip: String,
  userAgent: String,
  details: mongoose.Schema.Types.Mixed,
}, { timestamps: true });
auditLogSchema.index({ createdAt: -1 });
export default mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);

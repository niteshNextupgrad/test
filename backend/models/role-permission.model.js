import mongoose from 'mongoose';
const rolePermissionSchema = new mongoose.Schema({
  role: { type: String, required: true, unique: true, lowercase: true, trim: true },
  label: { type: String, default: '' },
  isSystem: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  permissions: { type: [String], default: [] },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
export default mongoose.models.RolePermission || mongoose.model('RolePermission', rolePermissionSchema);

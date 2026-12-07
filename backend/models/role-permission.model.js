import mongoose from 'mongoose';
const rolePermissionSchema = new mongoose.Schema({
  role: { type: String, required: true, unique: true },
  permissions: { type: [String], default: [] },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
export default mongoose.models.RolePermission || mongoose.model('RolePermission', rolePermissionSchema);

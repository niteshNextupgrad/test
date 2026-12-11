import AuditLog from '../models/audit-log.model.js';
const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
export const auditTrail = (req, res, next) => {
  if (!WRITE_METHODS.has(req.method) || req.path.includes('/audit-logs')) return next();
  res.on('finish', () => {
    const actor = req.user?.id || null;
    const actorEmail = req.user?.email || req.userEmail || '';
    const actorName = req.user?.name || '';
    const pathParts = req.path.split('/').filter(Boolean);
    const baseIndex = pathParts[0] === 'api' ? 1 : 0;
    const resource = pathParts[baseIndex + 1] || pathParts[baseIndex] || 'unknown';
    const resourceId = pathParts.find((part) => /^[a-f\d]{24}$/i.test(part)) || undefined;
    AuditLog.create({ actor, actorRole: req.user?.role || 'anonymous', actorEmail, actorName, action: `${req.method} ${req.originalUrl}`, method: req.method, path: req.originalUrl, resource, resourceId, statusCode: res.statusCode, ip: req.ip, userAgent: req.get('user-agent') || '' }).catch((error) => console.error('Audit log write failed:', error.message));
  });
  next();
};

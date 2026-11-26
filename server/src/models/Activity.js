import mongoose from 'mongoose';

/* Who changed what in the admin panel. */
const activitySchema = new mongoose.Schema(
  {
    user: String,
    action: String,      // created / updated / deleted / login …
    entity: String,      // product, news, page …
    entityId: String,
    label: String,
  },
  { timestamps: true },
);

export const Activity = mongoose.model('Activity', activitySchema);

export const logActivity = (req, action, entity, entityId, label) =>
  Activity.create({ user: req.user?.email, action, entity, entityId: entityId && String(entityId), label }).catch(() => {});

/** Escape user text so it can be placed safely inside a MongoDB $regex. */
export const escapeRegex = (value = "") => String(value ?? "").trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

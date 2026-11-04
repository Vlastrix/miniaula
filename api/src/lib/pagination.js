export const pageOptions = ({ page, limit }) => ({ limit, offset: (page - 1) * limit });
export const pageMeta = (total, { page, limit }) => ({
  total,
  page,
  limit,
  pages: Math.max(1, Math.ceil(total / limit)),
});

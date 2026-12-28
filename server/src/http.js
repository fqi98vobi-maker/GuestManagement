export const fail = (res, status, error) => res.status(status).json({ error });

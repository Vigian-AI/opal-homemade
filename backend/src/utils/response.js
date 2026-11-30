export const success = (res, data, message = "OK", statusCode = 200) => {
  res.status(statusCode).json({ success: true, message, data });
};

export const created = (res, data, message = "Berhasil dibuat") =>
  success(res, data, message, 201);
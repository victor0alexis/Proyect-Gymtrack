import jwt from "jsonwebtoken";

export const verifyToken = (req, res, next) => {
  // El cliente envía el token en el Header: "Authorization: Bearer <token>"
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res
      .status(401)
      .json({ error: "Acceso denegado. Token no proporcionado." });
  }

  // Quitamos la palabra "Bearer " para quedarnos solo con el código
  const token = authHeader.split(" ")[1];

  try {
    // Verificamos si el token es válido y no ha expirado
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Guardamos los datos del usuario en la petición para usarlos luego
    req.user = decoded;

    next(); // Dejamos pasar a la siguiente función (el controlador)
  } catch (error) {
    return res.status(403).json({ error: "Token inválido o expirado" });
  }
};

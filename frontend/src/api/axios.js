// src/api/axios.js
import axios from "axios";

// 1. Crear una instancia personalizada de Axios
// Esto es mejor que usar 'axios' directamente porque podemos configurarle la URL base
const instance = axios.create({
  baseURL: "http://localhost:3000", // Tu Backend
  withCredentials: true, // Opcional: necesario si usaras cookies en el futuro
});

// 2. Interceptor de Solicitud (Request)
// "Antes de que la petición salga, haz esto..."
instance.interceptors.request.use(
  (config) => {
    // Leemos el token del disco
    const token = localStorage.getItem("token");

    // Si existe, lo agregamos al header Authorization
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 3. Exportamos ESTA instancia, no la de la librería por defecto
export default instance;

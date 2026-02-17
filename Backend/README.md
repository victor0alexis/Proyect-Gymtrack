# Configuracion Entorno

1. Crear el package.json
> npm init -y

2. Instalar Dependencias Base
- Express --> Creador de API
> npm install express -E

- Nodemon --> depurador de scripts
> npm install nodemon -D

- Zod --> generar validaciones
> npm install zod -E

- Postgres --> Base de Datos
> npm install postgres

- Cors -->
> npm install cors

- bcrypt --> Encriptar contraseñas
> npm install bcrypt 

-JSON Web Tokens --> manejar sesiones en APIs modernas
> npm install jsonwebtoken cookie-parser

-para leer las variables de entorno de la DB
> npm install dotenv

- Ver en tiempo real las peticiones y response
> npm install morgan

## Conceder Permisos de Ejecucion Necesarios
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process -Force
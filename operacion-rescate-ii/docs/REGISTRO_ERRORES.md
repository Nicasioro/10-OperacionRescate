# Registro de Errores - Operación Rescate II

| N | Archivo | Problema encontrado | Cómo lo detectaron | Solución aplicada |
|---|---|---|---|---|
| 1 | `src/app.js` | No estaba configurado `express.json()`, por lo que `req.body` no podía procesarse correctamente en las peticiones JSON. | Al probar registro/login enviando JSON desde Postman, los datos del body no se recibían correctamente. | Se agregó `app.use(express.json())` antes de las rutas. |
| 2 | `src/app.js` | La ruta de autenticación estaba montada como `/api/loginn`, con una `n` de más. | Al intentar acceder a `/api/login/register` y `/api/login/login`, las rutas no coincidían. | Se corrigió a `app.use("/api/login", authRoutes)`. |
| 3 | `src/controllers/authController.js` | Cuando faltaban datos en el registro se enviaba un `400`, pero la función continuaba ejecutándose. | Se probó registrar un usuario con campos faltantes y se observó que el código seguía después de la respuesta. | Se agregó `return` al `res.status(400)`. |
| 4 | `src/controllers/authController.js` | Un email ya registrado respondía `200`, aunque la operación no se había realizado correctamente. | Se intentó registrar dos veces el mismo email. | Se cambió la respuesta a `409 Conflict`. |
| 5 | `src/controllers/authController.js` | En login, si el usuario no existía se enviaba la respuesta, pero el código continuaba y luego intentaba usar `user.password`. | Se probó iniciar sesión con un email inexistente y se producía un error interno. | Se agregó `return` y se responde `401` por credenciales inválidas. |
| 6 | `src/controllers/authController.js` | Los argumentos de `bcrypt.compare()` estaban invertidos. | Se probó login con una contraseña correcta y la comparación fallaba. | Se corrigió a `bcrypt.compare(password, user.password)`. |
| 7 | `src/controllers/authController.js` | Cuando la contraseña era incorrecta se enviaba `401`, pero la función continuaba y podía generar un token igualmente. | Se probó login con una contraseña incorrecta. | Se agregó `return` después de la respuesta `401`. |
| 8 | `src/middleware/authMiddleware.js` | Se utilizaba `jwt.decode()`, que solamente decodifica el token y no verifica su firma ni su validez. | Se probó acceder a una ruta protegida con un token manipulado. | Se reemplazó por `jwt.verify()` dentro de un `try/catch`. |
| 9 | `src/middleware/authMiddleware.js` | Las solicitudes sin token eran aceptadas como usuario `guest`. | Se accedió a `/api/users/me` sin enviar Authorization. | Se exige un token y se responde `401 Unauthorized` si falta. |
| 10 | `src/middleware/authMiddleware.js` | El middleware permitía continuar con un token decodificado aunque fuera inválido. | Se envió un token falso a una ruta protegida. | Se valida realmente el JWT y se rechazan tokens inválidos con `401`. |
| 11 | `src/utils/token.js` | Se utilizaba `process.env.JWT_SECRETT`, pero la variable definida en `.env` es `JWT_SECRET`. | Al revisar la configuración y probar la firma/verificación del JWT se detectó la diferencia de nombres. | Se corrigió a `process.env.JWT_SECRET`. |
| 12 | `src/utils/token.js` | Se exportaba con `module.export` en lugar de `module.exports`. | Al iniciar sesión se producía un error porque `signToken` no estaba disponible correctamente. | Se corrigió a `module.exports = { signToken }`. |
| 13 | `src/utils/token.js` | El payload del JWT no incluía el `id` del usuario, aunque el perfil lo necesita para buscar al usuario. | Después de autenticar, `/api/users/me` no podía identificar correctamente al usuario mediante `req.user.id`. | Se agregó `id` al payload del token. |
| 14 | `src/routes/userRoutes.js` | El middleware de autenticación estaba después del controlador en `GET /me`. | Se probó `/api/users/me` sin token y el controlador se ejecutaba antes de autenticar. | Se cambió el orden a `authMiddleware, getProfile`. |
| 15 | `src/routes/userRoutes.js` | La ruta `GET /orders` no estaba protegida. | Se accedió a `/api/users/orders` sin Authorization y devolvía los pedidos. | Se agregó `authMiddleware` a la ruta. |
| 16 | `src/controllers/userController.js` | `updateMe` permitía indicar un `userId` desde el body y modificar otro usuario. | Se probó enviar un `userId` diferente al usuario autenticado. | Se eliminó el uso de `req.body.userId` y se utiliza exclusivamente `req.user.id`. |
| 17 | `src/controllers/authController.js` / respuestas | Las respuestas de registro y login devolvían el hash de contraseña dentro del objeto `user`. | Al revisar las respuestas JSON se observó que se exponía información sensible. | Se devuelve solamente `id`, `name`, `email` y `role`. |
| 18 | `src/routes/adminRoutes.js` | La ruta `/all` no estaba protegida por JWT. | Se accedió a `/api/users/all` sin token. | Se agregó `authMiddleware` para exigir autenticación. |

## Verificación final

Se ejecutaron pruebas equivalentes a Postman sobre el backend corregido:

- `GET /` → `200 OK`.
- `GET /api/users/me` sin token → `401 Unauthorized`.
- `GET /api/users/orders` sin token → `401 Unauthorized`.
- `POST /api/login/register` con datos válidos → `201 Created`.
- `POST /api/login/login` con credenciales válidas → `200 OK` y JWT válido.
- `GET /api/users/me` con JWT válido → `200 OK`.
- `GET /api/users/orders` con JWT válido → `200 OK`.
- `GET /api/users/me` con token inválido → `401 Unauthorized`.

## Explicación técnica breve

El principal problema del proyecto estaba relacionado con la autenticación. El middleware utilizaba `jwt.decode()`, que no comprueba que el token haya sido firmado con la clave correcta. Se reemplazó por `jwt.verify()`, utilizando la variable `JWT_SECRET` definida en `.env`.

También se corrigieron errores de flujo de ejecución, como respuestas HTTP sin `return`, la comparación incorrecta de contraseñas con bcrypt y el orden incorrecto del middleware en una ruta protegida.

Además, se protegieron las rutas que debían requerir autenticación y se evitó que un usuario pudiera modificar otro enviando un `userId` arbitrario en el body.

Morgan ya estaba correctamente instalado y utilizado mediante `app.use(morgan("dev"))`, por lo que no fue necesario modificarlo.

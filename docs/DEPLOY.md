# Publicar la demo

La demo va en dos servicios con plan gratuito: la base de datos en **MongoDB Atlas** y la app en **Render**. La configuración ya está en [render.yaml](../render.yaml).

## 1. Base de datos (MongoDB Atlas)

1. Creá una cuenta en <https://www.mongodb.com/atlas> y un cluster **Free**. Elegí una región de Europa, cerca de la de Render (Frankfurt).
2. En **Database Access**, creá un usuario con una contraseña larga generada por Atlas y permiso de lectura y escritura.
3. En **Network Access**, agregá `0.0.0.0/0`. El plan gratuito de Render no tiene una IP fija propia, así que la protección de la base es esa contraseña: no la uses en otro lado.
4. En **Connect → Drivers**, copiá la cadena de conexión. Reemplazá la contraseña y agregá el nombre de la base antes del `?`:

   ```
   mongodb+srv://USUARIO:CONTRASEÑA@cluster0.xxxxx.mongodb.net/comanda?retryWrites=true&w=majority
   ```

Usá un cluster solo para la demo: **los datos se borran y se recargan cada hora**.

## 2. App (Render)

1. Entrá a <https://render.com> con tu cuenta de GitHub y dale acceso a este repositorio.
2. Elegí **New → Blueprint** y seleccioná el repositorio. Dejá **Blueprint Path** vacío: Render lee `render.yaml`.
3. Cuando pida `MONGODB_URI`, pegá la cadena del paso anterior. La clave de las sesiones se genera sola.
4. Esperá a que termine y abrí la dirección `https://….onrender.com`.

Desde ahí, cada cambio en `main` se publica solo, si pasan los tests de GitHub.

## 3. Comprobar

- [ ] La portada carga y el QR abre la carta en el celular.
- [ ] En `/kitchen` y `/admin` se entra con un botón, sin contraseña.
- [ ] Un pedido hecho desde el celular aparece al instante en la cocina.
- [ ] Los límites de intentos distinguen a cada visitante. Este comando no crea ningún pedido y muestra un `pk` que identifica a quien llama:

  ```bash
  curl -s -o /dev/null -D - -X POST -H 'Content-Type: application/json' -d '{}' https://TU-APP.onrender.com/api/orders | grep -i ratelimit-policy
  ```

  Repetilo varias veces: el `pk` tiene que ser siempre el mismo, también si agregás `-H 'X-Forwarded-For: 9.9.9.9'`, y distinto desde otra conexión. Si no, hay que ajustar `TRUST_PROXY`, la cantidad de proxies que hay delante de la app.

## Qué cambia en modo demo

`DEMO_MODE=true` está pensado para que cualquiera pruebe la app sin arruinársela al siguiente:

- Se entra a la cocina y al panel sin contraseña.
- Los datos se restablecen al arrancar y cada 60 minutos.
- No se pueden subir fotos, poner enlaces externos ni cambiar usuarios.

Los textos sí se pueden editar, así que entre un restablecimiento y otro puede verse algo que escribió otro visitante.

## Límites del plan gratuito de Render

- La app se duerme después de 15 minutos sin visitas, y la siguiente tarda alrededor de un minuto en abrir.
- Hay 750 horas por mes, que alcanzan para una app encendida todo el tiempo.

Detalles y cambios: <https://render.com/docs/free>.

## Para un local de verdad

Sin `DEMO_MODE`, definí `DEMO_ADMIN_PASSWORD` y `DEMO_KITCHEN_PASSWORD` antes del primer arranque. Entrá como administración, creá tu usuario en **Personal** y borrá los de la demo.

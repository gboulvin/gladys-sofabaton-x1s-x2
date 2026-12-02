# Sofabaton X1S / X2

Controle sus mandos universales Sofabaton X1S / X2 desde Gladys, en local.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Sofabaton X1S / X2** y haga clic en **Instalar**.
3. Espere a que el contenedor arranque.

## Configuración

Introduzca la **dirección IP del hub** y la **dirección de la máquina que ejecuta Gladys**. El hub no acepta conexiones: la integración le pide por UDP (puerto 8102) que se conecte de vuelta y el hub se conecta al **puerto de escucha** (TCP 8100). El contenedor debe ser accesible para el hub en ese puerto (red del host o puerto publicado). Use **Probar la conexión** para comprobarlo.

## Uso

Una vez conectado, el hub aparece en la pestaña Descubrimiento como **Sofabaton hub**: un interruptor por actividad (encendido = iniciada, apagado = detenida, el estado sigue al hub) y un botón **Power off**. Solo se admite un hub.

## Escenas y paneles

- **Disparadores**: _Actividad cambiada_ (filtro por nombre; variables: activity, activity_id, previous_activity, running) y _Conexión del hub cambiada_.
- **Acciones**: _Iniciar una actividad_ (nombre o id), _Apagar todo_, _Enviar un comando_ (id del dispositivo y código de tecla, 0 a 255).
- **Widget** _Hub Sofabaton_: conexión, actividad en curso y botón de apagado.

## Limitación conocida

El protocolo se escribió a partir de la documentación de la comunidad, sin acceso a un hub: los códigos de operación y las cargas (`src/hub/protocol.js`) pueden requerir ajustes tras una captura en un X1S / X2 real. Por favor, comunique sus observaciones.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-sofabaton-x1s-x2/issues).

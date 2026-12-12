# Project memory

## Product intent & audience

- Álbun fotográfico familiar web para uso personal: fotos antiguas escaneadas organizadas por ramas familiares.
- Dos funciones clave: carpetas por familia para subir fotos, y comparador de restauración antes/después.
- El usuario restaura las fotos él mismo; el comparador apoya ese flujo.
- Funciona como archivo familiar persistente: visitas rastreadas (global y por carpeta), interés en ver uso a lo largo del tiempo.
- Acceso protegido por contraseña familiar (entrada); cualquier visitante autenticado puede subir fotos, pero solo el admin puede borrar/modificar.

## Brand personality & voice

- Cálido, íntimo, tipo "archivo familiar"; tono en español, cercano y sencillo.

## Visual design & UX direction

- Portada tipo cuadrícula de carpetas (una por familia); soporta renombrar, borrar y crear carpetas.
- Tarjetas de carpeta: imagen de portada con altura aumentada (más vertical), nombre de familia superpuesto en letra grande y legible, número de fotos debajo del nombre, y contador de visitas en la esquina de la imagen. Sin fotos, icono de carpeta clásico.
- Badge de contador global de visitas en la cabecera; contador por carpeta junto al título al entrar.
- Editor de portada: "Portada" abre ventana de ajuste con arrastre para centrar y zoom (botones + barra deslizante). "Guardar portada" aplica y persiste el encuadre.
- Subida de fotos con metadatos opcionales: versión restaurada, año, título, notas.
- Comparador antes/después: split vertical, original izquierda / restaurada derecha, barra divisoria blanca con asa arrastrable (ratón y táctil), más barra fina inferior de ajuste fino.
- Fotos sin versión restaurada se muestran a pantalla completa, sin comparador.
- Botón de pantalla completa al abrir cualquier foto; funciona con fotos normales y con el comparador; se sale con Esc o control del navegador.
- Pantalla de entrada con contraseña antes de mostrar contenido; sesión persiste durante la sesión del navegador.
- Botón "Admin" en cabecera; al activarlo aparecen controles exclusivos (renombrar/borrar carpetas, borrar fotos, "Portada" en cada foto).
- Tipografía confirmada (opción 1): Cormorant Garamond para títulos, nombres de familias y textos destacados; Source Sans 3 para texto descriptivo, botones, formularios, contadores y controles. Elegida por conservar el aire histórico con buena legibilidad.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind, lucide-react (según `.bolt/prompt`).
- Imágenes y datos persistidos en la base de datos del proyecto (tablas `albums` y `photos` + almacén de imágenes, acceso público).
- Contadores de visitas guardados en BD; incremento de una visita por sesión (no por recarga/clic).
- Ramas familiares reales confirmadas, en este orden: Menéndez Gafo, Gafo Gastaca, Gafo Zamalloa, Gafo Sanz, Santander, Cercedilla (6 carpetas).
- Autenticación: contraseñas cifradas en BD, comprobadas en servidor; permisos verificados en BD (no solo UI). Sin valores de contraseña en memoria.
- Panel "Administración" permite al admin cambiar ambas contraseñas; la de entrada se guarda en sesión al validarse.
- El encuadre de portada (posición + zoom) se guarda en BD y se respeta en las tarjetas.
- Renombrado de carpetas es función de administrador.

## Open questions & assumptions

- Pendiente validación del usuario del editor de portada, portadas más altas, contadores, flujo de entrada/admin y el nuevo botón de pantalla completa.
- Por confirmar: si quiere navegación/filtrado adicional (fechas, búsqueda) o compartición con otros familiares.
- Asumido que el usuario cambiará las contraseñas provisionales en su primer uso como admin.
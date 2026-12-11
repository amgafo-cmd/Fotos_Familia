# Project memory

## Product intent & audience

- Álbun fotográfico familiar web para uso personal: fotos antiguas escaneadas organizadas por ramas familiares.
- Dos funciones clave: carpetas por familia para subir fotos, y comparador de restauración antes/después.
- El usuario restaura las fotos él mismo; el comparador apoya ese flujo.
- Funciona como archivo familiar persistente: visitas rastreadas (global y por carpeta), implying interés en ver uso a lo largo del tiempo.

## Brand personality & voice

- Cálido, íntimo, tipo "archivo familiar"; tono en español, cercano y sencillo.

## Visual design & UX direction

- Portada tipo cuadrícula de carpetas (una por familia); soporta renombrar, borrar y crear carpetas.
- Tarjetas de carpeta muestran foto de portada: la foto más reciente de la familia (versión restaurada si existe, si no la original), con efecto sutil al hover; sin fotos, icono de carpeta clásico.
- Badge de contador global de visitas en la cabecera junto al título; contador por carpeta en la esquina inferior de cada tarjeta.
- Subida de fotos con metadatos opcionales: versión restaurada, año, título, notas.
- Comparador antes/después: split vertical, original a la izquierda / restaurada a la derecha, barra divisoria blanca con asa redonda arrastrable (ratón y táctil), más barra fina inferior para ajuste fino.
- Fotos sin versión restaurada se muestran a pantalla completa, sin comparador.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind, lucide-react (según `.bolt/prompt`).
- Imágenes y datos persistidos en la base de datos del proyecto (tablas `albums` y `photos` + almacén de imágenes, acceso público).
- Contadores de visitas guardados en BD; incremento de una visita por sesión (no por recarga/clic) para no inflarlos — patrón preferido para métricas.
- Ramas familiares reales confirmadas, en este orden: Menéndez Gafo, Gafo Gastaca, Gafo Zamalloa, Gafo Sanz, Santander, Cercedilla (6 carpetas).

## Open questions & assumptions

- Sin prueba visual por parte del asistente; pendiente validación del usuario del comparador (drag, táctil) y de los contadores/portadas.
- Por confirmar: si quiere navegación/filtrado adicional (fechas, búsqueda) o compartición con otros familiares.
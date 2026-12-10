# Project memory

## Product intent & audience

- Álbun fotográfico familiar web para uso personal: fotos antiguas escaneadas organizadas por ramas familiares.
- Dos funciones clave: carpetas por familia para subir fotos, y comparador de restauración antes/después.
- El usuario restaura las fotos él mismo; el comparador apoya ese flujo.

## Brand personality & voice

- Cálido, íntimo, tipo "archivo familiar"; tono en español, cercano y sencillo.

## Visual design & UX direction

- Portada tipo cuadrícula de carpetas (una por familia); soporta renombrar, borrar y crear carpetas.
- Subida de fotos con metadatos opcionales: versión restaurada, año, título, notas.
- Comparador antes/después: split vertical, original a la izquierda / restaurada a la derecha, barra divisoria blanca con asa redonda arrastrable (ratón y táctil), más barra fina inferior para ajuste fino.
- Fotos sin versión restaurada se muestran a pantalla completa, sin comparador.
- Imágenes persistidas en la base de datos del proyecto (tablas de familias y fotos + almacén de imágenes).

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind, lucide-react (según `.bolt/prompt`).
- Persistencia vía base de datos del proyecto con tablas para familias y fotos.
- Ramas familiares reales confirmadas, en este orden: Menéndez Gafo, Gafo Gastaca, Gafo Zamalloa, Gafo Sanz, Santander, Cercedilla (6 carpetas, reemplazan los marcadores provisionales).

## Open questions & assumptions

- Sin prueba visual por parte del asistente; pendiente validación del usuario del comparador (drag, táctil).
- Por confirmar: si quiere navegación/filtrado adicional (fechas, búsqueda) o compartición con otros familiares.
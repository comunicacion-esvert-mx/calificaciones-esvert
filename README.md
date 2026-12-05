# Calificaciones · Colegio Esvert

Sistema interno de calificaciones: niveles, grupos, materias, docentes, alumnos, captura por periodo, listas imprimibles, concentrados, mural por grupo y boletas.

**Estado actual: modo demostración.** Los datos de ejemplo se guardan solo en el navegador de cada dispositivo. No captures datos reales de alumnos hasta conectar la base de datos (siguiente etapa), porque no se comparten entre equipos y se pierden si se borra el navegador.

## Qué subir a GitHub (todos en la misma carpeta, sin subcarpetas)

- index.html
- styles.css
- app.js
- ui.js
- datos.js
- vistas.js
- impresion.js
- escudo.png
- Montserrat.ttf
- OFL.txt (licencia de la tipografía)
- README.md

## Publicar en GitHub Pages

1. Crea un repositorio nuevo y sube los archivos.
2. En Settings → Pages, elige "Deploy from a branch", rama `main`, carpeta `/ (root)`.
3. Espera uno o dos minutos y abre la dirección que te muestra GitHub.

## Perfiles de prueba

- **Administración:** ve y administra todo.
- **Dirección de Primaria:** registra alumnos, cierra periodos, imprime boletas de su nivel y edita la ficha de su nivel.
- **Docente titular:** captura solo sus materias, escribe observaciones de su grupo e imprime listas.

## Reglas principales

- Calificaciones de 0 a 10 con un decimal. Tres periodos por defecto; cada nivel configura su número de periodos.
- Cada materia se evalúa con **promedio** o con **logros y observaciones**. Las de logros no cuentan para el promedio general.
- Criterios con pesos que suman 100 %: plantilla por nivel, ajustable por docente, con historial de cambios.
- Al cerrar un periodo se bloquean calificaciones y observaciones; solo Dirección o Administración lo reabren.
- Alumnos: primero baja; la eliminación definitiva es solo de Administración y solo sin calificaciones.
- La boleta lleva tres firmas (titular, dirección del nivel, madre/padre/tutor) y permite mostrar u ocultar las observaciones.
- Niveles configurables (CCT, RVOE, turno, dirección, leyenda, color, mínimo aprobatorio).

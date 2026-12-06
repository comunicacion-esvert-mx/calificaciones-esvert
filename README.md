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
- ciclos.js
- fichas.js
- graficas.js
- xlsx.js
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
- **Control escolar** (todos los niveles, también los que se agreguen después): registra, edita y da de baja alumnos, inscribe a los liberados por Dirección, imprime boletas, listas y fichas, y consulta informes. No captura calificaciones, no libera alumnos, no cierra periodos y no toca el catálogo.

## Ciclos y reinscripción

- Cada ciclo escolar guarda sus grupos, inscripciones, calificaciones, pesos, observaciones y cierres. Los ciclos cerrados se pueden consultar e imprimir, no editar.
- Administración abre el ciclo nuevo (**Reinscripción → Abrir ciclo nuevo**). Los grupos del ciclo nuevo se crean desde cero.
- Dirección usa el botón **Liberar** en cada alumno que continúa y lo **inscribe** en el grado y grupo que le toque, sea cual sea. Los alumnos en baja no aparecen.
- Administración **activa** el ciclo nuevo; el anterior pasa a cerrado.

## Lista de asistencia

En Imprimir → **Lista de asistencia (por mes)**: elige el mes y el año del ciclo y sale una hoja horizontal con una columna por día hábil (lunes a viernes), nombres del grupo y columna de faltas.

## Fichas e informes

- Fichas imprimibles: nivel, grado, alumno (con historial de inscripciones y bajas), docente y dirección (datos personales, grupos y materias asignadas, si es titular).
- Informes: inscripción, bajas, aprovechamiento, avance de captura, resultados finales. Se imprimen o se descargan para hoja de cálculo (CSV). Todos llevan gráficas.
- **Calificaciones por alumno** (Administración, Dirección y Control escolar; no docentes): por nivel, por grupo y por periodo; en una fila por alumno o una fila por materia; se descarga en Excel (.xlsx) o CSV.
- Los archivos descargados ya no están protegidos por la contraseña del sistema: guárdalos con cuidado.

## Gráficas

- Pestaña "Gráficas" en cada grupo (titulares, Dirección, Administración y Control escolar).
- Impresión: "Reporte con gráficas" del grupo y, opcional, una gráfica de calificaciones en cada boleta (viene apagada).

## Contactos de emergencia

- En la ficha del alumno: madre y padre (si no hay uno, se deja vacío y no se agrega) y hasta 4 contactos más (abuelos, tíos, etc.).

## Reglas principales

- Calificaciones de 0 a 10 con un decimal. Tres periodos por defecto; cada nivel configura su número de periodos.
- En las materias con promedio, cada casilla se captura en **puntos hasta el valor del criterio** (un examen que vale 40 % se captura de 0 a 40). La suma llega a 100 y entre 10 es la calificación. Si el docente cambia un peso, los puntos ya capturados se ajustan en la misma proporción.
- Cada materia se evalúa con **promedio** o con **logros y observaciones**. Las de logros no cuentan para el promedio general.
- Criterios con pesos que suman 100 %: plantilla por nivel, ajustable por docente, con historial de cambios.
- Al cerrar un periodo se bloquean calificaciones y observaciones; solo Dirección o Administración lo reabren.
- Alumnos: primero baja; la eliminación definitiva es solo de Administración y solo sin calificaciones.
- La boleta lleva tres firmas (titular, dirección del nivel, madre/padre/tutor) y permite mostrar u ocultar las observaciones.
- Niveles configurables (CCT, RVOE, turno, dirección, leyenda, color, mínimo aprobatorio).

# PRIMORDIA — The Last Embers · alfa 0.2

Prueba artística jugable, independiente de AETHERRA. No es una campaña completa.

## Publicar en GitHub Pages
1. Crea un repositorio nuevo público `primordia-the-last-embers`, sin README inicial.
2. Descomprime el ZIP y sube todos los archivos de esta carpeta **directamente a la raíz**. No subas el ZIP como único archivo. `art.js` incluye las imágenes, por lo que no requiere carpetas de recursos ni descargas externas.
3. Confirma los cambios; Settings > Pages > Deploy from a branch > main > /(root) > Save.
4. Abre la URL que GitHub Pages muestra cuando finalice el despliegue. En Android, gira a horizontal.

## Jugabilidad
Una escena (Umbral de Ceniza), plataformas con alturas distintas, tres criaturas (salamandra, brasa, polilla), un guardián, reliquia que habilita doble salto, monedas, barra de progreso, salud y esencia, habilidad especial al 100%. El guardián aparece después de recuperar la reliquia y vencer a las tres criaturas. El progreso de la escena se reinicia al reintentar; monedas, finalización y ajustes se guardan localmente cuando el navegador lo permite.
- Móvil: joystick izquierdo, derecho para apuntar, salto, impulso, ataque, especial, pausa. Ajustes incluye apuntado asistido, lanzamiento automático, tamaño, opacidad y edición de posición del HUD.
- PC: A/D o flechas para movimiento, espacio para saltar, F para lanzar energía, Shift izquierdo para impulso, Q para especial y Esc para ajustes.
- Música ambiente y sonidos sintetizados; no son grabaciones orquestales.
- La opción de efectos permite desactivar resplandores adicionales.

## Arte y procedencia
`art.js` contiene recortes de las imágenes originales: Ignis (10 poses de referencia extraídas), salamandra (5 poses de movimiento y 4 de ataque), brasa, polilla y guardián recortados del bestiario, ilustración del puente y textura de plataforma extraídas de la escena aprobada. Se han eliminado fondos en los sprites mediante máscaras automáticas; el fondo del puente se retocó para retirar la interfaz y el personaje incrustados. Hay imperfecciones de recorte y retoque. El archivo `art-manifest.json` documenta los nombres de origen y rectángulos de recorte. El archivo de recursos conserva 11 láminas de referencia en WebP (10 adjuntas y una lámina colectiva previa). No son todos sprites listos para animación. Mykor aún no tiene lámina individual de 27 criaturas aquí. La versión jugable no incluye a los cinco antagonistas ni a NULL.

## Plan de producción
1. Usar las láminas aprobadas como canon visual. Crear sprites transparentes individuales de alta resolución, poses consistentes, puntos de anclaje, efectos en capas y atlas por reino.
2. Separar colisiones de arte. Fondos ilustrados multicapa, plataformas orgánicas, cámaras y mapas de habitaciones diseñados individualmente.
3. Implementar animaciones con tiempos y eventos sincronizados (anticipación, acción, recuperación, defensa, movimiento, sonidos), sin contabilizar duplicados como fotogramas originales.
4. Expandir el bestiario con fichas por criatura: hábitat, movimiento, habilidades, señales previas, defensas, resistencias, botín y efectos. 27 diseños por reino es una meta de producción inicial.
5. Progresión: Ignis como héroe único, cinco antagonistas elementales y NULL como jefe final. Reliquias y poderes desbloquean rutas. Campaña de 40 regiones + Convergencia como objetivo, no incluida en esta alfa.
6. Motor futuro: migrar render a WebGL 2 si las pruebas de rendimiento lo justifican; usar atlas, carga por región, pools y resolución dinámica. Esta alfa utiliza Canvas 2D, con simulación a paso fijo 120 Hz y render programado según requestAnimationFrame, límites seleccionables 30/60/90/120/144. No implica alcanzar 120 FPS. Validar rendimiento y controles multitáctiles en Android real antes de aumentar contenido.

## Validación y límites
Sintaxis JS verificada. Se ejecutó en Chromium con HTML y scripts cargados directamente, debido a que la navegación HTTP local fue bloqueada por el entorno. Pruebas de menú, movimiento, salto y ajustes. No se ha validado una partida íntegra, FPS en teléfono, caché sin conexión ni publicación real. Los fotogramas existentes son poses extraídas y efectos interpolados, no las miles de ilustraciones previstas. No incluye compras reales, monetización, cuentas ni conexión a servicios de terceros. Nombre provisional, sin comprobación de marca.

## Actualización 0.2 — keyframes y animación articulada
- 16 poses de carrera de un atlas nuevo, con tamaño y anclaje comunes. 24 muestras de reposo por deformación localizada de llama y tela: no son 24 dibujos originales.
- Salto, esquive, reacción y ataques conservan las poses originales; aún requieren nuevas secuencias dibujadas para igualar la carrera.
- Salamandra conserva 5 poses de locomoción y 3 de preparación; polilla, brasa y guardián tienen capas articuladas y curvas de animación. Se mantuvo el escenario.
- Animación progresiva del HUD, onda de carga, recuperación tras ataques; guardado anterior compatible.
- No contiene 1000 dibujos por personaje ni nuevos reinos. El guardián de la alfa no es NULL.
- Los recortes y rig son aproximaciones; no equivalen a un rig de estudio dibujado por capas desde origen.

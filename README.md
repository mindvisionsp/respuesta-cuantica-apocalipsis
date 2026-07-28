# Respuesta Cuántica: El Concierto del Apocalipsis

Prototipo jugable de beat ’em up retro para navegador, construido sin dependencias externas.

## Cómo jugar

Abre `index.html` en un navegador moderno. Para probarlo como una web publicada, sirve esta carpeta con cualquier servidor web estático.

- Movimiento: flechas o WASD
- Ataque: J, Z o espacio
- Especial: K o X
- Confirmar/avanzar diálogos: Enter o ataque
- Móvil: dispositivo en horizontal, joystick virtual a la izquierda, toque sobre el juego para golpear y botón de rayo para el especial

## Qué contiene esta primera versión

- Selección de Víctor, Pablo, Dani y Abel, con estadísticas y especiales distintos.
- Cinemática inicial basada en el guion.
- Cuatro niveles con tres oleadas y un jefe final por nivel.
- Presentación a pantalla completa con biografía y poder mutante antes de cada jefe.
- Controles adaptados a ordenador y móvil, con bloqueo de orientación vertical, joystick analógico y botón especial que se ilumina al completar la adrenalina.
- Una canción 8-bit distinta por nivel, tema de menú/cinemáticas, efectos sintetizados, puntuación, récord persistente, una vida inicial y adrenalina.
- Logotipos coleccionables que aparecen aleatoriamente al derrotar zombis y conceden una vida extra.
- Los tres músicos no seleccionados acompañan al protagonista como aliados controlados por el juego y colaboran con daño moderado.
- Portada 16-bit basada en el logotipo oficial y ocho retratos narrativos con expresiones diferentes.
- Escena final ilustrada con concierto y público mutante, primeros planos de los cuatro músicos y créditos animados.
- Primera referencia visual de los cuatro músicos incorporada a la selección de personaje.
- Atlas animados transparentes para Pablo, Víctor, Abel y Dani, conectados al personaje jugable.

## Recursos visuales y de audio

La imagen inicial de la banda se conserva en `assets/reference/banda-personajes.png`. La portada está en `assets/title/`, las escenas de conversación en `assets/dialogue/`, el concierto final en `assets/ending/` y las cinco pistas musicales en `assets/audio/`. La asignación confirmada de la referencia es, de izquierda a derecha: Pablo, Víctor, Abel y Dani.

## Atlas de animación

Cada archivo de `assets/sprites/atlases/` contiene 8 columnas y 6 filas:

1. Reposo
2. Caminar
3. Ataque normal
4. Ataque especial
5. Recibir daño
6. Caída y derrota

Las versiones originales con fondo cromático se conservan en `assets/sprites/source/`.

## Enemigos y jefes

Las referencias frontales aprobables están organizadas en:

- `assets/enemies/frontals/transparent/`: seis tipos de enemigos listos para usar como referencia de animación.
- `assets/bosses/frontals/transparent/`: Don Rafael, Fans Fusionadas, Aaron y Oppenheimer Cuántico.
- Las imágenes con fondo cromático se conservan en las carpetas `source/` correspondientes.
- `assets/enemies/atlases/transparent/`: atlas animados de los seis enemigos.
- `assets/bosses/atlases/transparent/`: atlas animados de los cuatro jefes.

Los atlas de enemigos y jefes siguen el mismo esquema de 8 columnas por 6 filas que los protagonistas: reposo, desplazamiento, ataque, habilidad característica, daño y derrota. Ya están conectados al prototipo jugable.

Las copias saneadas y reencuadradas que utiliza el juego están en las carpetas `clean/`. Se generan con `tools/clean_atlases.py`, que separa las poses originales, las centra y elimina fragmentos de fotogramas vecinos.

## Proyectiles y presentaciones

La bola radiactiva animada está en `assets/projectiles/transparent/radioactive-orb-grid.png`. Las presentaciones de jefes usan sus ilustraciones frontales y pueden revisarse directamente añadiendo `?preview=boss1`, `boss2`, `boss3` o `boss4` a la dirección del juego. La secuencia final y los créditos se revisan con `?preview=ending` y `?preview=credits`.

## Escenarios

Los seis fondos definitivos iniciales están en `assets/backgrounds/`: local de ensayo, afueras, parque municipal, calle comercial, exterior de Sala Torrellano e interior de la sala. Tienen formato panorámico 1672 × 941 y ya están conectados a sus escenas correspondientes del juego.

# Kettlebell Fast Home

![Cuatro pantallas de la app: rutina de hoy, entreno, ficha de un ejercicio y lista de ejercicios](docs/muestra.png)

**[Abrir la app](https://juanfer004.github.io/kettlebell-fast-home/)** · [Cómo se hizo](https://juanfer004.github.io/kettlebell-fast-home/proyecto.html)

Rutinas de kettlebell de 5 a 20 minutos para casa, con una sola pesa y poco espacio.
Web app sin dependencias ni servidor. Los datos se quedan en el dispositivo.

## Qué hace

- Prepara una rutina según tus minutos, tu espacio, tu pesa y lo que prefieras evitar
- Guía el entreno con temporizador, voz, pitidos y vibración
- 16 ejercicios con figura animada, pasos y error común
- Plan de 4 semanas, rutinas propias, historial y recordatorio en el calendario
- Funciona sin conexión y sin cuenta

Los ejercicios no han sido validados todavía por un profesional.

## Probar en tu ordenador

```
python -m http.server 5173
```

Abre http://localhost:5173. Pruebas: `/tests/` (generador) y `/tests/flujos.html` (recorrido por la app).

## Estructura

- `js/data.js` ejercicios, poses y colores
- `js/routine.js` generador de rutinas y rachas
- `js/figure.js` figura animada
- `js/player.js` temporizador
- `js/app.js` pantallas
- `sw.js` uso sin conexión

Hecha con ayuda de IA (Claude Code). No sustituye el consejo de un profesional.

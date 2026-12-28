# Rutina Gym

App web instalable (PWA) para entrenar con seguimiento: cuentas con Google, calendario de asistencia, ciclo de días en secuencia, registro de peso y reps por serie, y sugerencias de progresión.

- **Gimnasio:** método Heavy Duty (Mike Mentzer), ciclo de 5 días. Si pasan 7–13 días sin entrenar, pesos al 90 %; desde 14, semana de regreso al 80 %. La siguiente sesión regresa al último peso normal. Con 10 reps en la última serie, sugiere subir peso.
- **Fallo:** solo en máquina y polea; con peso libre se guardan 1–2 reps.
- **¿Voy bien?** (Progreso): desde la semana 9 compara el avance de los ejercicios y las medidas del cuerpo (`GOAL` en `js/logic.js`). Las medidas viven en `profile.body`.
- **Cierre mensual** (Progreso): el día 1 compara los entrenamientos del mes con la meta (días por semana del perfil) y la fuerza de cada ejercicio, y ajusta el mes nuevo. Umbrales en `MONTH` (`js/logic.js`):

  | Cierre | Ajuste |
  |---|---|
  | Asistencia menor al 80 % | Meta semanal = promedio real + 1 día; al cumplirla sube un día. Pesos iguales |
  | Asistencia bien, la mitad o más de los ejercicios estancados | Primera vuelta de las 5 rutinas al 90 % y sin fallo |
  | Asistencia bien, algunos estancados | +30 s de descanso en esos ejercicios |
  | Todo sube | Sin cambios |

  Se calcula del historial, sin guardar el cierre; `profile.monthKeep['AAAA-MM']` lo desactiva para un mes. No cambia el veredicto de ¿Voy bien?.
- **Caminata:** cada sesión guarda `walk: { min, incline, speed, unit, kcal, pulse }`; minutos, inclinación y velocidad se precargan con los de la última caminata. Son informativos y no ajustan el plan.
- **Ciclos:** un ciclo se completa al ejecutar las 5 rutinas, en cualquier orden y fecha. Una rutina cuenta con al menos una serie de pesas marcada; repetirla no adelanta el ciclo. Se calcula del historial. Las gráficas muestran avance desde el segundo registro del mismo ejercicio.
- **Casa:** aeróbicos de bajo impacto con banco y mancuernas ligeras, más caminata, en bloques con temporizador.

## Estructura
| Archivo | Qué hace |
|---|---|
| `js/data.js` | Rutinas y ejercicios (fichas, fotos, incrementos) |
| `js/logic.js` | Reglas puras: ciclo, ausencias, progresión, calendario, migración de la v1 |
| `js/store.js` | Guardado local + sincronización con Firestore (`users/{uid}/...`) |
| `js/fondos.js` | Imagen de fondo por rutina, guardada solo en el teléfono |
| `js/app.js` | Pantallas y eventos |
| `js/config.js` | Configuración pública de Firebase (`null` = modo sin cuenta) |
| `firestore.rules` | Cada usuario solo lee y escribe sus propios datos |
| `vendor/firebase.js` | Firebase empaquetado (`tools/build-firebase.sh`) |

Pruebas: `node --test tests/logic.test.mjs`

Fotos: [free-exercise-db](https://github.com/yuhonas/free-exercise-db), Unlicense (dominio público).

Arte: `img/fondos/` y `img/arte/` son ilustraciones originales generadas con IA, con las fotos anteriores como guía de postura. Para agregar una, guarda el archivo, regístralo en `FONDOS` o `ART` (`js/data.js`) y súmalo a `LAZY` en `sw.js`.

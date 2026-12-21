# Rutina Gym

App web instalable (PWA) para entrenar con seguimiento: cuentas con Google, calendario de asistencia, ciclo de días en secuencia, registro de peso y reps por serie, y sugerencias de progresión.

- **Gimnasio:** método Heavy Duty (Mike Mentzer), ciclo de 5 días. Si pasan 7–13 días sin entrenar, pesos al 90 %; desde 14, semana de regreso al 80 %. Con 10 reps en la serie al fallo, sugiere subir peso.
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

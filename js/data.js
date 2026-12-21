// Datos de rutinas. Gimnasio: Heavy Duty (Mike Mentzer), ciclo de 5 días en secuencia.
// Casa: aeróbicos de bajo impacto con banco y mancuernas ligeras, más caminata.
// Cada ejercicio tiene un id estable (nombre de su foto) para guardar su historial de pesos.
// Se usa en dos días: mismo id, así que comparte historial de pesos.
const LATERALES={n:'Elevaciones laterales',eq:['mancuernas'],img:'Side_Lateral_Raise',cap:'Mancuernas',
aj:'De pie, mancuernas ligeras. Este ejercicio funciona con poco peso; si necesitas impulso, baja de peso.',
tec:['Codos un poco flexionados y fijos; el codo guía, no la mano.','Sube hasta la altura de los hombros, ni más ni menos, con los brazos un poco adelante del cuerpo.','Baja en 3 s.'],
er:'Encoger los hombros hacia las orejas al subir. El trapecio se roba el trabajo del deltoides.'};
const RAW=[
{id:'lunes',d:'Lun',t:'Torso A',name:'Lunes · Torso A',note:'Pecho, espalda, hombro, bíceps, tríceps',ex:[
{n:'Press de pecho',eq:['maquina','barra','banco'],img:'Machine_Bench_Press',cap:'Máquina',alt:{img:'Barbell_Bench_Press_-_Medium_Grip',cap:'Opción con barra en banca plana'},
aj:'Máquina: asiento a la altura que deje los agarres a la línea del esternón bajo (altura de los pezones). Barra: ojos justo bajo la barra, ganchos del rack a una altura que la saques con brazos casi extendidos; agarre un poco más ancho que los hombros, de modo que abajo los antebrazos queden verticales.',
tec:['Junta y baja los omóplatos antes de empujar; mantenlos así toda la serie.','Codos a unos 45–60° del torso, nunca abiertos en cruz.','Con barra: baja a la parte baja del pecho y toca sin rebotar.'],
er:'Codos abiertos a 90° con los hombros despegándose del respaldo. Así la carga se va a la articulación del hombro y no al pecho.',
care:'Serie al fallo con barra solo con barras de seguridad o compañero. Si entrenas solo a esa hora, haz la serie al fallo en la máquina.'},
{n:'Remo en máquina',eq:['maquina'],img:'Leverage_Iso_Row',cap:'Máquina con apoyo de pecho',alt:{img:'Seated_Cable_Rows',cap:'Si tu gimnasio solo tiene polea baja'},
aj:'Asiento a la altura que los agarres queden frente al abdomen alto. Apoyo de pecho a una distancia en la que llegues a los agarres con brazos estirados y los omóplatos jalados hacia adelante.',
tec:['Arranca jalando los hombros hacia atrás; los codos se mueven después.','Codos cerca del cuerpo, hasta que pasen la línea del torso. Pausa 1 s atrás.','El pecho no se despega del apoyo en ninguna rep.'],
er:'Jalar solo con los brazos: los codos no pasan del torso y trabaja el bíceps, no la espalda.',
care:'Espalda baja: en la versión de polea no te balancees hacia atrás; la máquina con apoyo de pecho protege más la zona lumbar.'},
{n:'Press de hombro sentado',eq:['mancuernas','banco'],img:'Seated_Dumbbell_Press',cap:'Mancuernas',
aj:'Banco con respaldo casi vertical (75–90°). Glúteos y espalda pegados al respaldo. Sube las mancuernas apoyándolas en los muslos y empujándolas con la rodilla, una a la vez.',
tec:['Posición baja: mancuernas a la altura de las orejas, antebrazos verticales, codos un poco adelante del cuerpo.','Sube hasta casi juntar las mancuernas arriba sin chocarlas ni bloquear de golpe.','Abdomen apretado; la espalda baja no se despega del respaldo.'],
er:'Arquear la espalda baja para subir más peso. Se vuelve un press inclinado y comprime la zona lumbar.'},
{n:'Curl con barra',eq:['barra'],img:'Barbell_Curl',cap:'Barra recta',
aj:'De pie, agarre al ancho de los hombros, palmas al frente. Si te molestan las muñecas, usa barra Z (EZ).',
tec:['Codos pegados a los costados y quietos: solo se mueve el antebrazo.','Sube hasta que el antebrazo quede casi vertical y aprieta 1 s.','Baja en 3 s hasta extender casi por completo.'],
er:'El columpio: balancear la cadera para subir la barra. Si ya no sube estricta, termina ahí.',
care:'Espalda baja: rodillas un poco flexionadas y glúteos apretados; el balanceo carga la zona lumbar.'},
{n:'Tríceps en polea',eq:['polea'],img:'Triceps_Pushdown',cap:'Polea alta, barra recta o V',
aj:'Polea en la posición más alta. Párate a unos 30 cm de la torre, pies al ancho de cadera, torso apenas inclinado al frente.',
tec:['Codos pegados a las costillas y fijos toda la serie.','Empuja hasta extender por completo y aprieta 1 s abajo.','Sube solo hasta que el antebrazo pase un poco la horizontal.'],
er:'Codos que se abren o se van hacia adelante, y echarse encima de la barra para empujar con el peso del cuerpo.'}
]},
{id:'martes',d:'Mar',t:'Pierna A',name:'Martes · Pierna A',note:'Cuádriceps, femoral, pantorrilla',ex:[
{n:'Prensa',eq:['maquina'],img:'Leg_Press',cap:'Prensa 45°',
aj:'Pies al ancho de hombros, a la mitad de la plataforma o un poco más arriba, puntas ligeramente hacia afuera. Respaldo en la posición que abajo te deje llegar a 90° de rodilla sin que la cadera se levante.',
tec:['Quita los seguros con las piernas casi extendidas, sin bloquear.','Baja hasta unos 90° de rodilla o hasta donde la cadera siga pegada al asiento.','Empuja con todo el pie, cargando el talón; rodillas en la línea de las puntas.'],
er:'Bajar tanto que la pelvis se despega y la espalda baja se redondea. Ese es el punto donde la prensa lastima.',
care:'Espalda baja y rodillas: tu profundidad termina donde la cadera se despega. Nunca bloquees las rodillas de golpe arriba con peso alto.'},
{n:'Curl femoral acostado',eq:['maquina'],img:'Lying_Leg_Curls',cap:'Máquina',
aj:'Rodilla alineada con el eje de giro de la máquina: el borde del banco queda justo arriba de la rótula. Rodillo apoyado arriba del talón, sobre el tendón de Aquiles, no en la pantorrilla.',
tec:['Sujétate de las manijas y mantén la cadera pegada al banco.','Lleva el rodillo lo más cerca posible de los glúteos.','Baja en 3 s sin dejar caer el peso al final.'],
er:'Levantar la cadera para ayudarte: pierdes tensión en el femoral y cargas la espalda baja.'},
{n:'Extensión de cuádriceps',eq:['maquina'],img:'Leg_Extensions',cap:'Máquina',
aj:'Respaldo de modo que la rodilla quede alineada con el eje de giro (casi siempre marcado en la máquina). Rodillo sobre la parte baja de la espinilla, justo arriba del tobillo.',
tec:['Sujeta las manijas y deja los glúteos pegados al asiento.','Extiende hasta casi bloquear y aprieta 1 s arriba.','Baja controlado hasta unos 90°.'],
er:'Patear rápido con impulso y despegar la cadera del asiento.',
care:'Rodillas: si molesta abajo, no bajes más de 90° y reduce peso. Movimiento lento, sin tirones.'},
{n:'Pantorrilla de pie',eq:['maquina'],img:'Standing_Calf_Raises',cap:'Máquina de pie',
aj:'Hombreras a una altura que tengas que flexionar un poco las rodillas para entrar. Solo la punta del pie (la bola, bajo los dedos) sobre el escalón; el talón cuelga.',
tec:['Rodillas casi extendidas y fijas: el movimiento es solo del tobillo.','Baja el talón al máximo estiramiento y sostén 1–2 s abajo.','Sube a la punta lo más alto posible y sostén 1 s.'],
er:'Rebotar abajo y hacer medias repeticiones. La pantorrilla crece con el rango completo y la pausa abajo.',
photo:'La foto está tomada por detrás; lo que importa es que el talón cuelgue libre del escalón.'}
]},
{id:'miercoles',d:'Mié',t:'Brazos',name:'Miércoles · Hombro y brazos',note:'Hombro posterior, bíceps, tríceps, hombro lateral · 12 series',ex:[
{n:'Pájaros en máquina',s:3,eq:['maquina'],img:'Reverse_Machine_Flyes',cap:'Máquina pec-deck al revés',
aj:'Siéntate mirando al respaldo, pecho pegado a él. Asiento a la altura que los agarres queden a la línea de los hombros. Brazos de la máquina en la posición más adelantada.',
tec:['Agarre neutro (palmas mirándose) y codos apenas flexionados y fijos.','Abre los brazos hacia atrás hasta la línea del cuerpo, no más.','Baja en 3 s sin dejar que las placas choquen.'],
er:'Juntar los omóplatos y jalar con la espalda. El trabajo es del hombro posterior: los omóplatos casi no se mueven.'},
{n:'Curl predicador',s:3,eq:['barra'],img:'Preacher_Curl',cap:'Barra Z (EZ) en banco Scott',
aj:'Asiento a la altura que la axila quede pegada al borde superior del cojín. Agarre en la curva exterior de la barra Z, al ancho de hombros.',
tec:['La parte de atrás del brazo no se despega del cojín.','Sube hasta que el antebrazo quede casi vertical, sin pasar de ahí.','Baja en 3 s hasta casi extender, sin soltar la tensión.'],
er:'Dejar caer la barra abajo con el codo estirado de golpe. Ahí es donde se lesiona el bíceps.',
care:'Codos: no bloquees abajo; para la rep antes de extender por completo.'},
{n:'Extensión de tríceps sobre la cabeza',s:3,eq:['polea'],img:'Triceps_Overhead_Extension_with_Rope',cap:'Polea con cuerda, de espaldas a la torre',
aj:'Polea a la altura de la cabeza o un poco abajo. De espaldas a la torre, un pie adelante, torso inclinado al frente. Cuerda detrás de la nuca.',
tec:['Codos junto a la cabeza apuntando al frente; no se mueven.','Extiende hasta estirar los brazos y abre la cuerda al final.','Regresa despacio hasta sentir el tríceps estirado.'],
er:'Abrir los codos hacia los lados. Esta posición estira la cabeza larga del tríceps, la que más volumen da al brazo, solo si los codos se quedan cerrados.'},
// Va al final: migrateV1 identifica los ejercicios de la versión 1 por su posición en el día.
LATERALES
]},
{id:'jueves',d:'Jue',t:'Torso B',name:'Jueves · Torso B',note:'Pecho alto, dorsal, hombro, brazos · brazos a 2 series: vienen del miércoles',ex:[
{n:'Press inclinado',eq:['mancuernas','banco'],img:'Incline_Dumbbell_Press',cap:'Mancuernas, banco a 30°',
aj:'Banco a unos 30° (2 o 3 muescas). Arriba de 45° el trabajo pasa del pecho al hombro. Siéntate con las mancuernas en los muslos y súbelas con un empujón de rodilla al recostarte.',
tec:['Omóplatos juntos y abajo, pecho arriba.','Baja las mancuernas a los lados del pecho alto, codos a 45–60° del torso.','Sube en arco hacia el centro sin chocarlas.'],
er:'Banco demasiado inclinado y recorrido corto: termina siendo un press de hombro a medias.'},
{n:'Jalón al pecho',eq:['polea'],img:'Wide-Grip_Lat_Pulldown',cap:'Polea alta, barra larga',
aj:'Almohadilla de muslos ajustada para que no te levantes del asiento. Agarre un poco más ancho que los hombros, palmas al frente.',
tec:['Pecho arriba y torso apenas inclinado atrás (10–15°).','Lleva los codos hacia abajo y a los costados hasta que la barra toque el pecho alto.','Sube hasta estirar por completo los brazos y sentir el dorsal estirado.'],
er:'Echarse muy atrás y jalar con el impulso del torso. Si necesitas balancearte, el peso es demasiado.',
photo:'La foto usa un agarre más ancho y una inclinación mayor de lo recomendado.'},
LATERALES,
{n:'Curl martillo',s:2,eq:['mancuernas'],img:'Hammer_Curls',cap:'Mancuernas',
aj:'De pie, palmas mirándose entre sí (agarre neutro) todo el recorrido.',
tec:['Codos fijos a los costados.','Sube hasta que la mancuerna llegue cerca del hombro sin que el codo avance.','Ambos brazos a la vez o alternando; baja en 3 s.'],
er:'Girar la muñeca o balancear el torso. Este ejercicio da grosor al brazo (braquial) solo si el codo se queda quieto.'},
{n:'Press francés',s:2,eq:['barra','banco'],img:'Lying_Triceps_Press',cap:'Barra Z (EZ) en banco plano',
aj:'Acostado en banco plano. Barra Z tomada en la curva interior (agarre cerrado). Brazos verticales arriba, o un poco inclinados hacia tu cabeza.',
tec:['Solo se doblan los codos; la parte de arriba del brazo no se mueve.','Baja la barra hacia la frente o justo detrás de la cabeza.','Codos apuntando al techo, sin abrirse hacia los lados.'],
er:'Abrir los codos y mover los hombros: se convierte en un press y deja de aislar el tríceps.',
care:'Codos: calienta con una serie ligera. En la última serie baja la barra detrás de la cabeza, no a la frente, para tener salida segura.'}
]},
{id:'viernes',d:'Vie',t:'Pierna B',name:'Viernes · Pierna B',note:'Cuádriceps, glúteo, femoral, pantorrilla',ex:[
{n:'Sentadilla hack',eq:['maquina','barra'],img:'Hack_Squat',cap:'Máquina hack',alt:{img:'Barbell_Squat',cap:'Opción libre con barra en rack'},
aj:'Hack: espalda completa pegada al respaldo, hombreras firmes. Pies al ancho de hombros a media plataforma; más arriba carga más glúteo, más abajo más cuádriceps y más rodilla. Libre: barra sobre el trapecio, no en el cuello; rack a la altura media del pecho; barras de seguridad justo debajo de tu punto más bajo.',
tec:['Antes de bajar: toma aire y aprieta el abdomen.','Baja hasta que los muslos queden paralelos al piso, cadera atrás, pecho arriba.','Rodillas en la línea de las puntas; empuja con todo el pie.'],
er:'Rodillas que se cierran hacia adentro al subir, o talones que se despegan del piso.',
care:'Espalda baja y rodillas: haz la serie al fallo en la máquina hack. La libre al fallo, solo con barras de seguridad puestas.'},
{n:'Hip thrust',eq:['barra','banco'],img:'Barbell_Hip_Thrust',cap:'Barra con espalda en banco',
aj:'Borde del banco justo debajo de los omóplatos. Barra sobre el hueso de la cadera con almohadilla. Pies al ancho de cadera, a una distancia en la que arriba las espinillas queden verticales.',
tec:['Barbilla metida, mirada al frente, no al techo.','Empuja con los talones hasta que el torso quede paralelo al piso.','Arriba aprieta los glúteos 1 s con las costillas abajo.'],
er:'Arquear la espalda baja arriba en lugar de terminar con el glúteo. Si sientes la zona lumbar, ese es el error.',
care:'Espalda baja: el arco lumbar arriba es lo que la lastima; termina el movimiento con la pelvis, no con la columna.',
photo:'La foto no muestra almohadilla en la barra; úsala.'},
{n:'Curl femoral sentado',eq:['maquina'],img:'Seated_Leg_Curl',cap:'Máquina',
aj:'Respaldo para que la rodilla quede alineada con el eje de giro. Rodillo inferior detrás del tobillo, arriba del talón. Almohadilla superior bajada firme sobre los muslos, justo arriba de las rodillas.',
tec:['Inclina un poco el torso al frente: estira más el femoral.','Flexiona hasta el máximo y sostén 1 s.','Baja en 3 s hasta casi extender.'],
er:'Dejar floja la almohadilla de los muslos: las piernas se levantan y la cadera hace parte del trabajo.'},
{n:'Pantorrilla sentado',eq:['maquina'],img:'Seated_Calf_Raise',cap:'Máquina sentado',
aj:'Almohadilla sobre los muslos, justo arriba de las rodillas, no sobre la rótula. Punta del pie en el escalón. Quita el seguro con la palanca después de subir el talón.',
tec:['Baja al máximo estiramiento y sostén 2 s.','Sube lo más alto posible.','Repeticiones lentas: sentado trabaja el sóleo, que complementa a la de pie.'],
er:'Rebotar y hacer recorrido corto. Con rodilla doblada el músculo responde a la pausa, no al peso.'}
]}
];

// Incremento sugerido (lb) cuando se completa el rango de reps en la serie al fallo.
const INC = { Leg_Press: 10, Hack_Squat: 10, Barbell_Hip_Thrust: 10, Machine_Bench_Press: 5, Reverse_Machine_Flyes: 2.5, Side_Lateral_Raise: 2.5 };

// Arte original de la app. ART: ejercicios con personaje en img/arte/ (los demás usan su foto).
// FONDOS: fondo de cada rutina ('g' + día de gimnasio, 'c' + sesión de casa).
export const ART = new Set(['Machine_Bench_Press', 'Leverage_Iso_Row', 'Seated_Dumbbell_Press', 'Barbell_Curl', 'Triceps_Pushdown', 'Reverse_Machine_Flyes', 'Preacher_Curl']);
export const FONDOS = { g0: 'img/fondos/tigre.jpg', g1: 'img/fondos/oso.jpg', g2: 'img/fondos/leon.jpg', g3: 'img/fondos/lobo.jpg', g4: 'img/fondos/toro.jpg' };

// Fallo solo donde la carga queda guiada (máquina o polea). Con peso libre se guardan 1–2 reps.
const toFailure = e => ['maquina', 'polea'].includes(e.eq[0]);

export const GYM_DAYS = RAW.map((d, i) => ({
  idx: i, oldId: d.id, title: d.name.split(' · ')[1], short: d.t, name: 'Día ' + (i + 1) + ' · ' + d.name.split(' · ')[1], note: d.note,
  ex: d.ex.map(e => ({ ...e, id: e.img, sets: e.s || 3, fail: toFailure(e), inc: INC[e.img] || 5 }))
}));

export const EX_BY_ID = Object.fromEntries(GYM_DAYS.flatMap(d => d.ex.map(e => [e.id, e])));
export const EQUIP_LABEL = { maquina: 'Máquina', barra: 'Barra', mancuernas: 'Mancuernas', polea: 'Polea', banco: 'Banco' };

// ---- Casa ----
// Cada movimiento: [nombre, segundos (0 = por reps), indicación]
export const HOME_SESSIONS = {
  A: { name: 'Aeróbicos A', min: 35, blocks: [
    { name: 'Calentamiento', moves: [['Marcha en el lugar', 60, 'Brazos sueltos, respira por la nariz.'], ['Paso toque lateral', 60, 'Paso a un lado y junta; brazos arriba al juntar.'], ['Círculos de brazos y cadera', 60, 'Lento, rango completo.'], ['Marcha con brazos arriba', 60, 'Sube un poco el ritmo.'], ['Talón al frente', 60, 'Alterna talones al frente con brazos al pecho.']] },
    { name: 'Cardio bajo impacto', rest: 15, moves: [['Rodillas arriba', 45, 'Rodilla a la altura de la cadera, abdomen firme.'], ['Paso cruzado lateral', 45, 'Tres pasos a un lado cruzando atrás, y regresa.'], ['Talones a glúteos', 45, 'Ritmo rápido, sin saltar.'], ['Rodillas arriba', 45, 'Un poco más rápido que la primera vez.'], ['Paso cruzado lateral', 45, 'Brazos arriba en cada cruce.'], ['Talones a glúteos', 45, 'Mantén el ritmo.'], ['Marcha rápida', 45, 'Último empujón del bloque.'], ['Rodillas arriba', 45, 'Lo más alto que puedas.'], ['Paso toque lateral', 45, 'Recupera sin parar.'], ['Talones a glúteos', 45, 'Cierra fuerte.']] },
    { name: 'Step en banco', rest: 15, moves: [['Subida básica', 45, 'Derecha sube, izquierda sube, derecha baja, izquierda baja.'], ['Subida básica (otro pie)', 45, 'Ahora empieza con el izquierdo.'], ['Subida con rodilla arriba', 45, 'Al subir, lleva la otra rodilla al pecho.'], ['Subida con rodilla (otro lado)', 45, 'Cambia de pierna.'], ['Subida lateral', 45, 'De costado al banco; sube y baja por el lado.'], ['Subida lateral (otro lado)', 45, 'Del otro costado.'], ['Subida básica rápida', 45, 'Más ritmo, todo el pie sobre el banco.'], ['Subida con rodilla', 45, 'Cierra el bloque.']] },
    { name: 'Tono con mancuernas', moves: [['Elevación lateral', 0, '20 reps. Hasta la altura del hombro, sin encoger.'], ['Press arriba', 0, '20 reps. Codos al frente, sin arquear la espalda.'], ['Curl + marcha', 0, '20 reps. Marcha mientras subes las mancuernas.'], ['Remo inclinada', 0, '20 reps. Espalda recta, codos atrás.'], ['Sentadilla con press', 0, '15 reps. Baja como a sentarte y sube empujando arriba.']] },
    { name: 'Enfriamiento', moves: [['Marcha lenta', 60, 'Baja el ritmo poco a poco.'], ['Estiramiento de piernas', 120, '30 s cada músculo, sin rebotar.'], ['Estiramiento de brazos y espalda', 60, 'Respira lento.']] }
  ] },
  B: { name: 'Aeróbicos B', min: 35, blocks: [
    { name: 'Calentamiento', moves: [['Marcha en el lugar', 60, 'Brazos sueltos.'], ['Paso en V', 60, 'Dos pasos abiertos al frente y regresa juntando.'], ['Giro de torso', 60, 'Brazos a la altura del pecho, gira suave.'], ['Marcha con aplausos arriba', 60, 'Sube el ritmo.'], ['Toque atrás', 60, 'Pie atrás alternando, brazos al frente.']] },
    { name: 'Cardio bajo impacto', rest: 15, moves: [['Paso en V rápido', 45, 'Abre y cierra con ritmo.'], ['Patada al frente baja', 45, 'Alterna piernas, abdomen firme.'], ['Sentadilla con paso lateral', 45, 'Paso a un lado, baja y regresa.'], ['Paso en V rápido', 45, 'Más ritmo.'], ['Patada al frente baja', 45, 'Brazos al frente para balance.'], ['Sentadilla con paso lateral', 45, 'Cambia de lado cada vez.'], ['Jumping jack sin salto', 45, 'Abre una pierna a la vez con brazos arriba.'], ['Marcha rápida', 45, 'Cierra fuerte.']] },
    { name: 'Step en banco', rest: 15, moves: [['Subida en A', 45, 'Sube por un extremo del banco y baja por el otro.'], ['Subida con patada atrás', 45, 'Al subir, la otra pierna va atrás.'], ['Subida en A (regreso)', 45, 'En sentido contrario.'], ['Subida con patada atrás (otro lado)', 45, 'Cambia de pierna.'], ['Subida básica rápida', 45, 'Todo el pie sobre el banco.'], ['Subida lateral', 45, 'De costado al banco.']] },
    { name: 'Tono con mancuernas', moves: [['Elevación frontal', 0, '20 reps. Hasta la altura del hombro.'], ['Extensión de tríceps sobre la cabeza', 0, '20 reps. Codos cerca de la cabeza.'], ['Pájaros inclinada', 0, '20 reps. Abre los brazos atrás, espalda recta.'], ['Zancada atrás con curl', 0, '10 por pierna.'], ['Puente de glúteo en el piso', 0, '20 reps. Aprieta arriba 1 s.']] },
    { name: 'Enfriamiento', moves: [['Marcha lenta', 60, 'Baja el ritmo poco a poco.'], ['Estiramiento de piernas', 120, '30 s cada músculo, sin rebotar.'], ['Estiramiento de brazos y espalda', 60, 'Respira lento.']] }
  ] },
  W: { name: 'Caminata afuera', min: 30, walk: true, blocks: [
    { name: 'Caminata', moves: [['Paso cómodo', 300, 'Calienta con paso normal.'], ['Paso rápido', 1200, 'Puedes hablar en frases cortas, no cantar.'], ['Paso cómodo', 300, 'Baja el ritmo para terminar.']] }
  ] }
};

// Ciclo de casa según días por semana (se recorre en secuencia, como el gimnasio)
export const HOME_CYCLE = { 2: ['A', 'B'], 3: ['A', 'B', 'A'], 4: ['A', 'W', 'B', 'W'], 5: ['A', 'W', 'B', 'W', 'A'], 6: ['A', 'W', 'B', 'W', 'A', 'W'] };

export const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
// Días sugeridos por cantidad (0 = lunes)
export const SUGGESTED_DAYS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] };

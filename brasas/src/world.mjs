// Coordenadas lógicas en píxeles. El origen de cada actor está entre sus pies.
// Suelo: izquierda, derecha, altura de contacto, 1 si se puede atravesar.
const fire = (x,y) => ({kind:'fire', x,y, label:'Descansar'})
const door = (x,y,id,label) => ({kind:'door', x,y,id,label})
const memory = (x,y,id) => ({kind:'memory', x,y,id,label:'Recoger recuerdo'})
const stone = (x,y,id) => ({kind:'stone', x,y,id,label:'Leer inscripción'})
const bell = (x,y,id) => ({kind:'bell', x,y,id,label:'Tañer campana'})
const enemy = (type,x,y,left,right) => ({type,x,y,left,right})

export const ROOMS = {
  puente: {
    name:'Puente de las ánimas', scene:'vespera', width:2020, start:[140,354],
    floor:[
      [0,860,354],[946,1370,354],[1480,2020,354],
      [405,560,284,1],[600,760,218,1],[1080,1235,280,1],
      [1300,1420,222,1],[1570,1720,282,1],
    ],
    things:[
      fire(245,354), stone(490,354,'huida'), memory(695,218,'carta'),
      stone(1140,354,'juramento'), door(1920,354,'nave','Entrar en la nave'),
    ],
    embers:[[445,258],[510,258],[620,192],[900,298],[1130,254],[1190,254],[1350,196],[1435,298],[1670,256]],
    spawns:[enemy('salamandra',730,354,580,820), enemy('polilla',1195,235,1010,1320), enemy('salamandra',1680,354,1505,1790)],
    lights:[[70,354],[815,354],[1000,354],[1535,354],[1810,354]],
  },
  nave: {
    name:'Nave de los ecos', scene:'cripta', width:1440, start:[145,360],
    floor:[
      [0,1440,360],[235,395,282,1],[70,195,216,1],
      [565,875,288,1],[630,815,211,1],[945,1090,213,1],[1175,1440,213,1],
    ],
    things:[
      door(65,360,'puente','Volver al puente'), fire(450,360),
      {kind:'npc',id:'nara',x:305,y:360,label:'Hablar con Nara'},
      door(720,360,'cripta','Bajar a la cripta'), door(720,211,'cima','Subir al campanario'),
      door(1325,213,'jardin','Cruzar al jardín'), stone(1130,360,'alas'),
      stone(132,216,'pacto'),
    ],
    embers:[[280,254],[330,254],[610,260],[826,260],[985,187],[1045,187]],
    spawns:[], lights:[[175,360],[545,360],[895,360],[1305,360]],
  },
  cripta: {
    name:'Cripta del agua', scene:'cripta', width:1840, start:[150,355],
    floor:[
      [0,530,355],[615,890,330],[985,1840,355],
      [360,475,282,1],[555,685,218,1],[765,870,151,1],
      [1045,1195,282,1],[1445,1580,282,1],
    ],
    things:[
      door(65,355,'nave','Volver a la nave'), stone(273,355,'ahogados'),
      memory(795,151,'velo'), fire(1040,355), bell(1695,355,'agua'),
      door(1780,355,'retorno','Atajo a la nave'),
    ],
    embers:[[380,254],[440,254],[590,190],[650,190],[570,290],[937,272],[1150,256],[1500,254]],
    spawns:[enemy('polilla',670,237,420,805),enemy('salamandra',792,330,650,865),enemy('custodio',1390,355,1130,1590)],
    lights:[[180,355],[500,355],[856,330],[1200,355],[1600,355]],
  },
  jardin: {
    name:'Jardín de vidrio', scene:'vespera', width:2110, start:[142,355],
    floor:[
      [0,482,355],[643,857,279],[990,1225,213],[1360,1555,302],[1690,2110,355],
      [230,370,281,1],[52,180,142,1],[480,592,145,1],[1080,1225,125,1],
      [1500,1640,166,1],[1750,1900,221,1],
    ],
    things:[
      door(60,355,'nave','Volver a la nave'), stone(385,355,'jardin'),
      door(112,142,'osario','Entrar en el osario'), memory(1160,125,'nido'),
      bell(1915,355,'aire'), door(2045,355,'retorno','Atajo a la nave'),
    ],
    embers:[[275,254],[555,234],[598,201],[785,248],[901,165],[945,154],[1095,97],[1310,193],[1560,138],[1620,138],[1810,195]],
    spawns:[enemy('polilla',775,175,650,920),enemy('ascua',1280,164,1060,1435),enemy('salamandra',1470,302,1375,1540),enemy('ascua',1810,234,1690,1920)],
    lights:[[205,355],[686,279],[1015,213],[1390,302],[1730,355]],
  },
  osario: {
    name:'Osario de nácar', scene:'cripta', width:1000, start:[136,355],
    floor:[[0,1000,355],[310,470,275,1],[565,730,202,1]],
    things:[door(60,355,'jardin','Regresar al jardín'), stone(245,355,'secreto'),
      {kind:'relic',id:'perla',x:860,y:355,label:'Tomar perla'}],
    embers:[[340,249],[390,249],[440,249],[600,176],[650,176],[700,176]],
    spawns:[enemy('ascua',580,224,360,755),enemy('polilla',630,285,405,790)],
    lights:[[150,355],[780,355],[965,355]],
  },
  cima: {
    name:'Campanario de Véspera', scene:'cima', width:980, start:[100,360],
    floor:[[0,980,360],[155,296,280,1],[684,825,280,1]],
    things:[door(45,360,'nave','Regresar a la nave'),{kind:'end',x:915,y:360,label:'Encender el faro'}],
    embers:[], spawns:[enemy('vigia',680,360,125,870)],
    lights:[[100,360],[880,360]],
  },
}

export function naraNote(s) {
  if(s.relic) return ['Nara','¡Es la perla de mamá! Cuando la acerco al oído canta la misma canción que me arrullaba en la barca.']
  if(s.bells.includes('aire')) return ['Nara','El agua y el aire cantan juntos. Sube por el arco central y enciende el faro. Mamá sabrá volver.']
  if(s.bells.includes('agua')) return ['Nara','¡También la oí! Ahora puedes saltar en el aire. El arco de arriba, a la derecha, da al jardín.']
  return ['Nara','Mi madre tocaba la campana de la cripta. Baja por el arco central. Si consigues que suene, quizá ella responda.']
}

export const VIAL_MILESTONES=[8,20]
export const vialCapacity = count => 2+VIAL_MILESTONES.filter(n=>count>=n).length

export const NOTES = {
  huida:['Último aviso','Si oís la tercera campanada, dejad las lámparas en el puente. Los barqueros contarán las luces para saber cuántos faltan.'],
  juramento:['Sobre la piedra','Dos voces abren la torre. El agua guarda la primera. En las ramas más altas anida la segunda.'],
  alas:['Peldaños rotos','A los que volvían de la cripta les bastaba pisar el aire para alcanzar el jardín.'],
  pacto:['Una talla reciente','Nos prometieron que NULL nunca entraría si guardábamos silencio. ¿Por qué no dejaron de sonar las campanas bajo el agua?'],
  ahogados:['Lista de pasajeros','Dos nombres comparten la última línea. «Iria, campanera. Nara, su hija». Solo el primero está tachado.'],
  jardin:['La rama blanca','A mi izquierda, muy arriba, escondí una perla entre los huesos. Si regresas por mí, tráela contigo. — I.'],
  secreto:['El precio del silencio','Una perla por cada voz que el Vigía tomó. La última aún recuerda una canción de cuna.'],
  carta:['Carta sin entregar','Mamá, hay una luz por cada casa y otra por cada barco. ¿Cuál enciendo para que tú vuelvas?'],
  velo:['Velo de Iria','Cosida al dobladillo, una nota. «Mi niña, la ciudad no se hundió. El Vigía la escondió de la mirada de NULL».'],
  nido:['Nido de cristal','Un pájaro de vidrio repite la voz de Iria. «Si ya no me oyes cantar, busca mi voz en el faro».'],
}

export function newProgress() {
  return { version:1,room:'puente',spawn:'inicio',visited:['puente'],bells:[],memories:[],
    taken:[],slain:[],relic:false,finished:false,time:0,deaths:0 }
}

export function restore(data) {
  if (!data || data.version !== 1 || !Object.hasOwn(ROOMS,data.room)) return newProgress()
  const p = newProgress()
  const list = (key,valid) => Array.isArray(data[key]) ? [...new Set(data[key].filter(v=>valid.includes(v)))] : []
  const rooms = Object.entries(ROOMS)
  p.bells = list('bells',['agua','aire'])
  if ((data.room==='cima' && p.bells.length!==2) ||
      (['jardin','osario'].includes(data.room) && !p.bells.includes('agua'))) return newProgress()
  p.room = data.room
  const room = ROOMS[p.room]
  if (room.things.some(o=>o.kind==='fire' && data.spawn==='fire' || o.kind==='door' && o.id===data.spawn)) p.spawn=data.spawn
  p.visited = [...new Set(['puente',...list('visited',Object.keys(ROOMS)),p.room])]
  p.memories = list('memories',['carta','velo','nido'])
  p.taken = list('taken',rooms.flatMap(([id,r])=>r.embers.map((_,i)=>id+i)))
  p.slain = list('slain',rooms.flatMap(([id,r])=>r.spawns.map((_,i)=>id+i)))
  p.relic = data.relic===true
  p.finished = data.finished===true && p.slain.includes('cima0')
  for (const n of ['deaths','time']) if (Number.isFinite(data[n]) && data[n]>0) p[n]=data[n]
  return p
}

export function objective(p) {
  if(p.finished) return 'El faro vuelve a arder'
  if(p.slain.includes('cima0')) return 'Enciende el faro a la derecha'
  if(p.room==='puente') return 'Cruza el puente hacia la nave'
  if(p.room==='osario') return p.relic ? 'Regresa al jardín' : 'Encuentra la perla de Iria'
  if(!p.bells.includes('agua')) return p.room==='cripta' ? 'Libera la campana del agua' : 'Baja a la cripta por el arco central'
  if(p.room==='cripta' || p.room==='jardin' && p.bells.includes('aire')) return 'Usa el atajo junto a la campana'
  if(!p.bells.includes('aire')) return p.room==='jardin' ? 'Alcanza la campana del aire' : 'Salta dos veces hacia el arco derecho'
  return p.room==='cima' ? 'Vence al Vigía' : 'Sube al arco central de la nave'
}

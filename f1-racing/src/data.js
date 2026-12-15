// ---- Teams, Fahrer, Strecken -------------------------------------------------
// pace/skill: 0..1, bestimmen Fahrzeugleistung und KI-Tempo.
const TEAMS = [
  { id: 'ferrari', name: 'Scuderia Ferrari', short: 'Ferrari', color: '#e8002d', accent: '#ffe600', ui: '#ff2b3f', pace: 0.95,
    drivers: [
      { num: 44, first: 'Lewis', last: 'Hamilton', tla: 'HAM', nat: 'GBR', skill: 0.96 },
      { num: 16, first: 'Charles', last: 'Leclerc', tla: 'LEC', nat: 'MON', skill: 0.97 } ] },
  { id: 'mclaren', name: 'McLaren', short: 'McLaren', color: '#ff8000', accent: '#2fb7ff', ui: '#ff8a1f', pace: 0.96,
    drivers: [
      { num: 4, first: 'Lando', last: 'Norris', tla: 'NOR', nat: 'GBR', skill: 0.98 },
      { num: 81, first: 'Oscar', last: 'Piastri', tla: 'PIA', nat: 'AUS', skill: 0.97 } ] },
  { id: 'redbull', name: 'Red Bull Racing', short: 'Red Bull', color: '#1b3a8f', accent: '#ff1e3c', ui: '#4f7dff', pace: 0.94,
    drivers: [
      { num: 3, first: 'Max', last: 'Verstappen', tla: 'VER', nat: 'NED', skill: 0.99 },
      { num: 6, first: 'Isack', last: 'Hadjar', tla: 'HAD', nat: 'FRA', skill: 0.90 } ] },
  { id: 'mercedes', name: 'Mercedes', short: 'Mercedes', color: '#27f4d2', accent: '#101418', ui: '#27f4d2', pace: 0.97,
    drivers: [
      { num: 63, first: 'George', last: 'Russell', tla: 'RUS', nat: 'GBR', skill: 0.97 },
      { num: 12, first: 'Kimi', last: 'Antonelli', tla: 'ANT', nat: 'ITA', skill: 0.98, champion: true } ] },
  { id: 'rb', name: 'Racing Bulls', short: 'Racing Bulls', color: '#4a6dff', accent: '#f4f6ff', ui: '#7d96ff', pace: 0.89,
    drivers: [
      { num: 30, first: 'Liam', last: 'Lawson', tla: 'LAW', nat: 'NZL', skill: 0.91 },
      { num: 41, first: 'Arvid', last: 'Lindblad', tla: 'LIN', nat: 'GBR', skill: 0.89 } ] },
  { id: 'alpine', name: 'Alpine', short: 'Alpine', color: '#0090ff', accent: '#ff87bc', ui: '#33a6ff', pace: 0.89,
    drivers: [
      { num: 10, first: 'Pierre', last: 'Gasly', tla: 'GAS', nat: 'FRA', skill: 0.93 },
      { num: 43, first: 'Franco', last: 'Colapinto', tla: 'COL', nat: 'ARG', skill: 0.90 } ] },
  { id: 'aston', name: 'Aston Martin', short: 'Aston Martin', color: '#04794f', accent: '#cdf000', ui: '#2fc08a', pace: 0.88,
    drivers: [
      { num: 14, first: 'Fernando', last: 'Alonso', tla: 'ALO', nat: 'ESP', skill: 0.95 },
      { num: 18, first: 'Lance', last: 'Stroll', tla: 'STR', nat: 'CAN', skill: 0.89 } ] },
  { id: 'williams', name: 'Williams', short: 'Williams', color: '#2a8cff', accent: '#ffffff', ui: '#58b0ff', pace: 0.90,
    drivers: [
      { num: 23, first: 'Alexander', last: 'Albon', tla: 'ALB', nat: 'THA', skill: 0.93 },
      { num: 55, first: 'Carlos', last: 'Sainz', tla: 'SAI', nat: 'ESP', skill: 0.94 } ] },
  { id: 'haas', name: 'Haas F1 Team', short: 'Haas', color: '#e4e6ea', accent: '#e6002b', ui: '#d5d9e0', pace: 0.88,
    drivers: [
      { num: 87, first: 'Oliver', last: 'Bearman', tla: 'BEA', nat: 'GBR', skill: 0.91 },
      { num: 50, first: 'Rafael', last: 'Câmara', tla: 'CAM', nat: 'BRA', skill: 0.87 } ] },
  { id: 'audi', name: 'Audi', short: 'Audi', color: '#8c929c', accent: '#f50537', ui: '#c3c8d0', pace: 0.88,
    drivers: [
      { num: 27, first: 'Nico', last: 'Hülkenberg', tla: 'HUL', nat: 'GER', skill: 0.92 },
      { num: 5, first: 'Gabriel', last: 'Bortoleto', tla: 'BOR', nat: 'BRA', skill: 0.90 } ] },
  { id: 'cadillac', name: 'Cadillac', short: 'Cadillac', color: '#0b0c10', accent: '#d2d6dd', ui: '#9aa1ad', pace: 0.85,
    drivers: [
      { num: 77, first: 'Valtteri', last: 'Bottas', tla: 'BOT', nat: 'FIN', skill: 0.91 },
      { num: 11, first: 'Sergio', last: 'Pérez', tla: 'PER', nat: 'MEX', skill: 0.91 } ] },
];

// pts: Kontrollpunkte (0..100) der Mittellinie, Start/Ziel liegt zwischen Punkt 1 und 2.
// Die Layouts sind stilisierte Nachbildungen, keine Vermessung.
const TRACKS = [
  { id: 'bahrain', country: 'Bahrain', circuit: 'Bahrain International Circuit', city: 'as-Sachir', km: 5.412, turns: 15, w: 124,
    pts: [[12,72],[45,72],[78,72],[88,66],[84,56],[72,58],[66,48],[76,40],[90,34],[88,22],[74,16],[62,24],[52,16],[40,22],[34,34],[22,40],[12,52]] },
  { id: 'jeddah', country: 'Saudi-Arabien', circuit: 'Jeddah Corniche Circuit', city: 'Dschidda', km: 6.174, turns: 27, w: 108,
    pts: [[44,92],[48,76],[44,60],[52,46],[46,32],[52,18],[60,9],[70,12],[66,26],[72,40],[64,54],[72,68],[66,82],[58,94]] },
  { id: 'albertpark', country: 'Australien', circuit: 'Albert Park Circuit', city: 'Melbourne', km: 5.278, turns: 14, w: 120,
    pts: [[16,62],[34,72],[56,76],[78,72],[90,60],[84,44],[88,30],[74,18],[56,22],[44,14],[30,22],[24,36],[12,46]] },
  { id: 'suzuka', startSeg: 13, country: 'Japan', circuit: 'Suzuka International Racing Course', city: 'Suzuka', km: 5.807, turns: 18, w: 118,
    pts: [[22,64],[36,58],[64,42],[78,30],[80,14],[66,8],[52,14],[44,26],[38,40],[62,60],[76,70],[88,80],[84,92],[62,94],[40,92],[22,86],[12,74]] },
  { id: 'shanghai', country: 'China', circuit: 'Shanghai International Circuit', city: 'Shanghai', km: 5.451, turns: 16, w: 124,
    pts: [[12,78],[44,78],[74,78],[90,72],[92,58],[80,52],[68,60],[58,50],[68,40],[82,38],[88,26],[76,16],[60,20],[50,32],[36,36],[22,32],[12,40],[10,54],[10,66]] },
  { id: 'miami', country: 'Miami (USA)', circuit: 'Miami International Autodrome', city: 'Miami Gardens', km: 5.412, turns: 19, w: 116,
    pts: [[14,72],[40,72],[66,72],[84,68],[90,54],[80,44],[64,46],[56,38],[66,28],[82,24],[86,12],[68,8],[50,12],[38,22],[24,24],[12,34],[16,46],[28,56],[20,64]] },
  { id: 'montreal', country: 'Kanada', circuit: 'Circuit Gilles-Villeneuve', city: 'Montreal', km: 4.361, turns: 14, w: 116,
    pts: [[10,62],[32,62],[58,62],[80,58],[92,48],[84,38],[66,40],[44,36],[22,30],[10,22],[6,40]] },
  { id: 'monaco', country: 'Monaco', circuit: 'Circuit de Monaco', city: 'Monte-Carlo', km: 3.337, turns: 19, w: 96,
    pts: [[14,74],[44,74],[70,74],[82,66],[76,54],[86,44],[90,32],[78,22],[64,28],[58,16],[44,10],[30,16],[34,30],[22,38],[10,28],[6,44],[8,60]] },
  { id: 'portimao', country: 'Portugal', circuit: 'Autódromo Internacional do Algarve', city: 'Portimão', km: 4.653, turns: 15, w: 118,
    pts: [[12,68],[38,72],[64,72],[82,64],[88,50],[74,42],[62,50],[50,42],[60,30],[78,24],[72,12],[54,10],[40,20],[26,16],[12,26],[18,40],[8,54]] },
  { id: 'silverstone', country: 'Großbritannien', circuit: 'Silverstone Circuit', city: 'Silverstone', km: 5.891, turns: 18, w: 126,
    pts: [[12,70],[40,74],[70,74],[86,68],[92,54],[82,44],[68,48],[58,38],[66,26],[56,14],[40,16],[30,26],[16,22],[10,36],[22,46],[12,56]] },
  { id: 'redbullring', country: 'Österreich', circuit: 'Red Bull Ring', city: 'Spielberg', km: 4.318, turns: 10, w: 118,
    pts: [[16,72],[46,68],[76,62],[90,50],[80,38],[62,44],[50,30],[60,16],[40,12],[24,22],[12,40],[10,56]] },
  { id: 'spa', country: 'Belgien', circuit: 'Circuit de Spa-Francorchamps', city: 'Stavelot', km: 7.004, turns: 19, w: 128,
    pts: [[10,62],[30,68],[50,62],[70,72],[88,78],[94,64],[84,50],[70,42],[58,28],[44,14],[30,8],[22,22],[34,34],[20,40],[10,50]] },
  { id: 'hungaroring', country: 'Ungarn', circuit: 'Hungaroring', city: 'Mogyoród', km: 4.381, turns: 14, w: 108,
    pts: [[16,74],[44,74],[70,74],[84,66],[78,54],[62,52],[56,42],[70,34],[84,28],[78,14],[60,12],[48,24],[36,14],[22,18],[14,30],[26,40],[16,50],[10,62]] },
  { id: 'monza', country: 'Italien', circuit: 'Autodromo Nazionale di Monza', city: 'Monza', km: 5.793, turns: 11, w: 130,
    pts: [[14,68],[40,70],[70,70],[88,64],[92,50],[84,38],[70,32],[56,36],[44,30],[32,20],[18,22],[10,34],[16,46],[8,56]] },
  { id: 'madring', country: 'Spanien', circuit: 'Circuito de Madring', city: 'Madrid', km: 5.470, turns: 22, w: 114,
    pts: [[14,70],[36,74],[60,72],[80,74],[90,62],[80,52],[66,54],[60,44],[72,34],[86,30],[82,16],[62,12],[46,20],[34,14],[18,20],[10,34],[22,42],[14,54]] },
  { id: 'baku', country: 'Aserbaidschan', circuit: 'Baku City Circuit', city: 'Baku', km: 6.003, turns: 20, w: 100,
    pts: [[8,82],[40,82],[76,82],[92,80],[94,68],[84,62],[74,66],[66,56],[74,46],[88,42],[90,28],[78,22],[66,28],[56,18],[44,24],[40,36],[28,40],[22,30],[10,34],[6,48],[12,62],[6,72]] },
  { id: 'istanbul', country: 'Türkei', circuit: 'Intercity Istanbul Park', city: 'Istanbul', km: 5.338, turns: 14, w: 120,
    pts: [[14,72],[44,74],[72,72],[88,62],[84,48],[68,46],[60,54],[48,50],[50,38],[64,32],[80,30],[78,16],[58,14],[40,20],[26,14],[14,24],[22,36],[12,46],[8,58]] },
  { id: 'singapore', country: 'Singapur', circuit: 'Marina Bay Street Circuit', city: 'Singapur', km: 4.940, turns: 19, w: 104,
    pts: [[10,74],[38,74],[44,62],[62,60],[66,74],[88,74],[90,58],[76,50],[90,40],[88,24],[70,22],[68,36],[52,36],[50,20],[32,18],[30,34],[14,36],[10,54]] },
  { id: 'cota', country: 'Austin (USA)', circuit: 'Circuit of The Americas', city: 'Austin', km: 5.513, turns: 20, w: 122,
    pts: [[14,78],[32,82],[52,82],[78,84],[92,76],[88,62],[74,58],[80,46],[92,38],[90,24],[74,20],[62,28],[50,24],[40,32],[28,26],[18,34],[28,46],[16,54],[10,66]] },
  { id: 'mexico', country: 'Mexiko', circuit: 'Autódromo Hermanos Rodríguez', city: 'Mexiko-Stadt', km: 4.304, turns: 17, w: 120,
    pts: [[12,72],[40,74],[72,74],[86,68],[88,56],[76,52],[68,44],[78,34],[88,28],[80,16],[62,18],[50,28],[36,24],[22,28],[12,40],[24,50],[14,60]] },
  { id: 'interlagos', country: 'Brasilien', circuit: 'Autódromo José Carlos Pace', city: 'São Paulo', km: 4.309, turns: 15, w: 112,
    pts: [[14,62],[36,68],[60,70],[80,64],[90,50],[80,38],[64,40],[52,32],[58,20],[46,10],[30,14],[18,24],[26,38],[10,46]] },
  { id: 'lasvegas', country: 'Las Vegas (USA)', circuit: 'Las Vegas Strip Circuit', city: 'Las Vegas', km: 6.201, turns: 17, w: 124,
    pts: [[10,84],[40,84],[70,84],[90,82],[93,68],[80,62],[64,62],[50,66],[36,58],[30,46],[44,40],[58,42],[62,30],[48,22],[30,20],[14,26],[10,42],[8,62]] },
  { id: 'lusail', country: 'Katar', circuit: 'Lusail International Circuit', city: 'Lusail', km: 5.419, turns: 16, w: 124,
    pts: [[14,70],[46,72],[76,70],[90,60],[88,46],[74,38],[62,44],[48,36],[56,24],[44,14],[28,18],[18,30],[28,42],[14,50],[8,60]] },
  { id: 'yasmarina', country: 'Abu Dhabi', circuit: 'Yas Marina Circuit', city: 'Abu Dhabi', km: 5.281, turns: 16, w: 118,
    pts: [[10,76],[40,78],[74,78],[88,70],[92,56],[82,48],[70,54],[62,44],[72,32],[88,30],[86,16],[66,14],[52,24],[36,18],[22,26],[28,38],[14,44],[8,58]] },
];

// env: green | mix | desert | city   tod: day | dusk | night
const ENVS = { bahrain:['desert','night'], jeddah:['city','night'], albertpark:['green','day'], suzuka:['green','day'], shanghai:['city','day'],
  miami:['city','day'], montreal:['green','day'], monaco:['city','day'], portimao:['mix','day'], silverstone:['green','day'], redbullring:['green','day'],
  spa:['green','day'], hungaroring:['mix','day'], monza:['green','day'], madring:['city','day'], baku:['city','day'], istanbul:['mix','day'],
  singapore:['city','night'], cota:['mix','day'], mexico:['city','day'], interlagos:['mix','day'], lasvegas:['city','night'], lusail:['desert','night'], yasmarina:['desert','dusk'] };
TRACKS.forEach((t, i) => { t.env = ENVS[t.id][0]; t.tod = ENVS[t.id][1]; t.idx = i; });
TEAMS.forEach((t, ti) => t.drivers.forEach((d, di) => { d.id = ti * 2 + di; d.slot = ti * 2 + di; }));

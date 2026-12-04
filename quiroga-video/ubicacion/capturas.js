// Capturas REALES de la app para el video de "uso de la ubicación" (Google Play).
// Datos 100 % ficticios; Firebase simulado (lab/stub-firebase.js).
const fs = require('fs'), path = require('path');
module.exports = async (page) => {
  const OUT = process.argv[3]; const meta = {};
  const ev = (fn, a) => page.evaluate(fn, a);
  const shot = async (name, sels = {}) => {
    await page.waitForTimeout(350);
    meta[name] = await ev((sels) => { const r = {}; for (const [k, s] of Object.entries(sels)) { const el = document.querySelector(s); if (el) { const b = el.getBoundingClientRect(); r[k] = [b.left + b.width / 2, b.top + b.height / 2, b.width, b.height]; } } return r; }, sels);
    await page.screenshot({ path: path.join(OUT, name + '.png') });
  };
  const clean = () => ev(() => { document.querySelectorAll('[id*=nuncio], .anuncio-overlay, .toast').forEach(m => m.remove()); });
  await ev(() => {
    window.DEMO = { 'doc:rutas_camion/camion_1': { nombre: 'Camión 1', colonias: [
      { nombre: 'Centro', hora: '08:00', lat: 19.6640, lng: -101.5260 }, { nombre: 'Col. Ejemplo Norte', hora: '08:30', lat: 19.6685, lng: -101.5215 },
      { nombre: 'Col. Ejemplo Oriente', hora: '09:00', lat: 19.6655, lng: -101.5165 }, { nombre: 'Col. Ejemplo Sur', hora: '09:30', lat: 19.6600, lng: -101.5200 } ] } };
    window._direccionDeCoords = async () => 'Centro, Quiroga, Mich.'; window.confirm = () => true;
    document.getElementById('splash').style.display = 'none';
  });
  await page.waitForTimeout(400);
  // 1) puerta de ubicación (la app confirma que estás en Quiroga)
  await ev(() => { const g = document.getElementById('geocercaGate'); g.style.display = 'flex'; _renderGeocercaGate('pidiendo'); });
  await shot('geocerca');
  // 2) ciudadana: mapa del camión
  const login = (u) => ev((u) => {
    document.getElementById('geocercaGate').style.display = 'none'; document.getElementById('app').style.display = 'block';
    currentUser = { uid: 'demo', email: 'prueba@ejemplo.com', phoneNumber: '+520000000000' }; currentUserData = u;
    window.__demoUser = currentUser; mostrarMainApp();
  }, u);
  await login({ nombre: 'María Prueba', rol: 'ciudadano', genero: 'mujer', localidad: 'Quiroga', telefono: '0000000000', telefonoVerificado: true });
  await page.waitForTimeout(1200); await clean();
  const pts = [[19.66305, -101.52690], [19.66355, -101.52600], [19.66405, -101.52515], [19.66455, -101.52430], [19.66505, -101.52345], [19.66555, -101.52260]];
  for (let i = 0; i < pts.length; i++) {
    await ev(([lat, lng, first]) => { DEMO['doc:camiones/camion_1'] = { activo: true, lat, lng, timestamp: Date.now() }; if (first) { showSection('camion'); window.scrollTo(0, 0); } else escucharUbicacionCamion(1); }, [pts[i][0], pts[i][1], i === 0]);
    await page.waitForTimeout(i === 0 ? 1800 : 500); await clean(); await shot('mapa_' + i);
  }
  // 3) Alerta Mujer y Reportes (ubicación solo cuando la persona lo pide)
  await ev(() => { showSection('emergencias'); window.scrollTo(0, 0); }); await clean(); await shot('alerta');
  await ev(() => { showSection('reportes'); window.scrollTo(0, 0); const s = document.querySelector('#repArea'); s.value = 'obras'; s.dispatchEvent(new Event('change', { bubbles: true })); document.querySelector('#repTitulo').value = 'Bache en la calle'; document.querySelector('#repUbicacion').value = 'Centro, Quiroga, Mich.'; });
  await clean(); await shot('reporte', { ubic: '#repUbicacion' });
  // 4) chofer del Ayuntamiento
  await ev(() => { DEMO['doc:camiones/camion_1'] = { activo: false }; });
  await login({ nombre: 'Juan Prueba', rol: 'chofer', localidad: 'Quiroga', telefono: '0000000000', telefonoVerificado: true });
  await page.waitForTimeout(1000); await clean();
  await ev(() => { showSection('camion'); });
  await page.waitForTimeout(1500); await clean();
  await ev(() => { const p = document.getElementById('panelChofer'); window.scrollTo(0, p.getBoundingClientRect().top + window.scrollY - 90); });
  await shot('chofer_inactivo', { btn: '#btnTransmitir', sel: '#choferCamionNum' });
  await ev(() => toggleTransmision()); await page.waitForTimeout(2500); await clean();
  await ev(() => { const p = document.getElementById('panelChofer'); window.scrollTo(0, p.getBoundingClientRect().top + window.scrollY - 90); });
  await shot('chofer_activo', { btn: '#btnTransmitir' });
  await ev(() => toggleTransmision()); await page.waitForTimeout(1200);
  await ev(() => { document.querySelectorAll('[id*=nuncio], .anuncio-overlay').forEach(m => m.remove()); const p = document.getElementById('panelChofer'); window.scrollTo(0, p.getBoundingClientRect().top + window.scrollY - 90); });
  await shot('chofer_detenido', { btn: '#btnTransmitir' });
  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
  console.log('ok', Object.keys(meta).length);
};

// Pruebas de RLS contra el Supabase REAL, con la clave pública y cuentas de ejemplo, como lo haría
// alguien desde el navegador. Las contraseñas vienen de variables de entorno (nunca en el repositorio):
// PASS_STAFF, PASS_ADMIN, PASS_MASTER. Correr: node --env-file=.env.local supabase/pruebas/rls-real.mjs
// No reinicia los datos de ejemplo al final: solo suelta los candados que toma.
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const clave = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const { PASS_STAFF, PASS_ADMIN, PASS_MASTER } = process.env
if (!url || !clave || !PASS_STAFF || !PASS_ADMIN || !PASS_MASTER) {
  console.error('Faltan variables: VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, PASS_STAFF, PASS_ADMIN, PASS_MASTER')
  process.exit(2)
}
let fallos = 0
const prueba = (id, ok, detalle = '') => { console.log(`${ok ? 'OK    ' : 'FALLO '} ${id} ${detalle}`); if (!ok) fallos++ }

async function como(correo, contrasena) {
  const c = createClient(url, clave, { auth: { persistSession: false } })
  const { error } = await c.auth.signInWithPassword({ email: correo, password: contrasena })
  if (error) throw new Error(`No pude entrar como ${correo}: ${error.message}`)
  return c
}
const n = async (q) => (await q).data?.length ?? 0

const anon = createClient(url, clave, { auth: { persistSession: false } })
prueba('H-19.a anon no ve tareas', (await n(anon.from('tareas').select('id'))) === 0)
prueba('H-19.a anon no ve perfiles', (await n(anon.from('perfiles').select('id'))) === 0)
prueba('anon no ejecuta funciones', !!(await anon.rpc('es_admin')).error)

const ana = await como('ana.torres@estud.usfq.edu.ec', PASS_STAFF)
const luis = await como('luis.vega@estud.usfq.edu.ec', PASS_STAFF)
const pablo = await como('pablo.mena@estud.usfq.edu.ec', PASS_STAFF)
const mia = await como('mia.salazar@estud.usfq.edu.ec', PASS_STAFF)
const carla = await como('carla.ruiz@usfq.edu.ec', PASS_ADMIN)

const titulos = async (c) => ((await c.from('tareas').select('titulo').eq('eliminada', false)).data ?? []).map((t) => t.titulo).sort()
const tAna = await titulos(ana)
prueba('R24 Ana ve sus 2 tareas y la urgente', tAna.length === 3 && tAna.includes('Reponer agua en el teatro') && !tAna.includes('Decorar el patio'), JSON.stringify(tAna))
prueba('R24 Pablo (sin tareas) solo ve la urgente', (await titulos(pablo)).join() === 'Reponer agua en el teatro')
prueba('R24 admin ve las 5 tareas', (await titulos(carla)).length === 5)
prueba('R26 staff no ve perfiles de gente ajena a sus tareas', (await n(pablo.from('perfiles').select('id'))) === 1)

const upd = await ana.from('tareas').update({ titulo: 'hack' }).eq('titulo', 'Revisar luces y sonido').select()
prueba('H-19.b staff no puede cambiar una tarea directo', (upd.data ?? []).length === 0)
const ins = await ana.from('tareas').insert({ titulo: 'x', lugar_id: '00000000-0000-0000-0000-000000000000', vence: new Date().toISOString() })
prueba('H-19.b staff no puede insertar tareas directo', !!ins.error)
const perf = await ana.from('perfiles').update({ perfil: 'admin' }).eq('correo', 'ana.torres@estud.usfq.edu.ec').select()
prueba('R1/R2 staff no se vuelve administrador', (perf.data ?? []).length === 0)
prueba('H-19 staff no puede crear tareas con la función', !!(await ana.rpc('guardar_tarea', { p_id: crypto.randomUUID(), p_titulo: 'x', p_lugar: 'Casa Blanca', p_vence: new Date(Date.now() + 3600e3).toISOString(), p_urgente: false, p_pasos: [{ texto: 'a' }], p_responsables: [] })).error)

// R11 y R16: Mía ya tiene una en ejecución; Ana marca un paso de la suya.
const { data: pasosAna } = await ana.from('pasos').select('id,tarea_id,orden,hecho').order('orden')
const tareaAna = (await ana.from('tareas').select('id,titulo').eq('titulo', 'Armar el registro de asistentes')).data[0]
const paso1 = pasosAna.find((p) => p.tarea_id === tareaAna.id && p.orden === 1)
prueba('H-17.b Ana marca un paso', !(await ana.rpc('marcar_paso', { p_paso: paso1.id, p_hecho: true })).error)
const luces = (await ana.from('tareas').select('id').eq('titulo', 'Revisar luces y sonido')).data[0]
const pasoLuces = pasosAna.find((p) => p.tarea_id === luces.id && p.orden === 1)
const r11 = await ana.rpc('marcar_paso', { p_paso: pasoLuces.id, p_hecho: true })
prueba('H-19.d R11 una sola tarea en ejecución (la base lo rechaza)', /Termina primero/.test(r11.error?.message ?? ''), r11.error?.message)
const fin = await ana.rpc('finalizar_tarea', { p_tarea: tareaAna.id, p_observaciones: '' })
prueba('R14 no finaliza con pasos sin marcar', /Faltan pasos/.test(fin.error?.message ?? ''), fin.error?.message)

// R12 y R13 con administradores.
const edit = await carla.rpc('tomar_edicion', { p_tarea: tareaAna.id })
prueba('R12 el administrador no puede editar una tarea en ejecución', /en ejecución/.test(edit.error?.message ?? ''), edit.error?.message)
const patio = (await carla.from('tareas').select('id').eq('titulo', 'Decorar el patio')).data[0]
const master = await como('master@usfq.edu.ec', PASS_MASTER)
prueba('R13 Carla toma el candado', !(await carla.rpc('tomar_edicion', { p_tarea: patio.id })).error)
const otro = await master.rpc('tomar_edicion', { p_tarea: patio.id })
prueba('H-19.c R13 el otro administrador no puede tomarlo', /editando/.test(otro.error?.message ?? ''), otro.error?.message)
await carla.rpc('soltar_edicion', { p_tarea: patio.id })
prueba('R13 al soltar, el otro sí puede', !(await master.rpc('tomar_edicion', { p_tarea: patio.id })).error)
await master.rpc('soltar_edicion', { p_tarea: patio.id })

// Los candados ya se soltaron arriba; no se reinician datos aquí.
console.log(fallos === 0 ? '\nTODAS LAS PRUEBAS PASARON' : `\n${fallos} PRUEBA(S) FALLARON`)
process.exit(fallos === 0 ? 0 : 1)

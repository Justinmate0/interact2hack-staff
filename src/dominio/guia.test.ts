import { describe, expect, it } from 'vitest'
import { atencionAdmin, indiceSiguientePaso, mostrarFinalizar, MOTIVO_SIN_CONEXION, queHacerSi, resumenPorVencer, siguienteAccion } from './guia'
import { MOTIVO_ATRASADA_AJENA, MOTIVO_VENCIDA, puedeMarcar, type Tarea } from './tareas'

const AHORA = new Date('2026-12-14T10:00:00').getTime()
const en = (min: number) => new Date(AHORA + min * 60000).toISOString()
const p = (...hechos: boolean[]) => hechos.map((hecho, i) => ({ texto: `p${i}`, hecho }))

function tarea(x: Partial<Tarea> = {}): Tarea {
  return {
    id: 't', titulo: 'Tarea', lugar: 'Casa Blanca', vence: en(120), pasos: p(false, false),
    responsables: ['ana'], urgente: false, ejecutaPor: null, completadaPor: null, indicaciones: '', observaciones: '', ...x,
  }
}

describe('siguienteAccion (H-36)', () => {
  it('H-36.a primero la que está ejecutando, con lo que falta', () => {
    const enCurso = tarea({ id: 'a', titulo: 'Sillas', ejecutaPor: 'ana', pasos: p(true, false, false, false) })
    const urgente = tarea({ id: 'b', vence: en(10) })
    const s = siguienteAccion([urgente, enCurso], 'ana', AHORA)
    expect(s.tipo).toBe('continuar')
    expect(s.tarea?.id).toBe('a')
    expect(s.detalle).toMatch(/Te faltan 3 de 4 pasos/)
    expect([s.hechos, s.total]).toEqual([1, 4])
    expect(s.boton).toBe('Continuar')
  })
  it('con todos los pasos marcados, propone finalizar', () => {
    const t = tarea({ ejecutaPor: 'ana', pasos: p(true, true) })
    expect(siguienteAccion([t], 'ana', AHORA).tipo).toBe('finalizar')
  })
  it('H-36.a luego una atrasada que empezó (R20)', () => {
    const atrasada = tarea({ id: 'a', vence: en(-5), ejecutaPor: 'ana', pasos: p(true, false) })
    const pendiente = tarea({ id: 'b', vence: en(30) })
    const s = siguienteAccion([pendiente, atrasada], 'ana', AHORA)
    expect(s.tipo).toBe('terminar')
    expect(s.tarea?.id).toBe('a')
  })
  it('H-36.a si no ejecuta nada, la pendiente que vence antes (R22)', () => {
    const tarde = tarea({ id: 'tarde', vence: en(300) })
    const pronto = tarea({ id: 'pronto', vence: en(40) })
    const s = siguienteAccion([tarde, pronto], 'ana', AHORA)
    expect(s.tipo).toBe('empezar')
    expect(s.tarea?.id).toBe('pronto')
    expect(s.detalle).toMatch(/Vence en 40 min/)
  })
  it('incluye las urgentes abiertas que el staff puede tomar (R24)', () => {
    const urgente = tarea({ id: 'u', responsables: [], urgente: true, vence: en(20) })
    expect(siguienteAccion([urgente], 'ana', AHORA).tarea?.id).toBe('u')
  })
  it('no propone tareas de otras personas', () => {
    expect(siguienteAccion([tarea({ responsables: ['luis'] })], 'ana', AHORA).tipo).toBe('alDia')
  })
  it('H-36.c si sus tareas no las puede hacer ahora, explica que dependen de otros', () => {
    const vencida = tarea({ vence: en(-5) })
    const otra = tarea({ id: 'o', ejecutaPor: 'luis', responsables: ['ana', 'luis'], pasos: p(true, false) })
    const s = siguienteAccion([vencida, otra], 'ana', AHORA)
    expect(s.tipo).toBe('esperar')
    expect(s.detalle).toMatch(/Tus 2 tareas dependen/)
    expect(s.tarea).toBeUndefined()
  })
  it('H-36.c sin nada abierto, está al día', () => {
    const hecha = tarea({ completadaPor: 'ana', pasos: p(true, true) })
    expect(siguienteAccion([hecha], 'ana', AHORA).titulo).toBe('Estás al día')
  })
  it('ignora las eliminadas', () => {
    expect(siguienteAccion([tarea({ eliminada: true })], 'ana', AHORA).tipo).toBe('alDia')
  })
})

describe('resumenPorVencer (H-38)', () => {
  it('sin tareas por vencer no hay aviso', () => {
    expect(resumenPorVencer([tarea()], AHORA).cantidad).toBe(0)
  })
  it('con una, dice su nombre', () => {
    const r = resumenPorVencer([tarea({ titulo: 'Sillas', vence: en(20) })], AHORA)
    expect(r.cantidad).toBe(1)
    expect(r.texto).toMatch(/«Sillas» vence en menos de 1 hora \(faltan 20 min\)/)
  })
  it('H-38.a con varias, un solo texto que las resume y nombra la primera', () => {
    const r = resumenPorVencer([tarea({ id: 'a', titulo: 'B', vence: en(50) }), tarea({ id: 'b', titulo: 'A', vence: en(15) }), tarea({ id: 'c', vence: en(200) })], AHORA)
    expect(r.cantidad).toBe(2)
    expect(r.texto).toBe('2 tareas vencen en menos de 1 hora. La primera, en 15 min.')
  })
  it('no cuenta completadas ni vencidas (R19)', () => {
    const r = resumenPorVencer([tarea({ vence: en(10), completadaPor: 'ana' }), tarea({ id: 'v', vence: en(-1) })], AHORA)
    expect(r.cantidad).toBe(0)
  })
})

describe('atencionAdmin (H-39)', () => {
  it('H-39.a ordena vencidas, sin responsables, sin empezar y atrasadas, con qué hacer', () => {
    const items = atencionAdmin([
      tarea({ id: 'atr', vence: en(-3), ejecutaPor: 'ana', pasos: p(true, false) }),
      tarea({ id: 'sin', responsables: [] }),
      tarea({ id: 'ven', vence: en(-30) }),
      tarea({ id: 'emp', vence: en(20) }),
      tarea({ id: 'ok', vence: en(300) }),
      tarea({ id: 'curso', vence: en(20), ejecutaPor: 'ana', pasos: p(true, false) }),
    ], AHORA)
    expect(items.map((i) => i.tarea.id)).toEqual(['ven', 'sin', 'emp', 'atr'])
    expect(items[0].accion).toMatch(/Cámbiale la fecha/)
    expect(items[1].accion).toMatch(/Asígnala/)
    expect(items[2].motivo).toBe('Vence en 20 min y nadie la empezó')
  })
  it('H-61.a un aviso del staff sin ver va primero, con su texto; uno visto no cuenta', () => {
    const rep = (p: Record<string, unknown>) => ({ id: 'r', tareaId: 'a', autorId: 'ana', texto: 'Falta un cable', creado: '2026-12-14T10:00:00.000Z', vistoPor: null, vistoEn: null, ...p })
    const tareas = [tarea({ id: 'a', vence: en(300) }), tarea({ id: 'ven', vence: en(-30) }), tarea({ id: 'b', vence: en(300) })]
    const items = atencionAdmin(tareas, AHORA, [rep({}), rep({ id: 'r2', tareaId: 'b', vistoPor: 'admin', vistoEn: '2026-12-14T11:00:00.000Z' })], (id) => (id === 'ana' ? 'Ana' : ''))
    expect(items.map((i) => `${i.tarea.id}:${i.tipo}`)).toEqual(['a:problema', 'ven:vencida'])
    expect(items[0].motivo).toBe('Ana reportó un problema: «Falta un cable»')
    expect(items[0].accion).toMatch(/visto/)
  })
  it('una urgente sin responsables no pide atención: cualquiera la puede tomar (R24)', () => {
    expect(atencionAdmin([tarea({ responsables: [], urgente: true })], AHORA)).toEqual([])
  })
  it('H-39.c nada que atender da lista vacía; ignora completadas y eliminadas', () => {
    expect(atencionAdmin([tarea({ completadaPor: 'ana', vence: en(-10) }), tarea({ eliminada: true, responsables: [] })], AHORA)).toEqual([])
  })
  it('dentro de cada tipo, la que vence antes primero', () => {
    const items = atencionAdmin([tarea({ id: 'b', vence: en(-5) }), tarea({ id: 'a', vence: en(-50) })], AHORA)
    expect(items.map((i) => i.tarea.id)).toEqual(['a', 'b'])
  })
})

describe('indiceSiguientePaso (H-37.a)', () => {
  it('el primer paso sin marcar, o -1', () => {
    expect(indiceSiguientePaso(tarea({ pasos: p(true, false, false) }))).toBe(1)
    expect(indiceSiguientePaso(tarea({ pasos: p(true, true) }))).toBe(-1)
  })
})

describe('queHacerSi (H-37.c)', () => {
  it('explica qué hacer para cada motivo de bloqueo', () => {
    expect(queHacerSi(MOTIVO_VENCIDA)).toMatch(/administrador/)
    expect(queHacerSi(MOTIVO_ATRASADA_AJENA)).toMatch(/quien la empezó/)
    expect(queHacerSi(MOTIVO_SIN_CONEXION)).toMatch(/internet/)
    expect(queHacerSi('')).toBe('')
  })
  it('cubre los motivos reales de puedeMarcar', () => {
    const otra = tarea({ id: 'o', ejecutaPor: 'ana', pasos: p(true, false) })
    const esta = tarea({ id: 'e' })
    expect(queHacerSi(puedeMarcar(esta, [otra, esta], 'ana', AHORA).motivo)).toMatch(/una tarea en ejecución/)
    const ajena = tarea({ ejecutaPor: 'luis', responsables: ['ana', 'luis'], pasos: p(true, false) })
    expect(queHacerSi(puedeMarcar(ajena, [ajena], 'ana', AHORA).motivo)).toMatch(/llámala/)
  })
})

describe('casos borde de la revisión adversarial', () => {
  const atrasadaCompleta = () => tarea({ id: 'a', vence: en(-5), ejecutaPor: 'ana', pasos: p(true, true) })
  it('una atrasada propia con todo marcado propone finalizar, no «te faltan 0 pasos»', () => {
    const s = siguienteAccion([atrasadaCompleta()], 'ana', AHORA)
    expect(s.tipo).toBe('finalizar')
    expect(s.detalle).not.toMatch(/0 pasos/)
  })
  it('no propone terminar una atrasada que un administrador está editando', () => {
    const t = tarea({ vence: en(-5), ejecutaPor: 'ana', pasos: p(true, false), enEdicionPor: 'adm' })
    expect(siguienteAccion([t], 'ana', AHORA).tipo).toBe('esperar')
  })
  it('una urgente ajena en ejecución o vencida no le impide estar al día (R24)', () => {
    const urgenteDeLuis = tarea({ id: 'u', responsables: [], urgente: true, ejecutaPor: 'luis', pasos: p(true, false) })
    const urgenteVencida = tarea({ id: 'v', responsables: [], urgente: true, vence: en(-5) })
    expect(siguienteAccion([urgenteDeLuis, urgenteVencida], 'ana', AHORA).tipo).toBe('alDia')
  })
  it('una reasignada con pasos marcados (S-22) dice cuántos faltan y «Seguir»', () => {
    const s = siguienteAccion([tarea({ pasos: p(true, false, false) })], 'ana', AHORA)
    expect(s.detalle).toMatch(/faltan 2 de 3 pasos/)
    expect(s.boton).toBe('Seguir')
  })
  it('atención: urgente sin responsables por vencer dice que nadie la tomó; con pasos, que está detenida', () => {
    const items = atencionAdmin([
      tarea({ id: 'u', responsables: [], urgente: true, vence: en(20) }),
      tarea({ id: 'd', vence: en(30), pasos: p(true, false) }),
    ], AHORA)
    expect(items[0].motivo).toBe('Vence en 20 min y nadie la tomó')
    expect(items[0].accion).toMatch(/Asígnala/)
    expect(items[1].motivo).toBe('Vence en 30 min y está detenida')
  })
  it('B1: con otra en ejecución, una atrasada propia completa muestra el botón de finalizar y lo explica (N-17, S-27)', () => {
    const atr = atrasadaCompleta()
    const otra = tarea({ id: 'b', ejecutaPor: 'ana', pasos: p(true, false) })
    const motivo = puedeMarcar(atr, [atr, otra], 'ana', AHORA).motivo
    expect(motivo).toMatch(/Termina primero/)
    expect(mostrarFinalizar(atr, [atr, otra], 'ana', AHORA, true)).toBe(true)
    expect(queHacerSi(motivo, true)).toMatch(/puedes finalizarla/)
  })
  it('no muestra finalizar si no puede hacer nada con la tarea, salvo sin conexión', () => {
    const vencida = tarea({ vence: en(-5) })
    expect(mostrarFinalizar(vencida, [vencida], 'ana', AHORA, true)).toBe(false)
    expect(mostrarFinalizar(vencida, [vencida], 'ana', AHORA, false)).toBe(true)
    const libre = tarea()
    expect(mostrarFinalizar(libre, [libre], 'ana', AHORA, true)).toBe(true)
    expect(mostrarFinalizar(tarea({ completadaPor: 'ana', pasos: p(true, true) }), [], 'ana', AHORA, true)).toBe(false)
  })
})

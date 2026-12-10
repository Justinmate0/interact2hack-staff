// Preferencias de este dispositivo (no van a la base de datos).
// Spec 11, H-40.a: si ya se vio la guía de primera vez de cada perfil.
const clave = (perfil: 'admin' | 'staff') => `i2h-guia-${perfil}`

export function guiaVista(perfil: 'admin' | 'staff'): boolean {
  try { return localStorage.getItem(clave(perfil)) === '1' } catch { return true } // sin almacenamiento, no insistir
}

export function marcarGuiaVista(perfil: 'admin' | 'staff'): void {
  try { localStorage.setItem(clave(perfil), '1') } catch { /* ignorar */ }
}

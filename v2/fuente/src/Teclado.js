import './teclado.css'

// Safari mueve la ventana visible al editar aunque la página siga en su sitio.
// Mantener la cabecera en el borde visible incluso mientras se cierra el teclado.
export function adaptarTeclado(marcoFijo = false) {
  const vv = window.visualViewport
  if (!vv) return
  const raiz = document.documentElement
  const selector = 'textarea,input:not([type]),input:is([type=text],[type=search],[type=email],[type=url],[type=tel],[type=password],[type=number]),[contenteditable=true]'
  let cuadro = 0, revisar = false, sesion = false, altoAnterior = 0
  let cuaderno = false, reposo = 0, anchoBase = innerWidth, altoBase = innerHeight
  const escribe = campo => campo?.matches?.(selector) && !campo.readOnly
  function quitar() {
    clearTimeout(reposo)
    raiz.removeAttribute('data-teclado-cuaderno')
    if (!raiz.hasAttribute('data-em-teclado')) return
    delete raiz.dataset.emTeclado
    if (marcoFijo) delete raiz.dataset.teclado
    for (const nombre of ['--em-desfase','--em-visible','--em-inferior','--em-barra'])
      raiz.style.removeProperty(nombre)
  }
  function descubrirCampo(campo, dialogo, alto, y, barra) {
    const area = campo.closest('.modal-content') || (marcoFijo ? campo.closest('main') : null)
    const limite = area?.getBoundingClientRect()
    const arriba = limite ? limite.top : y + barra
    const abajo = limite ? limite.bottom : y + alto
    const r = campo.getBoundingClientRect()
    const margen = Math.max(0, Math.min(10, (abajo - arriba - r.height) / 2))
    const cambio = r.top < arriba + margen ? r.top - arriba - margen :
      Math.max(0, r.bottom - abajo + margen)
    // El desplazamiento interior de una hoja no afecta al documento.
    if (area) area.scrollTop += cambio
    else if (cambio && !dialogo) window.scrollBy(0, cambio)
  }
  function ajustar() {
    cuadro = 0
    const campo = document.activeElement
    const editando = escribe(campo)
    if (editando) {
      sesion = true
      cuaderno = !!campo.closest('[data-edicion-cuaderno]')
    }
    if (anchoBase !== innerWidth) {
      // La altura previa al giro no sirve para distinguir la apertura del teclado.
      anchoBase = innerWidth
      altoBase = innerHeight
    }
    const alto = vv.height
    const y = Math.max(0, vv.offsetTop)
    const recorte = Math.max(0, window.innerHeight - alto)
    const tecladoCuaderno = cuaderno && Math.max(recorte, altoBase - alto) >= 80
    const obstruido = y >= 0.5 || (cuaderno ? tecladoCuaderno : recorte >= 1)
    if (!sesion || !alto || Math.abs(vv.scale - 1) > 0.01 || !obstruido) {
      quitar()
      if (!editando) {
        sesion = false
        cuaderno = false
      }
      altoAnterior = 0
      revisar = false
      return
    }
    const dialogo = campo?.closest('dialog[open]') || document.querySelector('dialog[open]')
    const cabecera = document.querySelector('header')
    const barra = cabecera?.offsetHeight || 0
    raiz.dataset.emTeclado = marcoFijo ? 'marco' : dialogo ? 'dialogo' : cuaderno ? 'cuaderno' : 'pagina'
    raiz.toggleAttribute('data-teclado-cuaderno', tecladoCuaderno)
    if (marcoFijo) raiz.dataset.teclado = 'si'
    raiz.style.setProperty('--em-desfase', y + 'px')
    raiz.style.setProperty('--em-visible', alto + 'px')
    raiz.style.setProperty('--em-inferior', Math.max(0, recorte - y) + 'px')
    raiz.style.setProperty('--em-barra', barra + 'px')

    if (cuaderno) {
      clearTimeout(reposo)
      if (editando) {
        // Esperar al último movimiento del teclado antes de corregir el campo.
        // Alterar el flujo o el scroll durante cada cambio hace oscilar el foco en iOS.
        reposo = setTimeout(() => {
          if (document.activeElement === campo && raiz.hasAttribute('data-teclado-cuaderno')) {
            descubrirCampo(campo, dialogo, vv.height, Math.max(0, vv.offsetTop), barra)
          }
        }, 140)
      }
    } else if (editando && (revisar || !altoAnterior || alto < altoAnterior)) {
      descubrirCampo(campo, dialogo, alto, y, barra)
    }
    revisar = false
    altoAnterior = alto
  }
  function pedir(e) {
    if (!sesion) {
      altoBase = innerHeight
      anchoBase = innerWidth
    }
    if (e.type === 'focusin' && escribe(e.target)) sesion = true
    if (!sesion && !escribe(document.activeElement)) return
    if (e.type !== 'scroll' && e.type !== 'focusout') revisar = true
    if (!cuadro) cuadro = requestAnimationFrame(ajustar)
  }
  for (const tipo of ['resize','scroll']) vv.addEventListener(tipo, pedir, { passive:true })
  for (const tipo of ['focusin','focusout','visibilitychange']) document.addEventListener(tipo, pedir)
  for (const tipo of ['pageshow','resize','orientationchange']) window.addEventListener(tipo, pedir, { passive:true })
}

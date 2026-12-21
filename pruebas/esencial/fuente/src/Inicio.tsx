import { useState, useEffect } from 'react'
import { capitulo, idVerso, versiculos, type Libro, type Capitulo } from './datos'
import { Ico } from './comun'
import { usePortada } from './portada'
import { destinoCita, referenciaBreve } from './itinerarios'
import { link } from './rutas'
import { preparar } from './Lector'
import { igual, type Ultimo, type Ajustes, type Marca, type Punto } from './archivo'

export const nombreLibro = (libro: Libro) =>
  ['Mt','Mc','Lc','Jn'].includes(libro.a) ? 'San ' + libro.n : libro.n

function Acceso({ icono, titulo, detalle, ruta }:
  { icono:string; titulo:string; detalle:string; ruta:string }) {
  return <a className="acceso" href={ruta}>
    <Ico n={icono}/><span><strong>{titulo}</strong><small>{detalle}</small></span><Ico n="der"/>
  </a>
}

type Props = {
  libros:Libro[]; aj:Ajustes; ultimo:Ultimo|null; marcas:Marca[]
  alternar:(p:Punto)=>void; escuchar:(ruta:string, textos:string[], indice:number)=>void
}

export function Inicio({libros,aj,ultimo,marcas,alternar,escuchar}:Props) {
  const {hoy,dibujo}=usePortada(aj.portada)
  const sugerencia=destinoCita(dibujo.cita)
  const {b,c}=ultimo ?? sugerencia
  const v=ultimo ? ultimo.v : sugerencia.ver
  const ruta=link({b,c,ver:v,continuar:!!ultimo})
  const [leido,poner]=useState<{b:number;c:number;cap:Capitulo}|null>(null)
  const [error,fallo]=useState(false)
  useEffect(()=>{
    let vivo=true
    fallo(false)
    capitulo(b,c).then(cap=>{if(vivo)poner({b,c,cap})},()=>{if(vivo)fallo(true)})
    return ()=>{vivo=false}
  },[b,c])
  const cap=leido && igual(leido,{b,c}) ? leido.cap : null
  const versos=cap ? versiculos(cap) : []
  const verso=versos.find(x=>idVerso(x[1])===v) ?? versos[0]
  const guardada=marcas.some(x=>igual(x,{b,c}))
  const texto=verso?.[2] || ''
  const extracto=texto.length>93 ? texto.slice(0,93).replace(/\s+\S*$/,'')+'…' : texto
  function iniciar(){
    if(!cap)return
    const {locucion}=preparar(cap)
    const n=v ? locucion.findIndex(x=>x.id===v) : 0
    escuchar(ruta,locucion.map(x=>x.texto),Math.max(0,n))
  }
  return <div className="inicio-esencial">
    <section className="lectura-portada">
      <div className="rotulo-lectura">{ultimo ? 'Última lectura' : 'Lectura sugerida'}</div>
      <div className="titulo-lectura">
        <h1>{nombreLibro(libros[b])}</h1>
        <button className="marcar-inicio" onClick={()=>alternar({b,c})} aria-pressed={guardada}
          aria-label={guardada?'Quitar capítulo de Guardados':'Guardar capítulo'}><Ico n="marca" lleno={guardada}/></button>
      </div>
      <div className="referencia-lectura">{!c?'Prólogo':(libros[b].a==='Sal'?'Salmo ':'Capítulo ')+c}
        {v && ', versículo '+v}</div>
      <p>{error?'Abre el capítulo para volver a intentar la lectura.':extracto}</p>
      <div className="continuar">
        <a href={ruta}><Ico n="libro"/>{ultimo?'Continuar leyendo':'Empezar a leer'}<Ico n="flecha"/></a>
        <button disabled={!cap} aria-label="Escuchar la lectura" onClick={iniciar}><Ico n="auriculares"/></button>
      </div>
    </section>
    <div className="titulo-explorar"><h2>Explorar</h2><a href="#/libros">Todos los libros</a></div>
    <Acceso icono="tomo" titulo="Antiguo Testamento" detalle={libros.filter(l=>l.te==='AT').length+' libros'} ruta="#/libros/AT"/>
    <Acceso icono="libro" titulo="Nuevo Testamento" detalle={libros.filter(l=>l.te==='NT').length+' libros'} ruta="#/libros/NT"/>
    <Acceso icono="marca" titulo="Guardados" detalle="Tus pasajes y marcadores" ruta="#/guardados"/>
    <div className="titulo-explorar"><h2>Para hoy</h2></div>
    {hoy && <a className="verso-hoy" href={link({b:hoy.b,c:hoy.c,ver:String(hoy.v)})}>
      <strong>Palabra de hoy</strong><span>{hoy.texto}</span><small>{hoy.ref}</small></a>}
    <Acceso icono="sol" titulo={dibujo.texto} detalle={referenciaBreve(dibujo.cita)} ruta={'#/escena/'+dibujo.id}/>
    <Acceso icono="corazon" titulo="Jesús me habla" detalle="Pasajes por temas" ruta="#/jesus"/>
    <Acceso icono="paralelo" titulo="Evangelios en paralelo" detalle="Un relato, varios evangelistas" ruta="#/paralelos"/>
  </div>
}

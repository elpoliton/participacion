(function(){
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const MESES = ["ene","feb","mar","abr","may","jun","jul","ago","set","oct","nov","dic"];
  const fecha = f => { if(!f) return ""; const [a,m,d] = f.split("-").map(Number); return `${d} ${MESES[m-1]} ${a}`; };
  const hoy = new Date(); hoy.setHours(0,0,0,0);
  const dias = f => f ? Math.round((new Date(f+"T00:00:00") - hoy)/864e5) : null;
  const cat = id => (window.CATEGORIAS||{})[id] || {nombre:id, icono:"•", color:"#555"};
  window.POLITON = {esc, fecha, dias, cat, alertas: []};

  // Modo día / noche
  const raiz = document.documentElement, btnTema = $("#tema");
  const oscuroSistema = () => window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
  const temaActual = () => raiz.getAttribute("data-theme") || (oscuroSistema() ? "dark" : "light");
  const pintarBoton = () => { btnTema.textContent = temaActual()==="dark" ? "☀️ Día" : "🌙 Noche"; };
  btnTema.onclick = () => { const n = temaActual()==="dark" ? "light" : "dark"; raiz.setAttribute("data-theme", n); try{localStorage.setItem("tema", n);}catch(e){} pintarBoton(); };
  pintarBoton();

  let todas = [], filtro = "";

  function tarjeta(a){
    const c = cat(a.categoria);
    const rel = (a.relacionados||[]).filter(r=>r.enlace).map(r=>`<li><a href="${esc(r.enlace)}" target="_blank" rel="noopener">${esc(r.titulo)}</a> · ${esc(r.fuente)}</li>`).join("");
    const meta = [a.entidad, a.lugar, a.fecha_clave ? `${a.fecha_clave_texto||"Fecha clave"}: ${fecha(a.fecha_clave)}` : "", a.hora, a.modalidad].filter(Boolean).map(esc).join(" · ");
    return `<article class="card${a.destacado?" dest":""}" id="a-${esc(a.id)}">
      <div class="cat" style="color:${c.color}"><span>${c.icono} ${esc(c.nombre)}</span><span class="pill">${esc((window.TIPOS||{})[a.tipo]||a.tipo)}</span>${a.actualizado?`<span class="pill">Actualizado ${fecha(a.actualizado)}</span>`:""}</div>
      <h3>${esc(a.titulo)}</h3>
      <div class="meta">${meta}</div>
      <p>${esc(a.resumen)}</p>
      ${a.como_participar?`<div class="participa"><strong>Cómo participar</strong>${esc(a.como_participar)}</div>`:""}
      ${a.dirigido_a?`<div class="meta">Dirigido a: ${esc(a.dirigido_a)}</div>`:""}
      ${rel?`<div class="meta">También informan:</div><ul class="rel">${rel}</ul>`:""}
      <a class="fuente" href="${esc(a.enlace)}" target="_blank" rel="noopener">Ver fuente: ${esc(a.fuente)}${a.norma?` · ${esc(a.norma)}`:""} →</a>
    </article>`;
  }

  function orden(a,b){
    if(a.destacado!==b.destacado) return a.destacado?-1:1;
    const da=dias(a.fecha_clave), db=dias(b.fecha_clave);
    const fa = da!==null && da>=0, fb = db!==null && db>=0;
    if(fa!==fb) return fa?-1:1;
    if(fa&&fb) return da-db;
    return (b.actualizado||b.agregado||"").localeCompare(a.actualizado||a.agregado||"");
  }

  function pintar(){
    const alertas = todas.filter(a=>a.tipo!=="noticia" && (!filtro || a.categoria===filtro)).sort(orden);
    $("#alertas").innerHTML = alertas.map(tarjeta).join("") || `<p class="vacio">No hay alertas en esta categoría.</p>`;
    const noticias = todas.filter(a=>a.tipo==="noticia" && (!filtro || a.categoria===filtro)).sort((a,b)=>(b.actualizado||b.agregado).localeCompare(a.actualizado||a.agregado));
    $("#noticias").innerHTML = noticias.map(tarjeta).join("") || `<p class="vacio">Sin noticias por ahora.</p>`;
  }

  function filtros(){
    const usadas = [...new Set(todas.map(a=>a.categoria))];
    const btn = (id,txt) => `<button type="button" data-cat="${esc(id)}" aria-pressed="${filtro===id}">${txt}</button>`;
    $("#filtros").innerHTML = btn("","Todas") + usadas.map(id=>btn(id, `${cat(id).icono} ${esc(cat(id).nombre)}`)).join("");
    $("#filtros").querySelectorAll("button").forEach(b=>b.onclick=()=>{filtro=b.dataset.cat; filtros(); pintar();});
  }

  const cargar = url => fetch(url,{cache:"no-store"}).then(r=>{ if(!r.ok) throw new Error(url); return r.json(); });

  cargar("datos/alertas.json").then(datos=>{
    todas = datos; window.POLITON.alertas = datos;
    const semana = todas.filter(a=>{const d=dias(a.fecha_clave); return d!==null && d>=0 && d<=7 && a.como_participar;}).sort((a,b)=>a.fecha_clave.localeCompare(b.fecha_clave)).slice(0,5);
    $("#semana").innerHTML = semana.map(a=>`<div class="accion"><b>${fecha(a.fecha_clave)}</b><span>${esc(a.como_participar)} <a href="#a-${esc(a.id)}">(${esc(a.titulo)})</a></span></div>`).join("") || `<p class="vacio">No hay plazos en los próximos 7 días. Revisa la agenda y las alertas.</p>`;
    const eventos = todas.filter(a=>a.tipo==="evento" && dias(a.fecha_clave)!==null && dias(a.fecha_clave)>=0).sort((a,b)=>a.fecha_clave.localeCompare(b.fecha_clave));
    $("#agenda").innerHTML = eventos.map(a=>`<tr><td>${fecha(a.fecha_clave)}${a.hora?`<br>${esc(a.hora)}`:""}</td><td><a href="#a-${esc(a.id)}">${esc(a.titulo)}</a></td><td>${esc(a.lugar)}${a.modalidad?` · ${esc(a.modalidad)}`:""}</td><td>${esc(a.dirigido_a||"Público en general")}</td></tr>`).join("") || `<tr><td colspan="4" class="vacio">No hay eventos próximos registrados.</td></tr>`;
    filtros(); pintar();
    document.dispatchEvent(new Event("alertas-listas"));
  }).catch(()=>{ $("#alertas").innerHTML = `<p class="vacio">No se pudieron cargar las alertas.</p>`; });

  // Boletín diario (texto con formato simple: ### títulos, #### subtítulos, **negrita**, [texto](url), listas con "- ")
  function md(txt){
    const linea = s => esc(s).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
    let html = "", enLista = false;
    for(const l of String(txt).split("\n")){
      const t = l.trim();
      if(t.startsWith("- ")){ if(!enLista){html+="<ul>"; enLista=true;} html+=`<li>${linea(t.slice(2))}</li>`; continue; }
      if(enLista){ html+="</ul>"; enLista=false; }
      if(!t) continue;
      if(t.startsWith("#### ")) html+=`<h4>${linea(t.slice(5))}</h4>`;
      else if(t.startsWith("### ")) html+=`<h3>${linea(t.slice(4))}</h3>`;
      else html+=`<p>${linea(t)}</p>`;
    }
    if(enLista) html+="</ul>";
    return html;
  }
  cargar("datos/boletines.json").then(lista=>{
    lista.sort((a,b)=>b.fecha.localeCompare(a.fecha));
    const sel = $("#boletin-fecha");
    sel.innerHTML = lista.map(b=>`<option value="${esc(b.fecha)}">${fecha(b.fecha)} — ${esc(b.titulo)}</option>`).join("");
    const ver = f => { const b = lista.find(x=>x.fecha===f); $("#boletin").innerHTML = b ? md(b.contenido) : `<p class="vacio">Sin boletín.</p>`; };
    sel.onchange = () => ver(sel.value);
    if(lista.length) ver(lista[0].fecha); else $("#boletin").innerHTML = `<p class="vacio">Aún no hay boletines publicados.</p>`;
  }).catch(()=>{ $("#boletin").innerHTML = `<p class="vacio">Aún no hay boletines publicados.</p>`; });

  // Tareas programadas
  cargar("datos/tareas.json").then(t=>{
    $("#tareas").innerHTML = (t.tareas||[]).map(x=>`<div class="tarea"><b>${esc(x.nombre)}</b>${esc(x.descripcion)}<div class="meta" style="margin-top:6px">${esc(x.horario)}${x.ultima_actualizacion?` · Última actualización: ${fecha(x.ultima_actualizacion)}`:""}</div>${x.fuentes?`<div class="meta">Fuentes: ${esc(x.fuentes.join(", "))}</div>`:""}</div>`).join("");
  }).catch(()=>{});

  // Suscripción por correo
  const form = $("#form-suscribir"), msg = $("#suscribir-msg");
  // Región → provincia → distrito (ubigeo INEI, assets/ubigeo.json)
  const selR = $("#region"), selP = $("#provincia"), selD = $("#distrito");
  const opciones = (sel, lista, rotulo) => { sel.innerHTML = `<option value="">${rotulo}</option>` + lista.map(x=>`<option>${esc(x)}</option>`).join(""); sel.disabled = !lista.length; };
  let UBIGEO = {};
  cargar("assets/ubigeo.json").then(u=>{ UBIGEO = u; opciones(selR, Object.keys(u), "Región"); }).catch(()=>{});
  selR.onchange = () => { opciones(selP, selR.value ? Object.keys(UBIGEO[selR.value]||{}) : [], "Provincia"); opciones(selD, [], "Distrito"); };
  selP.onchange = () => { opciones(selD, selP.value ? ((UBIGEO[selR.value]||{})[selP.value]||[]) : [], "Distrito"); };
  form.onsubmit = e => {
    e.preventDefault();
    const email = form.email.value.trim();
    msg.className = "msg";
    if(!form.nombre.value.trim()){ msg.textContent = "Escribe tu nombre."; msg.classList.add("mal"); return; }
    if(!selR.value || !selP.value || !selD.value){ msg.textContent = "Elige tu región, provincia y distrito."; msg.classList.add("mal"); return; }
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){ msg.textContent = "Escribe un correo válido."; msg.classList.add("mal"); return; }
    if(!form.acepto.checked){ msg.textContent = "Marca la casilla para aceptar el uso de tu correo."; msg.classList.add("mal"); return; }
    msg.textContent = "Enviando…";
    const datos = new FormData(form);
    fetch("suscribir.php",{method:"POST",body:datos}).then(r=>r.json()).then(r=>{
      msg.textContent = r.mensaje || (r.ok ? "¡Listo! Ya estás suscrito." : "No se pudo registrar tu correo.");
      msg.classList.add(r.ok ? "bien" : "mal");
      if(r.ok){ form.reset(); opciones(selP, [], "Provincia"); opciones(selD, [], "Distrito"); }
    }).catch(()=>{ msg.textContent = "No se pudo conectar. Inténtalo de nuevo más tarde."; msg.classList.add("mal"); });
  };
})();

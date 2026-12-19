// Asistente sin IA: responde con reglas (palabras clave) y busca en las alertas publicadas.
(function(){
  const $ = s => document.querySelector(s);
  const P = () => window.POLITON || {};
  const esc = s => (P().esc || String)(s);
  const quitarTildes = s => String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");

  const FAQ = [
    { claves:["local de votacion","donde voto","mi local","miembro de mesa","consulta tu local"],
      resp:'Consulta tu local de votación y si eres miembro de mesa en la web de la ONPE: <a href="https://consultaelectoral.onpe.gob.pe" target="_blank" rel="noopener">consultaelectoral.onpe.gob.pe</a>. Necesitas tu número de DNI.' },
    { claves:["multa","no vote","omision","no fui a votar"],
      resp:'Si no votaste, puedes consultar y pagar tu multa electoral en la web del JNE: <a href="https://multas.jne.gob.pe" target="_blank" rel="noopener">multas.jne.gob.pe</a>. También puedes pedir dispensa si tuviste un motivo justificado.' },
    { claves:["resultado","quien gano","conteo","actas"],
      resp:'Los resultados oficiales están en la plataforma de la ONPE: <a href="https://resultadoelectoral.onpe.gob.pe" target="_blank" rel="noopener">resultadoelectoral.onpe.gob.pe</a>. La proclamación la hacen los Jurados Electorales Especiales (JEE) y el JNE.' },
    { claves:["presupuesto participativo","agente participante"],
      resp:'En el presupuesto participativo los vecinos proponen y priorizan obras con su municipalidad. Para participar, inscríbete como agente participante cuando tu municipalidad abra la convocatoria. Mira las alertas de la categoría «Presupuesto participativo» y el <a href="presupuesto-participativo/">mapa del presupuesto participativo en Lima</a>.' , cat:"presupuesto"},
    { claves:["asamblea ciudadana","sorteo","deliberativ","panel ciudadano"],
      resp:'Una asamblea ciudadana reúne a vecinos elegidos por sorteo que aprenden, deliberan y entregan recomendaciones a sus autoridades. Mira qué son y cómo podrían llegar a Lima en <a href="asambleas-ciudadanas/">Asambleas ciudadanas</a>.' },
    { claves:["rendicion de cuentas","audiencia publica","audiencia"],
      resp:'En las audiencias de rendición de cuentas el alcalde o gobernador informa qué hizo y los vecinos pueden preguntar. Suelen pedir inscripción previa y DNI. Revisa las alertas de «Rendición de cuentas y audiencias».', cat:"rendicion"},
    { claves:["ccl","ccr","consejo de coordinacion","sociedad civil"],
      resp:'El Consejo de Coordinación Local (CCL) y el Regional (CCR) reúnen a autoridades y representantes de la sociedad civil para concertar planes y presupuesto. Las organizaciones pueden inscribirse para elegir a sus representantes.', cat:"concertacion"},
    { claves:["revocatoria","referendum","iniciativa","firmas","kit electoral"],
      resp:'La revocatoria, el referéndum y las iniciativas ciudadanas son derechos de control y participación. Requieren comprar un kit electoral en la ONPE y reunir firmas. Revisa la categoría «Iniciativas, revocatorias, referéndum y derechos políticos».', cat:"derechos"},
    { claves:["comentario","prepublicacion","proyecto de norma","opinar"],
      resp:'Algunas entidades publican proyectos de normas para recibir comentarios ciudadanos. Cada alerta de «Normas abiertas a comentarios» indica el correo o canal y la fecha límite.', cat:"prepublicacion"},
    { claves:["suscrib","correo","boletin","newsletter","avisos"],
      resp:'Puedes recibir las alertas en tu correo: <a href="#suscribete-h">ve a la sección «Recibe las alertas en tu correo»</a>, escribe tu correo y acepta el uso.' },
    { claves:["quien hace","politon","quienes son","contacto"],
      resp:'Esta web la elabora POLITON — Fortaleciendo la Democracia, con información de fuentes oficiales (El Peruano, JNE, ONPE, RENIEC, Poder Judicial). Se actualiza cada mañana.' },
    { claves:["hola","buenas","buenos dias","buenas tardes"],
      resp:'¡Hola! Pregúntame por plazos de esta semana, eventos, tu local de votación o escribe una región o tema (p. ej. «Arequipa», «universidades»).' }
  ];

  const SUGERENCIAS = ["¿Qué puedo hacer esta semana?","Próximos eventos","¿Dónde voto?","Resultados electorales","Suscribirme"];

  const log = $("#bot-log"), panel = $("#bot"), btn = $("#bot-btn");
  function decir(html, quien){ const d=document.createElement("div"); d.className="b-msg "+(quien==="yo"?"yo":"bot-m"); d.innerHTML=html; log.appendChild(d); log.scrollTop=log.scrollHeight; }
  function lista(alertas){ return alertas.map(a=>`• <a href="#a-${esc(a.id)}">${esc(a.titulo)}</a>${a.fecha_clave?` (${P().fecha(a.fecha_clave)})`:""}`).join("<br>"); }

  function responder(texto){
    const q = quitarTildes(texto), alertas = P().alertas || [], dias = P().dias || (()=>null);
    if(/semana|que puedo hacer|plazo|urgente/.test(q)){
      const s = alertas.filter(a=>{const d=dias(a.fecha_clave); return d!==null&&d>=0&&d<=7;}).sort((a,b)=>a.fecha_clave.localeCompare(b.fecha_clave));
      return s.length ? "Esto tiene plazo en los próximos 7 días:<br>"+lista(s) : "No hay plazos en los próximos 7 días. Revisa la <a href=\"#agenda-h\">agenda</a> y las alertas.";
    }
    if(/evento|agenda|taller|conferencia|foro/.test(q)){
      const e = alertas.filter(a=>a.tipo==="evento"&&dias(a.fecha_clave)!==null&&dias(a.fecha_clave)>=0).sort((a,b)=>a.fecha_clave.localeCompare(b.fecha_clave));
      return e.length ? "Próximos eventos:<br>"+lista(e) : "No hay eventos próximos registrados por ahora.";
    }
    if(/noticia/.test(q)){
      const n = alertas.filter(a=>a.tipo==="noticia");
      return n.length ? "Noticias recientes:<br>"+lista(n) : "No hay noticias por ahora.";
    }
    for(const f of FAQ){ if(f.claves.some(k=>q.includes(k))){
      let r = f.resp;
      if(f.cat){ const rel = alertas.filter(a=>a.categoria===f.cat).slice(0,3); if(rel.length) r += "<br><br>Alertas relacionadas:<br>"+lista(rel); }
      return r;
    }}
    // Búsqueda por palabras en las alertas
    const palabras = q.split(/\W+/).filter(w=>w.length>3);
    if(palabras.length){
      const puntuadas = alertas.map(a=>{ const t = quitarTildes([a.titulo,a.resumen,a.lugar,a.departamento,a.entidad,(a.etiquetas||[]).join(" "),a.categoria].join(" ")); return {a, p: palabras.filter(w=>t.includes(w)).length}; }).filter(x=>x.p>0).sort((x,y)=>y.p-x.p).slice(0,4);
      if(puntuadas.length) return "Encontré estas alertas:<br>"+lista(puntuadas.map(x=>x.a));
    }
    return 'No encontré una respuesta para eso. Prueba con una región (p. ej. «Pasco»), un tema («universidades», «presupuesto participativo») o toca una de las sugerencias. También puedes revisar el <a href="#boletin-h">boletín del día</a>.';
  }

  function enviar(texto){ if(!texto.trim()) return; decir(esc(texto),"yo"); setTimeout(()=>decir(responder(texto)),150); }

  $("#bot-sug").innerHTML = SUGERENCIAS.map(s=>`<button type="button">${s}</button>`).join("");
  $("#bot-sug").querySelectorAll("button").forEach(b=>b.onclick=()=>enviar(b.textContent));
  $("#bot-form").onsubmit = e => { e.preventDefault(); const i=$("#bot-in"); enviar(i.value); i.value=""; };
  const abrir = v => { panel.classList.toggle("abierto", v); btn.setAttribute("aria-expanded", v); if(v) $("#bot-in").focus(); };
  btn.onclick = () => abrir(!panel.classList.contains("abierto"));
  $("#bot-cerrar").onclick = () => abrir(false);
  decir("¡Hola! Soy el asistente de POLITON (respuestas automáticas, sin inteligencia artificial). ¿Qué quieres saber sobre elecciones o participación ciudadana?");
})();

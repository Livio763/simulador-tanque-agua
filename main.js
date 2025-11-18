// @ts-nocheck
// Deshabilitar verificación TypeScript/JSX para este archivo (contiene strings HTML multilinea)

// Mensaje inicial sobre el modelo (útil para explicar después)
console.info('Modelo diferencial usado: dV/dt = Qin - k * V');

// Evitar carga doble del script: si ya fue cargado abortamos la segunda ejecución completa
if (window.__tankSimLoaded) {
  console.warn('main.js ya fue cargado anteriormente en esta página. Segunda carga ignorada para evitar duplicados.');
} else {
  window.__tankSimLoaded = true;

  // Estado de la simulación
  let running = false;
  let t = 0;
  let intervalId = null;
  const dt_sim = 0.05; // paso de simulación en horas (reducido para simulación más lenta)
  const FRAME_DELAY = 100; // ms entre frames (para ralentizar la animación visual)
  let eulerV = null; // estado para el integrador de Euler (incremental)
  let chart = null; // posible gráfica embebida (no usada si solo hay ventana externa)
  let equilibriumReachedTime = null; // tiempo en que se alcanzó equilibrio
  let stableCount = 0; // contador para confirmar estabilidad
  let hadOverflow = false; // si en algún momento superó Vmax
  let hitEmpty = false;    // si en algún momento llegó a 0
  let currentScenario = { id: null, name: 'Personalizado' };

  // Gráfica externa y datasets
  let chartWindow = null;
  const MAX_POINTS = 2000;
  let datasetAnalytic = [];
  let datasetEuler = [];

  // --- Utilidades ---
  function getParams() {
    const Qin = parseFloat(QinSlider.value);
    const k = parseFloat(kSlider.value);
    const V0 = parseFloat(V0Slider.value);
    const Vmax = parseFloat(VmaxSlider.value);
    return { Qin, k, V0, Vmax };
  }

  function renderScenarioConclusion(html, show=true) {
    const box = document.getElementById('scenario-conclusion');
    if (!box) return;
    if (show) {
      box.style.display = 'block';
      box.innerHTML = html;
    } else {
      box.style.display = 'none';
      box.innerHTML = '';
    }
  }

  function computeAndRenderConclusion(finalReason) {
    const { Qin, k, V0, Vmax } = getParams();
    const hasK = Math.abs(k) >= 1e-12;
    const Veq = hasK ? (Qin / k) : Infinity;
    const lastA = datasetAnalytic.length ? datasetAnalytic[datasetAnalytic.length-1] : {x:0,y:V0};
    const t_final = lastA.x;
    const V_final = lastA.y;
    const dVdt_final = Qin - k * V_final;

    // Determinar diagnóstico principal
    let status = '';
    if (hadOverflow || V_final > Vmax) status = 'desbordamiento';
    else if (Math.abs(dVdt_final) < 0.05 && t_final > 5) status = 'equilibrio';
    else if (hitEmpty || V_final <= 0) status = 'tanque vacío';
    else if (finalReason === 'tiempo') status = 'tiempo máximo';
    else status = 'detenido';

    // Explicación técnica
    const lines = [];
    lines.push(`<strong>Escenario:</strong> ${currentScenario.name}`);
    lines.push(`<strong>Parámetros:</strong> Qin=${Qin.toFixed(1)} m³/h, k=${hasK?k.toFixed(3):'0'} h⁻¹, V0=${V0.toFixed(1)} m³, Vmax=${Vmax.toFixed(1)} m³.`);
    if (hasK) {
      lines.push(`<strong>Equilibrio teórico (Veq):</strong> Qin/k = ${Veq.toFixed(1)} m³.`);
    } else {
      lines.push('<strong>Equilibrio teórico (Veq):</strong> no definido (k≈0).');
    }
    lines.push(`<strong>Resultado:</strong> ${status} en t=${t_final.toFixed(2)} h, V=${V_final.toFixed(1)} m³.`);

    // Causas y recomendaciones
    if (hadOverflow || V_final > Vmax) {
      if (hasK && Veq > Vmax) {
        lines.push('Causa: Veq supera la capacidad del tanque (Veq > Vmax), por lo que el sistema tiende a un volumen por encima de su límite.');
        lines.push(`Criterio equivalente: Qin > k·Vmax (${Qin.toFixed(1)} > ${(k*Vmax).toFixed(1)}).`);
      } else if (!hasK && Qin > 0) {
        lines.push('Causa: con k≈0 el volumen crece casi linealmente (V = V0 + Qin·t), por lo que eventualmente se desborda.');
      } else {
        lines.push('Causa: acumulación transitoria que llevó el volumen por encima de Vmax.');
      }
      lines.push('Recomendación: reducir Qin, aumentar k (consumo), o incrementar Vmax.');
    } else if (status === 'equilibrio') {
      lines.push('Causa: el sistema estabilizó donde Qin = k·V, por lo que dV/dt ≈ 0.');
      if (hasK) {
        lines.push(`Interpretación: el volumen tiende a Veq=${Veq.toFixed(1)} m³; si V0 < Veq, el nivel sube; si V0 > Veq, baja.`);
      }
      lines.push('Recomendación: ajustar Qin o k si se desea otro punto de operación.');
    } else if (status === 'tanque vacío') {
      lines.push('Causa: la extracción supera la entrada efectiva, llevando el volumen a cero.');
      lines.push('Recomendación: aumentar Qin o reducir k, o establecer un volumen inicial mayor.');
    } else if (status === 'tiempo máximo') {
      lines.push('La simulación alcanzó el tiempo máximo establecido.');
      if (hasK) lines.push(`Tendencia: continúa acercándose a Veq=${Veq.toFixed(1)} m³.`);
    }

    const html = `
      <div style="font-weight:700; color:#1b5e20; margin-bottom:6px;">Conclusión del escenario</div>
      <ul style="margin-left:18px;">
        ${lines.map(li=>`<li>${li}</li>`).join('')}
      </ul>
    `;
    renderScenarioConclusion(html, true);
  }

  // Solución analítica de dV/dt = Qin - k V
  function V_exact(t, Qin, k, V0) {
    if (Math.abs(k) < 1e-12) {
      return V0 + Qin * t; // k≈0: crecimiento lineal
    }
    const Veq = Qin / k;
    return Veq + (V0 - Veq) * Math.exp(-k * t);
  }

  // Refrescar elementos estáticos cuando cambian sliders o al resetear
  function updateStaticDisplays() {
    const { Qin, k, V0, Vmax } = getParams();
    // Nivel de agua inicial
    const h = Math.max(0, Math.min(100, (V0 / Vmax) * 100));
    waterEl.style.height = `${h}%`;
    // Texto
    currentVolEl.textContent = V0.toFixed(1);
    timeDisplay.textContent = '0.0';
    overflowWarnEl.style.display = 'none';
    verificationText.textContent = `V(0) = ${V0.toFixed(1)} m³ ✔️`;
    // Veq
    if (Math.abs(k) < 1e-12) {
      VeqDisplay.textContent = '—';
    } else {
      VeqDisplay.textContent = (Qin / k).toFixed(1);
    }
  }


  // DOM elements
  const waterEl = document.getElementById('water');
  const tankEl = document.getElementById('tank-container');
  const currentVolEl = document.getElementById('current-volume');
  const overflowWarnEl = document.getElementById('overflow-warning');
  const timeDisplay = document.getElementById('time-display');
  const VeqDisplay = document.getElementById('Veq-display');
  const verificationText = document.getElementById('verification-text');

  // Inputs
  const QinSlider = document.getElementById('Qin');
  const kSlider = document.getElementById('k');
  const V0Slider = document.getElementById('V0');
  const VmaxSlider = document.getElementById('Vmax');

  // --- Escenarios prácticos ---
  // Definición de escenarios (puedes ajustar los valores según los problemas prácticos)
  const escenarios = {
    1: { // Sobrellenado bomba doméstica
      name: 'Sobrellenado bomba doméstica',
      Qin: 40, k: 0.15, V0: 10, Vmax: 100
    },
    2: { // Alto consumo industrial
      name: 'Alto consumo industrial',
      Qin: 20, k: 0.5, V0: 60, Vmax: 80
    },
    3: { // Tanque auxiliar insuficiente
      name: 'Tanque auxiliar insuficiente',
      Qin: 8, k: 0.18, V0: 5, Vmax: 30
    },
    4: { // Equilibrio regulado seguro
      name: 'Equilibrio regulado seguro',
      Qin: 5, k: 0.25, V0: 2, Vmax: 40
    }
  };

  // Asignar eventos a los botones de escenario
  document.querySelectorAll('.scenario-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const num = this.getAttribute('data-scenario');
      const esc = escenarios[num];
      if (!esc) return;
  currentScenario = { id: Number(num), name: esc.name || `Escenario ${num}` };
      // Actualizar sliders y displays
      QinSlider.value = esc.Qin;
      kSlider.value = esc.k;
      V0Slider.value = esc.V0;
      VmaxSlider.value = esc.Vmax;
      document.getElementById('Qin-value').textContent = esc.Qin;
      document.getElementById('k-value').textContent = esc.k;
      document.getElementById('V0-value').textContent = esc.V0;
      document.getElementById('Vmax-value').textContent = esc.Vmax;
      // Resetear simulación y actualizar displays
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      running = false;
      t = 0;
      equilibriumReachedTime = null;
      stableCount = 0;
      document.getElementById('play-btn').textContent = '▶️ Reproducir';
      updateStaticDisplays();
      resetChart();
      hadOverflow = false; hitEmpty = false; stableCount = 0; t = 0; eulerV = null;
      // Limpiar display de ecuaciones
      const eqDisplay = document.getElementById('equations-display');
      if (eqDisplay) {
        eqDisplay.innerHTML = '<div style="color:#888;">Las ecuaciones se mostrarán aquí cuando inicies la simulación.</div>';
      }
      // Ocultar conclusión previa
      renderScenarioConclusion('', false);
      // Limpiar ventana externa si está abierta
      if (chartWindow && !chartWindow.closed) {
        try {
          if (typeof chartWindow.updateChart === 'function') {
            chartWindow.updateChart({
              datasets: [[], []],
              options: { yMax: esc.Vmax * 1.05, xMax: 10 }
            });
          }
          if (typeof chartWindow.updateEquations === 'function') {
            const eqDiv = chartWindow.document.getElementById('eq-display');
            if (eqDiv) {
              eqDiv.innerHTML = '<div style="color:#999;">Esperando datos...</div>';
            }
          }
          const conclusionDiv = chartWindow.document.getElementById('conclusion');
          if (conclusionDiv) {
            conclusionDiv.style.display = 'none';
          }
        } catch (e) {
          console.warn('No se pudo limpiar ventana externa:', e);
        }
      }
      // Reset visual
      waterEl.style.height = `${(esc.V0 / esc.Vmax) * 100}%`;
      currentVolEl.textContent = esc.V0;
      timeDisplay.textContent = '0.0';
      overflowWarnEl.style.display = 'none';
      verificationText.textContent = `V(0) = ${esc.V0} m³ ✔️`;
      eulerV = null;
    });
  });

  // Mostrar valores iniciales
  document.getElementById('Qin-value').textContent = QinSlider.value;
  document.getElementById('k-value').textContent = kSlider.value;
  document.getElementById('V0-value').textContent = V0Slider.value;
  document.getElementById('Vmax-value').textContent = VmaxSlider.value;

  // Actualizar displays al mover sliders
  [QinSlider, kSlider, V0Slider, VmaxSlider].forEach(slider => {
    slider.addEventListener('input', () => {
      document.getElementById(slider.id + '-value').textContent = slider.value;
      if (!running) updateStaticDisplays();
    });
  });

  // Abrir / gestionar ventana externa de la gráfica
  function openChartWindow() {
    if (chartWindow && !chartWindow.closed) {
      chartWindow.focus();
      return;
    }
    chartWindow = window.open('chart.html', '_blank', 'width=1200,height=800');
    if (!chartWindow) {
      console.warn('Popup bloqueado, no se pudo abrir chart.html');
      return;
    }
    const startTime = Date.now();
    const maxWait = 8000;
    const poll = setInterval(() => {
      if (!chartWindow || chartWindow.closed) { clearInterval(poll); return; }
      try {
        const ready = typeof chartWindow.updateChart === 'function' &&
                     typeof chartWindow.updateEquations === 'function' &&
                     typeof chartWindow.showConclusion === 'function';
        if (ready) {
          clearInterval(poll);
          sendChartDataToWindow();
        } else if (Date.now() - startTime > maxWait) {
          clearInterval(poll);
          if (typeof chartWindow.updateChart === 'function') sendChartDataToWindow();
        }
      } catch (e) { /* seguir intentando mientras carga */ }
    }, 300);
  }

  function sendChartDataToWindow() {
    if (!chartWindow || chartWindow.closed) return;
    try {
      const { Qin, k, V0, Vmax } = getParams();
      
      // Zoom dinámico: empezar cerca (10h) y alejarse gradualmente
      let xMax;
      if (t <= 10) {
        xMax = 10; // Vista inicial cercana (primeros 10h)
      } else if (t <= 25) {
        xMax = 25; // Rango medio
      } else {
        xMax = Math.max(50, t + 5); // Vista amplia, con margen adelante
      }
      
      const payload = {
        datasets: [ datasetAnalytic.slice(), datasetEuler.slice() ],
        options: { yMax: Vmax * 1.05, xMax: xMax }
      };
      
      if (typeof chartWindow.updateChart === 'function') {
        chartWindow.updateChart(payload);
      }
      
      // Enviar datos de ecuaciones también
      if (typeof chartWindow.updateEquations === 'function' && datasetAnalytic.length > 0) {
        const lastAnalytic = datasetAnalytic[datasetAnalytic.length - 1];
        const lastEuler = datasetEuler[datasetEuler.length - 1];
        const Veq = Math.abs(k) < 1e-12 ? '—' : (Qin / k).toFixed(2);
        const exp_term = Math.abs(k) < 1e-12 ? '—' : Math.exp(-k * lastAnalytic.x).toFixed(4);
        
        chartWindow.updateEquations({
          t: lastAnalytic.x,
          V_analytic: lastAnalytic.y,
          V_euler: lastEuler.y,
          Qin, k, V0,
          Veq, exp_term
        });
      }
    } catch (err) {
      // Ignorar errores silenciosamente (ventana puede estar cerrada)
    }
  }

  function sendConclusionToWindow() {
    if (!chartWindow || chartWindow.closed) return;
    try {
      const { Qin, k, V0, Vmax } = getParams();
      if (typeof chartWindow.showConclusion === 'function') {
        const V_final = datasetAnalytic.length > 0 ? datasetAnalytic[datasetAnalytic.length - 1].y : V0;
        const t_final = datasetAnalytic.length > 0 ? datasetAnalytic[datasetAnalytic.length - 1].x : 0;
        const Veq = Math.abs(k) < 1e-12 ? '—' : (Qin / k).toFixed(2);
        const dVdt = Qin - k * V_final;
        const equilibrioAlcanzado = Math.abs(dVdt) < 0.5 && t_final > 5;
        const overflow = V_final > Vmax;
        
        chartWindow.showConclusion({
          t_final,
          V_final,
          Qin, k, V0, Vmax,
          Veq,
          equilibrioAlcanzado,
          overflow
        });
      }
    } catch (err) {
      console.debug('Error al enviar conclusión a la ventana externa:', err.message);
    }
  }

  function initChart() {
    if (chart) return;
    const canvas = document.getElementById('volumeChart');
    if (!canvas) {
      console.info('Canvas #volumeChart no encontrado — la gráfica no se inicializará.');
      return;
    }
    const ctx = canvas.getContext('2d');
    chart = new Chart(ctx, {
      type: 'line',
      data: {
        datasets: [
          {
            label: 'V(t) - Solución analítica',
            data: [],
            borderColor: '#0077cc',
            backgroundColor: 'rgba(0,119,204,0.1)',
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.2
          },
          {
            label: 'Método de Euler (verificación)',
            data: [],
            borderColor: '#ff6f00',
            borderWidth: 1,
            pointRadius: 2,
            borderDash: [5,5]
          }
        ]
      },
        options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { type: 'linear', title: { display: true, text: 'Tiempo (h)' } },
          y: { title: { display: true, text: 'Volumen (m³)' }, min: 0, beginAtZero: true, max: getParams().Vmax }
        },
        plugins: {
          legend: { position: 'top' },
          tooltip: { mode: 'index', intersect: false }
        },
        animation: { duration: 0 }
      }
    });
  }

  function resetChart() {
    // Limpiar datasets internos
    datasetAnalytic = [];
    datasetEuler = [];
    // Si hubiera un chart embebido, limpiarlo también
    if (chart) {
      chart.data.datasets.forEach(ds => ds.data = []);
      chart.update('none');
    }
  }

  // --- Simulación ---
  function simulateStep() {
    const { Qin, k, V0, Vmax } = getParams();

    // Seguridad: si no está en modo 'running' no agregamos puntos ni avanzamos la simulación
    if (!running) {
      return;
    }

    // Mostrar Veq de forma segura
    if (Math.abs(k) < 1e-12) {
      VeqDisplay.textContent = '—';
    } else {
      const Veq = Qin / k;
      VeqDisplay.textContent = Veq.toFixed(1);
    }

    const V_t = V_exact(t, Qin, k, V0);
    const V_t_clamped = Math.max(0, V_t);
    const V_display = Math.min(V_t_clamped, Vmax);

    // Actualizar tanque visual
    const waterHeight = (V_display / Vmax) * 100;
    waterEl.style.height = `${Math.max(0, waterHeight)}%`;
    currentVolEl.textContent = V_t.toFixed(1);
    
    // Advertencia de desbordamiento
    if (V_t > Vmax) {
      overflowWarnEl.style.display = 'block';
      hadOverflow = true;
    } else {
      overflowWarnEl.style.display = 'none';
    }
    if (V_t <= 0) {
      hitEmpty = true;
    }

    // Actualizar tiempo
    timeDisplay.textContent = t.toFixed(2);

    // Método de Euler: integración incremental (estado interno, no graficado)
    if (eulerV === null) {
      eulerV = V0;
    }
    // Avanzar eulerV con dt_sim
    eulerV = eulerV + dt_sim * (Qin - k * eulerV);

    // Actualizar display de ecuaciones en tiempo real
    updateEquationsDisplay(t, V_t, eulerV, Qin, k, V0);

    // Guardar en datasets internos (siempre)
    const p1 = { x: t, y: V_t_clamped };
    const p2 = { x: t, y: eulerV };
    datasetAnalytic.push(p1);
    datasetEuler.push(p2);
    // recortar si excede MAX_POINTS
    if (datasetAnalytic.length > MAX_POINTS) {
      const removeCount = datasetAnalytic.length - MAX_POINTS;
      datasetAnalytic.splice(0, removeCount);
      datasetEuler.splice(0, removeCount);
    }

    // Enviar actualización a la ventana externa si está abierta
    try { if (chartWindow && !chartWindow.closed) sendChartDataToWindow(); } catch (e) { }

    // Verificación de equilibrio y parada automática
    const dVdt = Qin - k * V_t;
    const isNearEquilibrium = Math.abs(dVdt) < 0.05 && t > 5;
    
    if (isNearEquilibrium) {
      stableCount++;
      if (Math.abs(k) < 1e-12) {
        verificationText.textContent = `Equilibrio no definido (k ≈ 0)`;
      } else {
        const Veq = Qin / k;
        verificationText.textContent = `Equilibrio alcanzado (${Veq.toFixed(1)} m³) ✔️`;
        
        // Guardar el tiempo cuando se alcanza equilibrio por primera vez
        if (equilibriumReachedTime === null) {
          equilibriumReachedTime = t;
        }
      }
      
      // Parar automáticamente después de 40 pasos (~2h) en equilibrio
      if (stableCount >= 40 && equilibriumReachedTime !== null) {
        running = false;
        document.getElementById('play-btn').textContent = '▶️ Reproducir';
        if (intervalId) {
          clearInterval(intervalId);
          intervalId = null;
        }
        verificationText.textContent = `✅ Equilibrio estable alcanzado en t=${equilibriumReachedTime.toFixed(2)}h`;
        // Enviar conclusión final a la ventana externa
        try { sendConclusionToWindow(); } catch (e) { }
        // Conclusión en pantalla principal
        computeAndRenderConclusion('equilibrio');
        return;
      }
    } else {
      stableCount = 0; // Resetear contador si sale del equilibrio
    }

    t += dt_sim;

    // Condiciones de parada
    const reachedTimeLimit = t >= 50;
    const overflow = V_t > Vmax * 1.5; // Desbordamiento crítico
    const empty = V_t <= 0; // Tanque vacío
    
    if (running && !reachedTimeLimit && !overflow && !empty) {
      // Continuar ejecutándose (setInterval se encarga automáticamente)
    } else {
      running = false;
      document.getElementById('play-btn').textContent = '▶️ Reproducir';
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      
      // Mensaje de parada
      if (reachedTimeLimit) {
        verificationText.textContent += ' (Tiempo máximo alcanzado)';
      } else if (overflow) {
        verificationText.textContent = '⚠️ Simulación detenida: Desbordamiento crítico';
      } else if (empty) {
        verificationText.textContent = '⚠️ Simulación detenida: Tanque vacío';
      }
      
      // Enviar conclusión final a la ventana externa
      try { sendConclusionToWindow(); } catch (e) { }
      // Conclusión en pantalla principal
      computeAndRenderConclusion(reachedTimeLimit ? 'tiempo' : (overflow ? 'overflow' : (empty ? 'vacio' : 'detenido')));
    }
  }

  function updateEquationsDisplay(t, V_analytic, V_euler, Qin, k, V0) {
    const eqDisplay = document.getElementById('equations-display');
    if (!eqDisplay) return;
    
    const Veq = Math.abs(k) < 1e-12 ? '—' : (Qin / k).toFixed(2);
    const exp_term = Math.abs(k) < 1e-12 ? '—' : Math.exp(-k * t).toFixed(4);
    
    eqDisplay.innerHTML = `
      <div style="margin-bottom:10px; font-size:1.15rem;"><strong>Ecuación diferencial:</strong> dV/dt = Q<sub>in</sub> − k·V</div>
      <div style="margin-bottom:10px; font-size:1.15rem;"><strong>Solución analítica:</strong> V(t) = ${Veq !== '—' ? `Q<sub>in</sub>/k + (V<sub>0</sub> − Q<sub>in</sub>/k)·e<sup>−kt</sup>` : 'V<sub>0</sub> + Q<sub>in</sub>·t'}</div>
      <div style="margin-bottom:6px; font-size:1.05rem; color:#333;">
        <strong>Parámetros actuales:</strong> Q<sub>in</sub> = ${Qin.toFixed(1)} m³/h, k = ${k.toFixed(3)} h⁻¹, V<sub>0</sub> = ${V0.toFixed(1)} m³
      </div>
      <div style="margin-bottom:6px; font-size:1.05rem; color:#0066cc;">
        <strong>V<sub>analítica</sub>(${t.toFixed(2)} h) =</strong> ${V_analytic.toFixed(2)} m³
        ${Veq !== '—' ? `<span style="color:#999;">(Veq=${Veq} m³, e<sup>−kt</sup>=${exp_term})</span>` : ''}
      </div>
      <div style="font-size:1.05rem; color:#ff6600;">
        <strong>V<sub>Euler</sub>(${t.toFixed(2)} h) =</strong> ${V_euler.toFixed(2)} m³
      </div>
    `;
  }

  // --- Controles ---
  if (!window.__tankHandlersAdded) {
    // Solo agregar handlers una vez (protección si el script se carga doble)
    window.__tankHandlersAdded = true;

    document.getElementById('play-btn').addEventListener('click', () => {
      if (running) {
        running = false;
        document.getElementById('play-btn').textContent = '▶️ Reproducir';
        if (intervalId) {
          clearInterval(intervalId);
          intervalId = null;
        }
        // Al pausar manualmente, mostrar interpretación del estado actual
        try {
          if (datasetAnalytic && datasetAnalytic.length > 3) {
            computeAndRenderConclusion('pausa');
          }
        } catch (e) {}
      } else {
        running = true;
        document.getElementById('play-btn').textContent = '⏸️ Pausar';
        // Resetear contadores de equilibrio al iniciar
        equilibriumReachedTime = null;
        stableCount = 0;
        // Inicializar eulerV y datasets internos
  const params = getParams();
        datasetAnalytic = [];
        datasetEuler = [];
        // enviar snapshot inicial a la ventana externa (si existe)
        eulerV = params.V0;
  hadOverflow = false;
  hitEmpty = false;
  // ocultar conclusión previa
  renderScenarioConclusion('', false);
        try { if (chartWindow && !chartWindow.closed) sendChartDataToWindow(); } catch (e) {}
        console.log('Iniciando simulación: V0=', params.V0, 'Qin=', params.Qin, 'k=', params.k, 'Vmax=', params.Vmax);
        console.log('Se usará la solución analítica (V_exact) y Euler incremental (eulerV) para verificación.');
        // Usar setInterval en lugar de requestAnimationFrame para que continúe en segundo plano
        intervalId = setInterval(simulateStep, FRAME_DELAY);
      }
    });

    // Botón para abrir la gráfica en nueva pestaña
    const openBtn = document.getElementById('open-chart-btn');
    if (openBtn) {
      openBtn.addEventListener('click', () => {
        openChartWindow();
      });
    }

    document.getElementById('reset-btn').addEventListener('click', () => {
      running = false;
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      t = 0;
      equilibriumReachedTime = null;
      stableCount = 0;
      hadOverflow = false;
      hitEmpty = false;
      document.getElementById('play-btn').textContent = '▶️ Reproducir';
      updateStaticDisplays();
      
      // Limpiar gráfica si existe
      resetChart();
      
      // Limpiar display de ecuaciones
      const eqDisplay = document.getElementById('equations-display');
      if (eqDisplay) {
        eqDisplay.innerHTML = '<div style="color:#888;">Las ecuaciones se mostrarán aquí cuando inicies la simulación.</div>';
      }
      // Ocultar conclusión
      renderScenarioConclusion('', false);
      
      // Limpiar ventana externa si está abierta
      if (chartWindow && !chartWindow.closed) {
        try {
          // Limpiar gráfica externa
          if (typeof chartWindow.updateChart === 'function') {
            chartWindow.updateChart({
              datasets: [[], []],
              options: { yMax: getParams().Vmax * 1.05, xMax: 10 }
            });
          }
          // Resetear display de ecuaciones externa
          if (typeof chartWindow.updateEquations === 'function') {
            const eqDiv = chartWindow.document.getElementById('eq-display');
            if (eqDiv) {
              eqDiv.innerHTML = '<div style="color:#999;">Esperando datos...</div>';
            }
          }
          // Ocultar conclusión
          const conclusionDiv = chartWindow.document.getElementById('conclusion');
          if (conclusionDiv) {
            conclusionDiv.style.display = 'none';
          }
        } catch (e) {
          console.warn('No se pudo limpiar ventana externa:', e);
        }
      }
      
      // Reset visual
      const { V0, Vmax } = getParams();
      waterEl.style.height = `${(V0 / Vmax) * 100}%`;
      currentVolEl.textContent = V0;
      timeDisplay.textContent = '0.0';
      overflowWarnEl.style.display = 'none';
      verificationText.textContent = `V(0) = ${V0} m³ ✔️`;
      // Reiniciar integrador de Euler
      eulerV = null;
    });
  }

  // Inicializar
  updateStaticDisplays();

} // end if !__tankSimLoaded

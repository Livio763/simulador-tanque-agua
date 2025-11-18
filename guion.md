# Guion de defensa: Simulador de Tanque de Agua

Este guion está diseñado para presentar el proyecto a dueños/decisores en 7–10 minutos, con mensajes claros y demostración guiada.

---

## 1) Apertura (30–45 s)
- Problema: “Necesitamos entender y controlar cómo se llena y vacía un tanque de agua en el tiempo para evitar desbordes o quedarnos sin servicio.”
- Entregable: “Un simulador interactivo para probar escenarios reales y ver resultados en segundos.”

---

## 2) Idea clave en una frase (15 s)
- “El volumen del tanque cambia por lo que entra menos lo que sale: entrada constante $Q_{in}$ y salida proporcional al volumen, $k\,V$.”

---

## 3) La ecuación, explicada simple (60–90 s)
- Ecuación diferencial de primer orden:
  
  $$\frac{dV}{dt} = Q_{in} - k\,V$$
  
  - $V$: volumen (m³).  
  - $t$: tiempo (h).  
  - $Q_{in}$: caudal de entrada (m³/h).  
  - $k$: constante de consumo/salida (h⁻¹).
- Intuición: si entra más de lo que sale, el volumen sube; si entra menos, baja; si se igualan, se estabiliza.
- Equilibrio teórico (si $k>0$):
  
  $$V_{eq} = \frac{Q_{in}}{k}$$
  
- Dos criterios prácticos:
  - Si $V_{eq} > V_{max}$ ⇒ con el diseño actual el tanque terminará desbordándose.
  - Si $Q_{in} < k\,V$ ⇒ el volumen desciende (puede vaciarse si persiste).

---

## 4) ¿Qué hace el simulador? (45–60 s)
- Ajustas parámetros: $Q_{in}$, $k$, $V_0$ (inicial), $V_{max}$ (capacidad).
- Ves el tanque, ecuaciones en tiempo real y (opcional) gráfica en nueva pestaña.
- Detecta equilibrio, desbordamiento o vacío y muestra **conclusión** con causa y recomendación.

---

## 5) Demo guiada por escenarios (3–4 min)
Sugerencia: 30–60 s por escenario.

1. Sobrellenado bomba doméstica
   - $V_{eq} = Q_{in}/k$ por encima de $V_{max}$.
   - Mensaje: la bomba/entrada está sobredimensionada respecto a la capacidad; el desborde es inevitable si no se regula.
   - Recomendación: reducir $Q_{in}$, aumentar $k$ (mayor salida efectiva) o incrementar $V_{max}$.

2. Alto consumo industrial
   - $k$ alto (demanda intensa), $Q_{in}$ menor ⇒ $V_{eq}$ bajo.
   - Si $V_0 > V_{eq}$, el volumen cae hasta un nivel estable pero bajo.
   - Riesgo: servicio insuficiente si se requería nivel más alto.  Recomendación: subir $Q_{in}$ o optimizar demanda ($k$).

3. Tanque auxiliar insuficiente
   - $V_{max}$ pequeño y $V_{eq} > V_{max}$ ⇒ capacidad es el cuello de botella.
   - Mensaje: incluso con $Q_{in}$ moderado, se desbordará por subdimensionamiento.
   - Recomendación: aumentar $V_{max}$ o redimensionar el sistema.

4. Equilibrio regulado seguro
   - $V_{eq} < V_{max}$; si $V_0 < V_{eq}$, el volumen sube y se estabiliza sin desbordarse.
   - Mensaje: caso sano; operación estable.

---

## 6) ¿Qué decisiones habilita? (45–60 s)
- Dimensionamiento: elegir $V_{max}$ y $Q_{in}$ para evitar desbordes.
- Operación diaria: fijar $Q_{in}$ y controlar demanda ($k$) sin vaciar ni sobrellenar.
- Análisis de riesgo: ¿qué pasa si sube la demanda o si se acelera la bomba?

---

## 7) Limitaciones y futuro (45–60 s)
- Modelo actual: entrada constante y salida proporcional (lineal).
- Extensiones posibles:  
  - $Q_{in}(t)$ variable por horario.  
  - Salidas no lineales (vaciado por orificio $\propto \sqrt{\text{altura}}$).  
  - Múltiples tanques en cascada; sensores y control automático.

---

## 8) Cierre (20–30 s)
- “Si $V_{eq} < V_{max}$ operamos seguros; si $V_{eq} > V_{max}$ necesitamos redimensionar o regular.”
- “El simulador permite ver antes de ejecutar, para decidir con evidencia.”

---

## Apéndice A: Variables y lectura rápida
- $Q_{in}$ (m³/h): lo que entra por hora (bomba/llave de entrada).  
- $k$ (h⁻¹): rapidez de salida/consumo relativa al volumen (qué tan ‘abierta’ está la salida).  
- $V_0$ (m³): volumen inicial.  
- $V_{max}$ (m³): capacidad física del tanque.  
- $V_{eq}$ (m³): equilibrio teórico $Q_{in}/k$.

---

## Apéndice B: Defender la ecuación sin matemáticas pesadas
- “Cuenta bancaria de agua”: saldo cambia por depósitos ($Q_{in}$) menos retiros ($kV$).  
- Semáforo de riesgo:  
  - Verde: $V_{eq} < V_{max}$.  
  - Rojo: $V_{eq} > V_{max}$.  
- El simulador calcula la solución analítica y la compara con Euler (verificación).

---

## Apéndice C: Microguion por panel
- Tanque: “Visualiza el nivel; alerta roja si supera $V_{max}$.”
- Parámetros: “Movemos $Q_{in}$, $k$, $V_0$, $V_{max}$. Aquí se ve $V_{eq} = Q_{in}/k$ de referencia.”
- Ecuaciones: “Mostramos $\,dV/dt = Q_{in} - kV\,$ y $\,V(t)=Q_{in}/k + (V_0 - Q_{in}/k)e^{-kt}\,$. No hay que memorizar; el sistema calcula.”
- Conclusión: “Resume causa (equilibrio, desbordamiento o vacío) y recomienda qué ajustar.”

---

## Apéndice D: Preguntas difíciles y respuestas
- ¿Por qué se desbordó si la curva parecía calmarse?  
  “Porque $V_{eq}$ está por encima de $V_{max}$; la calma era transitoria.”
- ¿Qué tan confiable es?  
  “Es un modelo base lineal; suficiente para dimensionar y decidir. Podemos añadir horarios y no linealidades.”
- ¿Cómo elijo $Q_{in}$ y $V_{max}$?  
  “Regla simple: $V_{eq}<V_{max}$. Con margen, $V_{max}\ge 1.2\,V_{eq}$ esperado.”
- ¿Qué representa $k$ en la práctica?  
  “La intensidad de consumo/salida respecto al volumen. Agrega múltiples consumos.”

---

## Apéndice E: Checklist express antes de presentar (1 min)
- Cargar los 4 escenarios y probar el botón de abrir gráfica.
- Mostrar un caso de equilibrio (4) y uno de desbordamiento (1 o 3).
- Recordar mencionar el criterio $V_{eq}$ vs $V_{max}$ como regla de oro.

---

## Mensajes clave para cerrar
- “Si $V_{eq} < V_{max}$, operamos seguros.”
- “Si $V_{eq} > V_{max}$, rediseño o regulación.”
- “El simulador acelera decisiones y reduce riesgo.”

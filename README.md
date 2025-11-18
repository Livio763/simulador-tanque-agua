# Simulador: Dinámica de Volumen en Tanque de Agua

## Objetivo del Proyecto
Este simulador interactivo permite visualizar y analizar cómo varía el volumen de agua en un tanque a lo largo del tiempo, considerando tanto la entrada de agua como el consumo o salida. El objetivo es comprender el comportamiento dinámico de sistemas de almacenamiento (como tanques de agua) y cómo los parámetros influyen en el llenado, vaciado, equilibrio o desbordamiento del tanque.

Está diseñado para ser didáctico: cualquier persona, incluso sin conocimientos previos de ingeniería, puede experimentar con los parámetros y ver resultados inmediatos, tanto numéricos como gráficos.

---

## ¿Qué modelo matemático se usa?

El simulador se basa en una **ecuación diferencial ordinaria (EDO) de primer orden**:

$$
\frac{dV}{dt} = Q_{in} - k \cdot V
$$

Donde:
- $V$ = Volumen de agua en el tanque (m³)
- $t$ = Tiempo (horas)
- $Q_{in}$ = Caudal de entrada (m³/h) — cantidad de agua que entra por hora
- $k$ = Constante de consumo o salida (h⁻¹) — representa la proporción de agua que se extrae por hora respecto al volumen actual

### Solución analítica
La solución general de la ecuación es:

$$
V(t) = \frac{Q_{in}}{k} + (V_0 - \frac{Q_{in}}{k}) e^{-kt}
$$

Donde $V_0$ es el volumen inicial en el tanque.

- Si $k \approx 0$, la ecuación se comporta como $V(t) = V_0 + Q_{in} t$ (crecimiento lineal).
- El sistema tiende a un **equilibrio** $V_{eq} = Q_{in}/k$ si $k > 0$.

### Solución numérica (Método de Euler)
El simulador también calcula la solución aproximada usando el método de Euler, para comparar y validar la solución analítica.

---

## Variables y controles del simulador

- **Qin (Caudal de entrada, m³/h):**
  - Cantidad de agua que entra al tanque cada hora.
  - Valores altos llenan el tanque más rápido.

- **k (Constante de consumo, h⁻¹):**
  - Proporción de agua que se extrae por hora respecto al volumen actual.
  - Valores altos vacían el tanque más rápido.

- **V0 (Volumen inicial, m³):**
  - Volumen de agua al inicio de la simulación.

- **Vmax (Capacidad del tanque, m³):**
  - Volumen máximo que puede contener el tanque antes de desbordarse.

- **Veq (Equilibrio teórico, m³):**
  - Valor al que tiende el volumen si la entrada y salida se equilibran: $V_{eq} = Q_{in}/k$.

---

## ¿Cómo usar el simulador?

1. **Selecciona un escenario práctico** (izquierda) o ajusta los parámetros manualmente.
2. Observa el tanque y los valores iniciales.
3. Haz clic en **Reproducir** para iniciar la simulación.
4. Observa cómo cambia el volumen, si se desborda, vacía o alcanza equilibrio.
5. Consulta la gráfica y las ecuaciones en tiempo real (puedes abrir la gráfica en otra pestaña).
6. Al finalizar, lee la **conclusión** interpretativa del caso (por qué se desbordó, vació o estabilizó).
7. Usa **Reiniciar** para probar otros valores.

---

## Interpretación de resultados
- **Desbordamiento:** Ocurre si $V_{eq} > V_{max}$ o si la entrada es tan alta que el tanque nunca puede estabilizarse antes de llenarse.
- **Equilibrio:** El volumen se estabiliza en $V_{eq}$ si $V_{eq} < V_{max}$.
- **Tanque vacío:** Si la extracción supera la entrada, el volumen puede llegar a cero.
- **Tiempo máximo:** Si la simulación alcanza el tiempo límite sin estabilizarse.

El panel de conclusión explica la causa y da recomendaciones para cada caso.

---

## Escenarios prácticos incluidos (nombres técnicos)

1) Sobrellenado bomba doméstica
- Situación: Vivienda con bomba/entrada sobredimensionada respecto al consumo.
- Parámetros típicos: Qin alto, k moderado, Vmax limitado.
- Criterio: Veq = Qin/k > Vmax ⇒ el equilibrio teórico supera la capacidad.
- Resultado esperado: Desbordamiento inevitable si no se regula.
- Recomendación: Reducir Qin, aumentar k (más consumo efectivo o válvula de salida) o incrementar Vmax.

2) Alto consumo industrial
- Situación: Proceso industrial con demanda sostenida elevada (extracción rápida).
- Parámetros típicos: k alto y Qin menor.
- Criterio: Veq = Qin/k bajo; si V0 > Veq, el sistema desciende hasta un nivel bajo y estable.
- Resultado esperado: Equilibrio a nivel bajo; riesgo de servicio insuficiente si se requerían niveles mayores.
- Recomendación: Aumentar Qin o reducir k; optimizar consumos.

3) Tanque auxiliar insuficiente
- Situación: Tanque intermedio/auxiliar subdimensionado en una línea de proceso o edificio.
- Parámetros típicos: Vmax pequeño y Veq = Qin/k mayor que Vmax.
- Criterio: Capacidad física < equilibrio teórico ⇒ desbordamiento por capacidad insuficiente.
- Resultado esperado: Sobrellenado aunque Qin no sea extremo.
- Recomendación: Aumentar Vmax o redimensionar el sistema (revisar Qin y k).

4) Equilibrio regulado seguro
- Situación: Sistema con control (por ejemplo, riego o llenado regulado) que opera dentro de capacidad.
- Parámetros típicos: Qin y k ajustados para que Veq < Vmax, con V0 < Veq.
- Criterio: Se alcanza equilibrio sin riesgo de desbordamiento.
- Resultado esperado: Nivel estable y seguro.
- Recomendación: Mantener parámetros o ajustar si se desea otro punto de operación.

Estos escenarios ejemplifican decisiones de diseño y operación (entrada, consumo, capacidad) y cómo afectan la seguridad y estabilidad del sistema.

---

## ¿Para qué sirve este simulador?
- Para entender conceptos de dinámica de sistemas, almacenamiento y control.
- Para experimentar con diferentes escenarios y ver el efecto de cada parámetro.
- Para preparar presentaciones, defensas o clases sobre ecuaciones diferenciales aplicadas.
- Para visualizar de forma intuitiva el impacto de cambiar la entrada, salida o capacidad del tanque.

---

## Requisitos técnicos
- Solo necesitas un navegador moderno (Chrome, Edge, Firefox, etc.).
- No requiere instalación ni conocimientos previos de programación.

---

## Créditos
Desarrollado para fines educativos y de defensa de proyecto. Si tienes dudas o sugerencias, puedes modificar el código o consultar a tu asesor.

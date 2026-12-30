# AGENTS.md — Guía Operativa del Proyecto Applied DevOps

> [!IMPORTANT]
> **Distinción clave:**
> - `README.md` es el **entregable evaluable** para el profesor (contiene todo el análisis escrito de LO1–LO9).
> - `AGENTS.md` (este archivo) es la **guía operativa interna** para organizar y ejecutar el proyecto paso a paso.

---

## 1. Objetivo y Contexto

- **Asignatura:** Applied DevOps (Graduate Study - Software Engineering - 3rd semester, Algebra Bernays).
- **Repositorio:** `symidas-dev/Dev-Ops` (público en GitHub).
- **Material de referencia del curso:** `/Users/midas/Documents/Second Brain/4 📚 BIBLIOTECA/3 🎓 CURSOS/algebra-vle-courses/Applied DevOps` (especialmente `Documentos/Project Task.pdf`).
- **Propósito:** Construir una aplicación web administrativa sencilla de **gestión hospitalaria** como base para demostrar un pipeline **CI/CD completo, automatizado, observable y trazable** usando el ecosistema de GitHub (Issues, Projects, PRs, Actions, Self-Hosted Runner, GHCR).

---

## 2. Regla de Oro — Flujo de Trabajo Transparente en GitHub

La evaluación exige que todo el flujo de desarrollo sea **transparente y observable desde la interfaz de GitHub**. **No hagas pushes directos de features a `main`.**

```text
Requirement → GitHub Issue (con DoD) → GitHub Project Task → Git Branch → Pull Request → Merge → CI/CD (Build → Test → Publish a GHCR)
```

1. Cada requisito o tarea nace como un **GitHub Issue** con su **Definition of Done (DoD)**.
2. El Issue se vincula al tablero de **GitHub Projects** (`Todo` → `In Progress` → `In Review` → `Done`).
3. Se crea una **rama** desde `main` siguiendo la estrategia de branching definida (LO2).
4. Se integra mediante **Pull Request** enlazado al Issue (`Closes #<id>`), pasando los checks de CI.
5. Tras el merge, el pipeline de CD construye, testea y publica el artefacto en **GHCR**.

---

## 3. Escenario de la Aplicación (Hospital Management Web App)

### 3.1. Roles y Seguridad (RBAC)
- Autenticación obligatoria antes de acceder a cualquier funcionalidad protegida.
- Contraseñas **nunca** en texto plano (hash seguro, ej. `bcrypt`/`argon2`).
- Roles diferenciados con control de acceso estricto:
  - **Admin:** gestionar doctores (alta, edición, baja lógica) y usuarios del sistema.
  - **Receptionist:** gestionar pacientes y citas; **no** puede modificar notas médicas de doctores.
  - **Doctor:** ver pacientes con cita asignada, registrar/ver historial médico y exportar datos a **CSV**.

### 3.2. Requisitos Funcionales por Módulo
- **Pacientes:**
  - Alta de paciente (nombre, fecha de nacimiento, contacto, dirección).
  - Búsqueda y visualización de pacientes.
  - Edición de datos del paciente.
  - Baja lógica (desactivar paciente preservando el historial de citas previas).
- **Doctores:**
  - Alta de doctor (nombre, contacto, especialización médica).
  - Visualización, edición y baja lógica de doctores no disponibles.
  - Consultar disponibilidad y especialización de doctores.
- **Citas (Appointments):**
  - Programar cita seleccionando paciente, doctor, fecha, hora y motivo.
  - Estados: `scheduled`, `completed`, `cancelled`.
  - **Regla de negocio:** impedir que un mismo doctor tenga dos citas en la misma fecha y hora.
  - Ver, actualizar o cancelar citas existentes.
- **Historial Médico:**
  - Acceso para doctores a sus pacientes con cita.
  - Registrar visita: fecha, diagnóstico y notas de consulta.
  - Consultar registros previos por personal médico autorizado.
  - Exportar citas/información médica autorizada a **CSV**.

### 3.3. Requisitos No Funcionales
- **Rendimiento:** respuestas normales en **< 2 segundos** bajo la carga de demostración.
- **Disponibilidad y Auto-recuperación:** capaz de recuperarse automáticamente ante fallos de la aplicación o contenedor (ej. `restart: always`/`unless-stopped` + `HEALTHCHECK` en Docker).
- **Seguridad:** contraseñas hasheadas, autenticación previa, RBAC estricto en backend.

---

## 4. Rúbrica y Entregables por Learning Outcome (LO1–LO9 — 96 pts)

| LO | Pts | Qué va en `README.md` | Qué va en Código / GitHub |
| :--- | :---: | :--- | :--- |
| **LO1** | 9 | Análisis de requisitos funcionales y no funcionales + descomposición en tareas. | Base para los Issues iniciales. |
| **LO2** | 10 | Comparativa de ≥2 estrategias de branching (ej. GitFlow vs. Trunk-Based) con ventajas/desventajas y justificación de la elegida. | Uso real de la estrategia en ramas y PRs del repo. |
| **LO3** | 9 | Referencia/enlace al tablero y explicación de la estructura de tareas. | **GitHub Projects** + **GitHub Issues** con **Definition of Done (DoD)** en cada tarea. |
| **LO4** | 10 | Informe técnico breve justificando la necesidad de CI (flujo, reducción de errores, colaboración) + definición de estrategia de versionado (ej. **SemVer**). | Tags/versionado aplicado en releases/imágenes. |
| **LO5** | 9 | Documentación del pipeline CI y cómo se ejecuta. | Workflow de **GitHub Actions** usando un **self-hosted runner** que hace build, test y empaquetado. |
| **LO6** | 10 | Documentación del pipeline CD y pasos para desplegar en entorno prototipo (no hace falta despliegue público). | Workflow CD que publica imagen Docker en **GHCR** + artefactos (reportes, logs). |
| **LO7** | 10 | Comparativa de ≥2 herramientas E2E (ej. **Playwright vs. Selenium**) y justificación de la elegida (**elegir Playwright**, exigido en la defensa). | — |
| **LO8** | 10 | Evidencia y explicación de la integración E2E en CI/CD. | Tests de **Playwright** integrados y ejecutándose en verde en GitHub Actions. |
| **LO9** | 9 | Comparativa de herramientas de observabilidad (ej. Prometheus+Grafana, Application Insights, ELK) y justificación de la elegida. | Implementación real de una herramienta (ej. **Prometheus + Grafana** o métricas `/metrics`) con dashboard/métricas demostrables. |

---

## 5. Plan de Ejecución por Fases

- [x] **Fase 0 — Decisiones Iniciales**
  - **Stack de la app:** Node.js (Express) + SQLite + UI ligera (HTML/EJS).
  - **Estrategia de branching (LO2):** Trunk-Based / GitHub Flow (`feature/*`, `fix/*`, `docs/*` → PR → `main`).
  - **Observabilidad (LO9):** Prometheus + Grafana en Docker Compose (endpoint `/metrics` con `prom-client`).
- [x] **Fase 1 — Documentación Base en `README.md` (LO1, LO2, LO4, LO7, LO9)**
  - Redactar secciones de requisitos, descomposición, comparativa de branching, informe de CI + SemVer, comparativa Playwright vs Selenium, comparativa de monitorización.
- [x] **Fase 2 — GitHub Projects & Issues (LO3)**
  - Crear el proyecto en GitHub Projects (`Applied DevOps - Hospital Management`).
  - Crear Issues para cada módulo/tarea con su **Definition of Done (DoD)** y vincularlos al board.
- [x] **Fase 3 — Implementación de la App (Hospital Management)**
  - Desarrollar mediante ramas + PRs: Auth/RBAC, Pacientes, Doctores, Citas (validando solapamiento), Historial Médico + Export CSV, Tests unitarios/integración.
- [x] **Fase 4 — Containerización y Observabilidad (LO6, LO9)**
  - `Dockerfile` con `HEALTHCHECK` + `docker-compose.yml` con política de reinicio (`unless-stopped`) para auto-recuperación.
  - Exponer métricas (`/metrics`) y levantar Prometheus + Grafana (o equivalente) con dashboard básico.
- [x] **Fase 5 — Self-Hosted Runner + Pipeline CI (LO5)**
  - Configurar **self-hosted runner** en local/VM y conectarlo al repo.
  - Crear `.github/workflows/ci.yml` (`runs-on: self-hosted`) con build, tests y empaquetado.
- [x] **Fase 6 — Tests E2E con Playwright en CI (LO8)**
  - Escribir tests Playwright cubriendo flujos clave (login, crear paciente, crear cita, evitar doble reserva, exportar CSV).
  - Integrar ejecución de Playwright en GitHub Actions y guardar reportes como artefactos.
- [x] **Fase 7 — Pipeline CD + GHCR (LO6)**
  - Crear/extender workflow para construir imagen Docker, etiquetar con SemVer y publicar en **GHCR** (`ghcr.io/symidas-dev/dev-ops`), adjuntando artefactos (reportes/logs).
  - Documentar en `README.md` los pasos de despliegue en entorno prototipo.
- [x] **Fase 8 — Verificación Final y Defensa**
  - Verificar que todos los workflows están en verde en GitHub Actions.
  - Revisar `README.md` contra los 9 Learning Outcomes (96 pts).

---

## 7. Requisitos específicos de los Labs (Lab 1–8)

- **Lab 1–2:** User Stories (`US-XX`), Story Points (Fibonacci), planificación de Sprints y diagrama de actividad UML (`.drawio`) en `docs/`.
- **Lab 3:** Issue templates en `.github/ISSUE_TEMPLATE/`, ramas `<issue>-<desc>` creadas con `gh issue develop`, y campos en GitHub Projects (`Story Points`, `Priority`, `Sprint`, `Status`).
- **Lab 4–5:** `docs/git-workflow.md`, `docs/branching-strategy.md`, tags anotados SemVer (`vX.Y.Z`) y GitHub Releases.
- **Lab 6:** `Dockerfile` multi-stage (imagen base fija, usuario non-root, `ENTRYPOINT`/`CMD` en exec form, labels `org.opencontainers.image.*`, `HEALTHCHECK`), `.dockerignore` y `docs/docker-build.md`.
- **Lab 7:** Pirámide de 4 niveles (Unit, Integration, E2E, Playwright UI con atributos `data-testid`) y quality gate de cobertura.
- **Lab 8:** `.github/scripts/version.sh`, `docs/versioning.md`, build-once y promoción mediante `docker buildx imagetools create` a GHCR.

En la defensa del proyecto hay que demostrar **3 cosas**:

1. **Demo funcional de la app:** realizar en vivo las operaciones de pacientes, doctores, citas, historial médico, RBAC y exportación CSV.
2. **Explicación del proceso DevOps:** cómo se descompusieron los requisitos en tareas, qué estrategia de branching se usa, cómo se disparan los pipelines CI/CD y cuál es su salida final.
3. **Simulación de nueva feature end-to-end:** ante un requisito hipotético nuevo:
   - Mostrar el **GitHub Issue**, su posición en **GitHub Projects**, la **rama** y el **Pull Request**.
   - **(a)** Mostrar el proceso **CI** ejecutando tests correctamente.
   - **(b)** Mostrar el artefacto resultante en **GHCR** y explicar cómo se produjo.
   - **(c)** Mostrar el test automatizado de **Playwright**.
   - **(d)** Mostrar cómo se observa el comportamiento resultante en la solución de **monitorización**.

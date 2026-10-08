# 🛋️ Gestor de Inventario y Órdenes de Trabajo - Tapicería Cuero Vivo

[![Terraform](https://img.shields.io/badge/Terraform-IaC-7B42BC?logo=terraform)](https://www.terraform.io/)
[![GCP Cloud Run](https://img.shields.io/badge/GCP-Cloud%20Run-4285F4?logo=google-cloud)](https://cloud.google.com/run)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase)](https://supabase.com/)
[![GitHub Actions](https://img.shields.io/badge/CI%2FCD-GitHub%20Actions-2088FF?logo=github-actions)](https://github.com/features/actions)
[![Security](https://img.shields.io/badge/DevSecOps-Gitleaks%20%7C%20pip--audit%20%7C%20OWASP%20ZAP-red)](https://owasp.org/www-project-zap/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> **Proyecto académico de Metodologías Ágiles**  
> **Empresa:** Tapicería **Cuero Vivo**  
> **Equipo:** 5 integrantes  
> **Fecha de inicio:** 11 de septiembre de 2026  
> **Fecha de finalización:** 19 de diciembre de 2026  
> **Presupuesto:** $0 (capas gratuitas y open-source)

---

## 📖 Contexto del Proyecto

### 1. Selección del Área del Negocio
**Área:** Operaciones y Gestión de Producción de la tapicería **Cuero Vivo**.  
**Descripción:** PyME dedicada a la fabricación y restauración de muebles tapizados en cuero (sofás, sillones, cabeceras, sillas). Su operación combina procesos artesanales con demanda variable, lo que exige un control preciso de materiales, tiempos y recursos humanos.  
**Justificación:** El área de producción es el corazón del negocio y actualmente carece de herramientas digitales que centralicen la información. Un sistema de gestión de inventario y órdenes de trabajo impacta directamente en la eficiencia, rentabilidad y capacidad de crecimiento.

### 2. Modelo del Negocio
**Líneas de trabajo:**
- **Fabricación de muebles nuevos:** sofás, sillones, cabeceras, sillas.
- **Restauración / Re-tapizado:** muebles usados que el cliente entrega para renovar.

**Proceso operativo típico:**
1. **Solicitud del cliente:** se registra el pedido (tipo de mueble, material, color, fecha estimada).
2. **Creación de Orden de Trabajo (OT):** se asigna un número único, se describe el trabajo, se define prioridad y estado inicial.
3. **Asignación de recursos:** se designan operarios (tapiceros, costureros, cortadores) y máquinas/herramientas.
4. **Consumo de materiales:** se retiran de bodega cuero, espuma, tela, hilos, herrajes, etc., registrando lote y cantidad.
5. **Producción:** corte, costura, tapizado, acabados.
6. **Control de calidad:** inspección final, registro de defectos y acciones correctivas.
7. **Entrega al cliente:** cierre de la OT.

**Recursos clave:**
- **Materiales:** cuero (por lote, color, grosor, tipo de curtido), espuma, telas, hilos, adhesivos, herrajes.
- **Maquinaria:** máquinas de coser industriales, compresores, prensas, cortadoras.
- **Personal:** maestros tapiceros, costureros, cortadores, ayudantes, supervisor de planta, personal de limpieza.
- **Proveedores:** suministran materiales; se requiere evaluar precios, tiempos de entrega y calidad.

**Clientes:** residenciales y comerciales (hoteles, oficinas, restaurantes).  
**Canales:** atención directa en taller, teléfono, redes sociales.  
**Ingresos:** venta de muebles nuevos y servicios de restauración.

### 3. Infraestructura de TI Actual
**Hardware:**
- 2 computadoras de escritorio (Windows) para administración.
- 1 laptop para el jefe de taller.
- Impresora multifuncional.
- Teléfonos móviles para comunicación.
- No hay servidores locales ni equipos especializados.

**Software:**
- Sistema de facturación y ventas (CRM/ERP básico) para clientes y pagos.
- **No** existe sistema para producción ni inventario.
- Se usan **hojas de cálculo de Excel** para control de inventario y órdenes de trabajo.
- Correo electrónico básico y WhatsApp para coordinación.

**Humanware:**
- Personal administrativo con conocimientos básicos de ofimática.
- Operarios sin acceso a sistemas digitales; su comunicación es verbal o en papel.
- No hay cultura de respaldo de datos ni políticas de seguridad informática.

**Redes:**
- Conexión a internet básica (fibra óptica residencial).
- No hay red local estructurada ni VPN.

### 4. Situación Actual de la Empresa
La gestión operativa es **manual y fragmentada**, lo que genera:
- **Pérdida de trazabilidad:** no se sabe con certeza en qué etapa está cada mueble.
- **Descontrol de inventario:** no se conoce el consumo real de cuero por proyecto; se compra por urgencia y se generan desperdicios.
- **Dificultad para asignar tareas:** la carga laboral se distribuye empíricamente, sin visibilidad de la disponibilidad de operarios y máquinas.
- **Información dispersa:** los datos están en Excel, papeles y correos, lo que dificulta consultas rápidas y confiables.
- **Decisiones basadas en intuición:** no hay datos históricos para analizar costos, productividad o tiempos de entrega.

**Consecuencia:** retrasos, sobrecostos, insatisfacción del cliente y limitaciones para escalar el negocio.

### 5. Riesgos y Contingencias (TI)
| Categoría | Riesgo | Impacto | Contingencia |
| :--- | :--- | :--- | :--- |
| **Hardware** | Fallo de la única computadora de administración | Pérdida de acceso a facturación y Excel | Copias de seguridad diarias en Google Drive/OneDrive |
| **Hardware** | Deterioro de equipos por falta de mantenimiento | Paralización de tareas administrativas | Plan de mantenimiento preventivo básico |
| **Software** | Corrupción de un archivo Excel maestro | Pérdida de datos de inventario y órdenes | Historial de versiones y políticas de guardado |
| **Software** | Ausencia de sistema de producción | Errores humanos, duplicidad de datos | Implementación del MVP propuesto |
| **Humanware** | Rotación de personal administrativo | Pérdida de conocimiento tácito | Documentación de procesos manuales actuales |
| **Humanware** | Falta de capacitación en TI | Resistencia al cambio | Capacitación básica y manuales de usuario |
| **Seguridad** | Pérdida de datos por robo o malware | Fuga de información sensible | Antivirus básico, copias externas y contraseñas robustas |
| **Seguridad** | Uso de contraseñas débiles o compartidas | Acceso no autorizado | Política de contraseñas y autenticación de dos factores (cuando sea posible) |

### 6. Propuesta del Proyecto
**Nombre:** Gestor de Inventario y Órdenes de Trabajo para Tapicería Cuero Vivo.  
**Tipo:** MVP web, cloud-native y serverless.  
**Descripción:**  
Desarrollar una aplicación web que permita:
- Registrar y consultar órdenes de trabajo con su estado y avance.
- Gestionar inventario de materiales por lote, color, grosor y ubicación.
- Asignar operarios y máquinas a cada orden.
- Registrar consumo real de materiales vs. presupuestado.
- Realizar control de calidad final.
- (Mejora posterior) Consultas en lenguaje natural a la base de datos mediante IA local (Text-to-SQL).

**Stack tecnológico (presupuesto $0):**
- **Base de datos:** PostgreSQL en Supabase (capa gratuita).
- **Backend:** GCP Cloud Run (2M peticiones/mes gratis) con Python/FastAPI.
- **Frontend:** Vercel/Netlify (hosting estático gratuito) con React/Vite.
- **Infraestructura como Código:** Terraform (open-source).
- **CI/CD:** GitHub Actions con escaneos de seguridad (Gitleaks, pip-audit, OWASP ZAP).
- **IA local:** Ollama + SQLCoder (modelo open-source).
- **Kubernetes:** Clúster local con Minikube/Kind o gratuito en Oracle Cloud Free Tier (4 OCPU, 24GB RAM) para aprendizaje.

### 7. Justificación de la Propuesta
**Económica:**
- Costo operativo **$0** gracias a capas gratuitas y software open-source.
- No requiere inversión en servidores ni licencias.

**Operativa:**
- Centraliza la información y elimina errores de duplicidad.
- Mejora la trazabilidad de cada orden y el control de inventario.
- Facilita la asignación de tareas y el seguimiento de la carga laboral.

**Estratégica:**
- Prepara a la empresa para un crecimiento sin fricción tecnológica.
- Sienta las bases de un sistema de información gerencial basado en datos.
- No reemplaza el sistema de facturación y ventas actual; lo complementa.

**Académica y de Portafolio:**
- Demuestra dominio de Cloud (GCP), IaC (Terraform), Kubernetes, DevSecOps y IA aplicada.
- Sirve como pieza central en GitHub y CV para roles de Ingeniero Cloud/DevOps Senior.

### 8. Objetivos
**Objetivo General:**  
Desarrollar un MVP de un sistema de gestión de inventario y órdenes de trabajo para la tapicería **Cuero Vivo**, utilizando una arquitectura serverless en la nube, infraestructura como código y un pipeline de CI/CD seguro, que permita centralizar la información operativa, mejorar la toma de decisiones y servir como base para futuras mejoras con IA.

**Objetivos Específicos:**

**OE1: Migrar y estructurar los datos.**
- OE1.1: Analizar el esquema de la base de datos SQL Server existente como referencia conceptual para el diseño del nuevo modelo relacional.
- OE1.2: Diseñar y normalizar la base de datos en PostgreSQL hasta la Tercera Forma Normal (3NF).
- OE1.3: Poblar la base de datos con datos de prueba representativos del negocio (materiales, órdenes, empleados).

**OE2: Desplegar la infraestructura como código (IaC).**
- OE2.1: Definir toda la infraestructura de nube (base de datos, backend, frontend) utilizando Terraform.
- OE2.2: Implementar un pipeline de CI/CD con GitHub Actions que automatice el `terraform plan` en pull requests y el `terraform apply` en la rama `main`.
- OE2.3: Desplegar el backend contenedorizado en GCP Cloud Run y la base de datos en Supabase, aprovechando sus capas gratuitas.

**OE3: Implementar un pipeline de seguridad (DevSecOps).**
- OE3.1: Integrar Gitleaks en el pipeline para detectar secretos antes de que se confirmen en el repositorio.
- OE3.2: Incorporar pip-audit para el escaneo automático de vulnerabilidades en dependencias de Python.
- OE3.3: Configurar un escaneo dinámico (DAST) con OWASP ZAP contra el entorno de staging.

**OE4: Integrar un módulo de Inteligencia Artificial para consultas.**
- OE4.1: Investigar y seleccionar un modelo de IA local (SQLCoder o Qwen2.5-Coder) adecuado para la generación de SQL.
- OE4.2: Implementar un servicio que utilice Ollama para servir el modelo y conectarlo a la base de datos PostgreSQL.
- OE4.3: Desarrollar un endpoint en el backend que traduzca preguntas en lenguaje natural a consultas SQL seguras y ejecutables.

### 9. Visión y Misión
**Visión:**  
Ser la solución tecnológica de referencia para la gestión operativa de talleres artesanales, demostrando que la arquitectura cloud moderna y la IA pueden potenciar negocios tradicionales sin incrementar sus costos.

**Misión:**  
Proveer a la tapicería **Cuero Vivo** de una herramienta digital intuitiva, segura y de costo cero que centralice su información productiva, optimice el uso de sus recursos y facilite la toma de decisiones basada en datos.

### 10. Cronograma de Actividades (Sprints)

| Fase / Sprint | Duración | Actividades Principales | Entregable Clave | Responsable(s) |
| :--- | :--- | :--- | :--- | :--- |
| **Sprint 0: Preparación** | 11 Sep - 24 Sep | Selección del proyecto, análisis de la BD actual, definición del backlog y la arquitectura. | Documento de Visión y Alcance. | Todos |
| **Sprint 1: Infraestructura y Datos** | 25 Sep - 08 Oct | Diseño de BD en PostgreSQL, definición de Terraform, despliegue de BD en Supabase y backend en Cloud Run. | Avance 1: Infraestructura base y BD migrada (referencia). | Francisco (Infra), Juan (BD), Esteban (Backend) |
| **Sprint 2: Frontend y Seguridad** | 09 Oct - 22 Oct | Desarrollo del frontend (React/Vite) en Vercel, pipeline de CI/CD (GitHub Actions) con escaneos de seguridad. | Frontend funcional con datos reales y pipeline DevSecOps. | Axel (Frontend), Joseph (Seguridad), Francisco (CI/CD) |
| **Sprint 3: IA y Pulido Final** | 23 Oct - 05 Nov | Integración de Ollama + SQLCoder, endpoint Text-to-SQL, documentación final y pruebas de usuario. | MVP completo con módulo de IA y documentación. | Francisco (IA), Esteban (Backend), Juan (Pruebas) |
| **Sprint 4: Pruebas y Cierre** | 06 Nov - 19 Nov | Pruebas de aceptación, corrección de errores, preparación de demo final y documentación de lecciones aprendidas. | Producto final y presentación. | Todos |
| **Cierre del curso** | 20 Nov - 19 Dic | Entrega final, presentación ante el profesor y publicación en GitHub. | Repositorio completo y portafolio. | Todos |

---

## 🏗️ Arquitectura de la Solución

La arquitectura se basa en un stack **serverless moderno** que maximiza las capas gratuitas.

| Componente | Servicio | Capa Gratuita | Justificación |
| :--- | :--- | :--- | :--- |
| **Frontend** | **Vercel / Netlify** | 100 GB de ancho de banda, despliegues ilimitados. | CI/CD automático desde GitHub, CDN global y SSL gratuito. |
| **Backend API** | **GCP Cloud Run** | 2 millones de peticiones/mes, 360,000 GiB-s. | Contenedores serverless, escala a cero (costo $0 si no hay tráfico) y despliegue sencillo. |
| **Base de Datos** | **Supabase** | 500 MB de almacenamiento, 1 GB de archivos, 2 GB de ancho de banda. | PostgreSQL gestionado con API REST y autenticación integrada. Suficiente para el MVP. |
| **Infraestructura** | **Terraform** | Open-source. | Definición de toda la infraestructura en código. Despliegue reproducible y versionado. |
| **Kubernetes** | **Oracle Cloud Free Tier** | 4 OCPUs ARM, 24 GB RAM, 200 GB de almacenamiento. | Clúster real (K3s) para aprendizaje y para alojar servicios que no encajen en Cloud Run. |
| **CI/CD** | **GitHub Actions** | 2,000 minutos/mes para repositorios privados, gratis para públicos. | Pipeline de seguridad (SAST, DAST, SCA) y despliegue automatizado. |
| **IA Local** | **Ollama + SQLCoder** | Open-source, corre en tu máquina local. | Sin costos de API. Permite demostrar habilidades en IA aplicada. |

> **Diagrama de arquitectura:**  
> *(Insertar diagrama Mermaid o imagen en `/docs/architecture.png`)*

---

## 🗄️ Base de Datos

**Nota importante:** La base de datos SQL Server existente (documentada en el proyecto anterior) se toma **únicamente como referencia conceptual** para el diseño del nuevo esquema en PostgreSQL. **No se migrarán datos**. Se crearán datos de prueba (seed data) para el MVP.

**Entidades principales del nuevo esquema (PostgreSQL):**
- `persona`, `empleado`, `proveedor`, `rol`, `persona_rol`
- `orden_trabajo`, `estado_orden`, `tipo_tapizado`
- `material`, `tipo_material`, `inventario`, `proveedor_material`
- `orden_trabajo_empleado`, `orden_trabajo_material`
- `equipo_herramienta`, `asignacion_herramienta`
- `control_calidad`

**Scripts SQL:** En la carpeta `/database` se encuentran los scripts de creación y seed data.

---

## 🏃 Metodología Ágil (Scrum)

### Roles
- **Product Owner (PO):** [Nombre del integrante] – Define el backlog y prioriza.
- **Scrum Master (SM):** [Nombre del integrante] – Facilita ceremonias, elimina impedimentos.
- **Dev Team:** Los 5 integrantes, incluyendo a Francisco Aguilar como líder técnico.

### Ceremonias
- **Sprint Planning (Lunes):** Selección de User Stories del backlog.
- **Daily Scrum (Diario, 15 min):** ¿Qué hice ayer? ¿Qué haré hoy? ¿Impedimentos?
- **Sprint Review (Viernes):** Demostración del incremento funcional.
- **Sprint Retrospective (Viernes):** Análisis de mejoras y acciones.

### Artefactos
- **Product Backlog:** Lista priorizada de funcionalidades (GitHub Issues).
- **Sprint Backlog:** Subconjunto de items para el sprint.
- **Incremento:** Software funcional y probado al final de cada sprint.

### Plantillas

**User Story (GitHub Issue):**
```markdown
**Título:** Como [rol], quiero [acción] para [beneficio].

**Descripción:**
[Contexto y valor de negocio]

**Criterios de Aceptación:**
- [ ] Criterio 1
- [ ] Criterio 2...

**Definition of Done (DoD):**
- [ ] Código revisado por un par (Peer Review).
- [ ] Pruebas unitarias y de integración pasando (>80% coverage).
- [ ] Escaneo de seguridad (Gitleaks, pip-audit) sin hallazgos críticos.
- [ ] Funcionalidad desplegada en el entorno de staging.

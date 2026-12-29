import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import {
  date,
  projectDate,
  phaseLabels,
  priorityLabels,
  statusLabels,
  statusTone,
} from "@/lib/labels";
import AppShell from "../../components/AppShell";
import MarkdownPreview from "../../components/MarkdownPreview";
import {
  applyTemplate,
  createChangeRequest,
  createChecklistItem,
  createDeliverable,
  createFollowUp,
  createHistory,
  createResource,
  createTask,
  toggleChecklist,
  toggleTask,
  updateProjectPhase,
} from "../../actions";

const phases = Object.entries(phaseLabels);

export default async function ProjectDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [project, templates] = await Promise.all([
    db.project.findUnique({
      where: { id },
      include: {
        client: true,
        tasks: true,
        checklistItems: true,
        deliverables: true,
        followUps: true,
        changeRequests: true,
        resources: true,
        history: true,
      },
    }),
    db.checklistTemplate.findMany({ include: { items: true } }),
  ]);
  if (!project) notFound();
  const p = project as any;
  const total = p.tasks.length + p.checklistItems.length;
  const done =
    p.tasks.filter((task: any) => task.status === "DONE").length +
    p.checklistItems.filter((item: any) => item.completed).length;
  const progress = total ? Math.round((done / total) * 100) : 0;
  const serviceList = Array.isArray(p.services) ? p.services : [];
  return (
    <AppShell>
      <div className="content">
        <p className="back-link">
          <Link href="/proyectos">← Volver a proyectos</Link>
        </p>
        <div className="page-head detail-head">
          <div>
            <div className="eyebrow">{p.client.name}</div>
            <h1 className="title">{p.name}</h1>
            <p className="subtitle">
              {p.description ? "Descripción del proyecto" : "Sin descripción todavía."}
            </p>
            <div className="filters detail-pills">
              {serviceList.map((service: string) => (
                <span className="pill" key={service}>
                  {service}
                </span>
              ))}
            </div>
          </div>
          <span
            className={`pill ${statusTone[p.status as keyof typeof statusTone]}`}
          >
            {statusLabels[p.status as keyof typeof statusLabels]}
          </span>
        </div>
        <nav className="detail-tabs">
          <a className="active" href="#general">
            General
          </a>
          <a href="#trabajo">Trabajo</a>
          <a href="#recursos">Recursos</a>
          <a href="#historial">Historial</a>
        </nav>
        <section id="general" className="detail-section">
          <div className="grid stats detail-stats">
            <div className="card stat">
              <div>
                <p>Fase actual</p>
                <strong>
                  {phaseLabels[p.phase as keyof typeof phaseLabels]}
                </strong>
              </div>
              <span className="stat-icon">↗</span>
            </div>
            <div className="card stat">
              <div>
                <p>Prioridad</p>
                <strong>
                  {priorityLabels[p.priority as keyof typeof priorityLabels]}
                </strong>
              </div>
              <span className="stat-icon">!</span>
            </div>
            <div className="card stat">
              <div>
                <p>Progreso</p>
                <strong>{progress}%</strong>
                <small>
                  {done} de {total} ítems
                </small>
              </div>
              <span className="stat-icon">◔</span>
            </div>
          </div>
          <div className="detail-grid">
            <div className="card detail-card">
              <div className="card-heading">
                <div>
                  <h2 className="section-title">Fechas y fase</h2>
                  <p className="subtitle">
                    Actualiza la fase desde esta ficha.
                  </p>
                </div>
              </div>
              <div className="date-pair">
                <div>
                  <small>Inicio</small>
                  <strong>{projectDate(p.startDate)}</strong>
                </div>
                <div>
                  <small>Entrega</small>
                  <strong>{projectDate(p.dueDate)}</strong>
                </div>
              </div>
              <form action={updateProjectPhase} className="inline-form">
                <input type="hidden" name="projectId" value={p.id} />
                <select name="phase" defaultValue={p.phase}>
                  {phases.map(([key, label]) => (
                    <option value={key} key={key}>
                      {label}
                    </option>
                  ))}
                </select>
                <button className="btn ghost" type="submit">
                  Guardar fase
                </button>
              </form>
            </div>
            <div className="card detail-card">
              <h2 className="section-title">Descripción</h2>
              <MarkdownPreview
                value={
                  p.description ||
                  "Añade una descripción para documentar el objetivo y alcance del proyecto."
                }
              />
            </div>
          </div>
        </section>
        <section id="trabajo" className="detail-section">
          <div className="section-heading">
            <div>
              <h2 className="section-title">Trabajo</h2>
              <p className="subtitle">
                Tareas, checklists, entregables, seguimientos y cambios.
              </p>
            </div>
          </div>
          <div className="work-grid">
            <div className="card detail-card">
              <div className="card-heading">
                <h3>Tareas</h3>
                <details>
                  <summary className="btn lime small-btn">＋ Añadir</summary>
                  <form action={createTask} className="mini-form">
                    <input type="hidden" name="projectId" value={p.id} />
                    <input name="title" placeholder="Nueva tarea" required />
                    <select name="phase" defaultValue={p.phase}>
                      {phases.map(([key, label]) => (
                        <option value={key} key={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <input name="dueDate" type="date" />
                    <button className="btn" type="submit">
                      Guardar
                    </button>
                  </form>
                </details>
              </div>
              {p.tasks.length ? (
                p.tasks.map((task: any) => (
                  <form className="work-row" action={toggleTask} key={task.id}>
                    <button
                      type="submit"
                      className={`check ${task.status === "DONE" ? "checked" : ""}`}
                      aria-label={
                        task.status === "DONE"
                          ? "Marcar pendiente"
                          : "Completar tarea"
                      }
                    >
                      {task.status === "DONE" ? "✓" : ""}
                    </button>
                    <span className={task.status === "DONE" ? "completed" : ""}>
                      {task.title}
                      <small>
                        {phaseLabels[task.phase as keyof typeof phaseLabels]}
                        {task.dueDate ? ` · vence ${projectDate(task.dueDate)}` : ""}
                      </small>
                    </span>
                    <input type="hidden" name="id" value={task.id} />
                  </form>
                ))
              ) : (
                <div className="empty compact-empty">
                  No hay tareas todavía.
                </div>
              )}
            </div>
            <div className="card detail-card">
              <div className="card-heading">
                <h3>Checklists</h3>
                <details>
                  <summary className="btn lime small-btn">
                    ＋ Aplicar plantilla
                  </summary>
                  <form action={applyTemplate} className="mini-form">
                    <input type="hidden" name="projectId" value={p.id} />
                    <select name="templateId" required>
                      <option value="">Selecciona plantilla</option>
                      {templates.map((template: any) => (
                        <option key={template.id} value={template.id}>
                          {template.name}
                        </option>
                      ))}
                    </select>
                    <select name="phase" defaultValue={p.phase}>
                      {phases.map(([key, label]) => (
                        <option value={key} key={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <button className="btn" type="submit">
                      Aplicar
                    </button>
                  </form>
                </details>
              </div>
              <details className="add-line">
                <summary>＋ Añadir ítem manual</summary>
                <form action={createChecklistItem} className="mini-form">
                  <input type="hidden" name="projectId" value={p.id} />
                  <input name="title" placeholder="Nuevo ítem" required />
                  <select name="phase" defaultValue={p.phase}>
                    {phases.map(([key, label]) => (
                      <option value={key} key={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <button className="btn" type="submit">
                    Guardar
                  </button>
                </form>
              </details>
              {p.checklistItems.length ? (
                p.checklistItems.map((item: any) => (
                  <form
                    className="work-row"
                    action={toggleChecklist}
                    key={item.id}
                  >
                    <button
                      type="submit"
                      className={`check ${item.completed ? "checked" : ""}`}
                      aria-label={
                        item.completed
                          ? "Marcar pendiente"
                          : "Completar checklist"
                      }
                    >
                      {item.completed ? "✓" : ""}
                    </button>
                    <span className={item.completed ? "completed" : ""}>
                      {item.title}
                      <small>
                        {phaseLabels[item.phase as keyof typeof phaseLabels]}
                      </small>
                    </span>
                    <input type="hidden" name="id" value={item.id} />
                  </form>
                ))
              ) : (
                <div className="empty compact-empty">
                  Aplica una plantilla para iniciar.
                </div>
              )}
            </div>
          </div>
          <div className="work-grid">
            <div className="card detail-card">
              <div className="card-heading">
                <h3>Entregables</h3>
                <details>
                  <summary className="btn lime small-btn">＋ Añadir</summary>
                  <form action={createDeliverable} className="mini-form">
                    <input type="hidden" name="projectId" value={p.id} />
                    <input
                      name="name"
                      placeholder="Nombre del entregable"
                      required
                    />
                    <input
                      name="url"
                      type="url"
                      placeholder="https://enlace.com"
                    />
                    <input name="dueDate" type="date" />
                    <button className="btn" type="submit">
                      Guardar
                    </button>
                  </form>
                </details>
              </div>
              {p.deliverables.length ? (
                p.deliverables.map((deliverable: any) => (
                  <div className="resource-row" key={deliverable.id}>
                    <strong>{deliverable.name}</strong>
                    <span>
                      {deliverable.dueDate
                        ? projectDate(deliverable.dueDate)
                        : "Sin fecha"}
                    </span>
                    {deliverable.url && (
                      <a
                        href={deliverable.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Abrir ↗
                      </a>
                    )}
                  </div>
                ))
              ) : (
                <div className="empty compact-empty">
                  No hay entregables registrados.
                </div>
              )}
            </div>
            <div className="card detail-card">
              <div className="card-heading">
                <h3>Seguimientos</h3>
                <details>
                  <summary className="btn lime small-btn">＋ Añadir</summary>
                  <form action={createFollowUp} className="mini-form">
                    <input type="hidden" name="projectId" value={p.id} />
                    <input
                      name="title"
                      placeholder="Llamada con cliente"
                      required
                    />
                    <input name="date" type="datetime-local" required />
                    <textarea name="notes" placeholder="Notas" rows={2} />
                    <button className="btn" type="submit">
                      Guardar
                    </button>
                  </form>
                </details>
              </div>
              {p.followUps.length ? (
                p.followUps.map((followUp: any) => (
                  <div className="resource-row" key={followUp.id}>
                    <strong>{followUp.title}</strong>
                    <span>{date(followUp.date)}</span>
                  </div>
                ))
              ) : (
                <div className="empty compact-empty">No hay seguimientos.</div>
              )}
            </div>
          </div>
          <div className="card detail-card">
            <div className="card-heading">
              <h3>Solicitudes de cambio</h3>
              <details>
                <summary className="btn lime small-btn">＋ Añadir</summary>
                <form action={createChangeRequest} className="mini-form">
                  <input type="hidden" name="projectId" value={p.id} />
                  <input
                    name="title"
                    placeholder="Título de la solicitud"
                    required
                  />
                  <textarea
                    name="description"
                    placeholder="Descripción"
                    rows={2}
                  />
                  <button className="btn" type="submit">
                    Guardar
                  </button>
                </form>
              </details>
            </div>
            {p.changeRequests.length ? (
              p.changeRequests.map((request: any) => (
                <div className="resource-row" key={request.id}>
                  <strong>{request.title}</strong>
                  <span className="pill amber">{request.status}</span>
                </div>
              ))
            ) : (
              <div className="empty compact-empty">
                No hay solicitudes de cambio.
              </div>
            )}
          </div>
        </section>
        <section id="recursos" className="detail-section">
          <div className="card detail-card">
            <div className="card-heading">
              <div>
                <h2 className="section-title">Recursos</h2>
                <p className="subtitle">
                  Notas, enlaces y referencias sin guardar contraseñas ni
                  tokens.
                </p>
              </div>
              <details>
                <summary className="btn lime small-btn">
                  ＋ Añadir recurso
                </summary>
                <form action={createResource} className="mini-form">
                  <input type="hidden" name="projectId" value={p.id} />
                  <select name="type">
                    <option value="NOTE">Nota</option>
                    <option value="LINK">Enlace</option>
                    <option value="ACCESS">Referencia de acceso</option>
                  </select>
                  <input name="title" placeholder="Título" required />
                  <input name="value" placeholder="Contenido o enlace" />
                  <input name="platform" placeholder="Plataforma" />
                  <input
                    name="accountIdentifier"
                    placeholder="Identificador o rol"
                  />
                  <input
                    name="passwordManagerUrl"
                    type="url"
                    placeholder="Enlace al gestor de contraseñas"
                  />
                  <button className="btn" type="submit">
                    Guardar
                  </button>
                </form>
              </details>
            </div>
            {p.resources.length ? (
              p.resources.map((resource: any) => (
                <div className="resource-row" key={resource.id}>
                  <div>
                    <strong>{resource.title}</strong>
                    <small>
                      {resource.platform || resource.type}
                      {resource.accountIdentifier
                        ? ` · ${resource.accountIdentifier}`
                        : ""}
                    </small>
                  </div>
                  {resource.value && (
                    <a
                      href={
                        resource.value.startsWith("http")
                          ? resource.value
                          : undefined
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      {resource.value}
                    </a>
                  )}
                </div>
              ))
            ) : (
              <div className="empty">No hay recursos registrados.</div>
            )}
          </div>
        </section>
        <section id="historial" className="detail-section">
          <div className="card detail-card">
            <div className="card-heading">
              <div>
                <h2 className="section-title">Historial</h2>
                <p className="subtitle">
                  Actividad automática y avances manuales.
                </p>
              </div>
              <details>
                <summary className="btn lime small-btn">
                  ＋ Añadir avance
                </summary>
                <form action={createHistory} className="mini-form">
                  <input type="hidden" name="projectId" value={p.id} />
                  <input name="date" type="datetime-local" />
                  <textarea
                    name="description"
                    placeholder="Describe el avance"
                    rows={3}
                    required
                  />
                  <button className="btn" type="submit">
                    Guardar avance
                  </button>
                </form>
              </details>
            </div>
            {p.history.length ? (
              p.history
                .sort(
                  (a: any, b: any) =>
                    new Date(b.date).getTime() - new Date(a.date).getTime(),
                )
                .map((history: any) => (
                  <div className="history-row" key={history.id}>
                    <span className="history-dot" />
                    <div>
                      <strong>{history.description}</strong>
                      <small>
                        {date(history.date)} · {history.type}
                      </small>
                    </div>
                  </div>
                ))
            ) : (
              <div className="empty">Aún no hay actividad.</div>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

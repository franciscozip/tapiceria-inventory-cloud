import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, CalendarDays, CheckCircle2, Pencil, Plus, Search, UserRound } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { supabase } from "../lib/supabase";

type Row = Record<string, unknown>;

const field = (row: Row | undefined, name: string) =>
  row?.[name] as unknown;

const text = (value: unknown) =>
  typeof value === "string" || typeof value === "number" ? String(value) : "";

function displayDate(value: unknown) {
  if (typeof value !== "string" || !value) return "Sin definir";
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("es-CR");
}

function getValue(row: Row, names: string[]) {
  for (const name of names) {
    const value = row[name];
    if (value !== undefined && value !== null) return value;
  }
  return undefined;
}

export default function WorkOrdersPage() {
  const { role } = useAuth();
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const isCreate = location.pathname.endsWith("/nueva");
  const isEdit = location.pathname.endsWith("/editar");
  const canWrite = role === "admin" || role === "supervisor";
  const canRegisterConsumption = role === "admin" || role === "bodega";
  const canManageQuotes = role === "admin";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [orders, setOrders] = useState<Row[]>([]);
  const [statuses, setStatuses] = useState<Row[]>([]);
  const [people, setPeople] = useState<Row[]>([]);
  const [employees, setEmployees] = useState<Row[]>([]);
  const [employeePeople, setEmployeePeople] = useState<Row[]>([]);
  const [serviceTypes, setServiceTypes] = useState<Row[]>([]);
  const [upholsteryTypes, setUpholsteryTypes] = useState<Row[]>([]);
  const [products, setProducts] = useState<Row[]>([]);
  const [quotes, setQuotes] = useState<Row[]>([]);
  const [materials, setMaterials] = useState<Row[]>([]);
  const [search, setSearch] = useState("");
  const [responsibleFilter, setResponsibleFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Row | null>(null);
  const [orderMaterials, setOrderMaterials] = useState<Row[]>([]);
  const [assignments, setAssignments] = useState<Row[]>([]);
  const [quality, setQuality] = useState<Row[]>([]);
  const [history, setHistory] = useState<Row[]>([]);
  const [historyStates, setHistoryStates] = useState<Row[]>([]);

  const loadKanban = useCallback(async () => {
    const client = supabase;
    if (!client) {
      setError("La conexión con Supabase no está configurada.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const quoteQuery = canManageQuotes
        ? client.from("solicitud_cotizacion").select("*")
        : Promise.resolve({ data: [] as Row[], error: null });
      const [
        statusResponse,
        orderResponse,
        peopleResponse,
        employeeResponse,
        employeePeopleResponse,
        serviceResponse,
        upholsteryResponse,
        productResponse,
        quoteResponse,
        materialResponse,
      ] = await Promise.all([
        client.from("estadoorden").select("*").order("id_estado"),
        client.from("ordentrabajo").select("*").order("fecha_creacion", { ascending: false }),
        client.from("persona").select("*").order("nombre"),
        client.from("empleado").select("*"),
        client.from("persona").select("*"),
        client.from("tipo_servicio").select("*").order("nombre"),
        client.from("tipotapizado").select("*").order("nombre"),
        client.from("producto").select("*").order("nombre"),
        quoteQuery,
        client.from("material").select("*").order("nombre"),
      ]);
      for (const response of [
        statusResponse, orderResponse, peopleResponse, employeeResponse,
        employeePeopleResponse, serviceResponse, upholsteryResponse, productResponse,
        quoteResponse, materialResponse,
      ]) {
        if (response.error) throw response.error;
      }
      setStatuses((statusResponse.data ?? []) as Row[]);
      setOrders((orderResponse.data ?? []) as Row[]);
      setPeople((peopleResponse.data ?? []) as Row[]);
      setEmployees((employeeResponse.data ?? []) as Row[]);
      setEmployeePeople((employeePeopleResponse.data ?? []) as Row[]);
      setServiceTypes((serviceResponse.data ?? []) as Row[]);
      setUpholsteryTypes((upholsteryResponse.data ?? []) as Row[]);
      setProducts((productResponse.data ?? []) as Row[]);
      setQuotes((quoteResponse.data ?? []) as Row[]);
      setMaterials((materialResponse.data ?? []) as Row[]);
    } catch (caught) {
      setError(caught instanceof Error
        ? `No fue posible cargar las órdenes: ${caught.message}`
        : "No fue posible cargar las órdenes. Comprueba la conexión o tus permisos.");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [canManageQuotes]);

  const loadDetail = useCallback(async (orderId: number) => {
    const client = supabase;
    if (!client) {
      setError("La conexión con Supabase no está configurada.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const quoteQuery = canManageQuotes
        ? client.from("solicitud_cotizacion").select("*")
        : Promise.resolve({ data: [] as Row[], error: null });
      const [
        orderResponse,
        peopleResponse,
        employeeResponse,
        employeePeopleResponse,
        serviceResponse,
        upholsteryResponse,
        productResponse,
        quoteResponse,
        materialResponse,
        consumedResponse,
        assignmentsResponse,
        qualityResponse,
        historyResponse,
        statusResponse,
      ] = await Promise.all([
        client.from("ordentrabajo").select("*").eq("id_orden", orderId).maybeSingle(),
        client.from("persona").select("*"),
        client.from("empleado").select("*"),
        client.from("persona").select("*"),
        client.from("tipo_servicio").select("*"),
        client.from("tipotapizado").select("*"),
        client.from("producto").select("*"),
        quoteQuery,
        client.from("material").select("*"),
        client.from("ordentrabajo_material").select("*").eq("id_orden", orderId),
        client.from("ordentrabajo_empleado").select("*").eq("id_orden", orderId),
        client.from("controlcalidad").select("*").eq("id_orden", orderId),
        client.from("ordentrabajo_historial").select("*").eq("id_orden", orderId).order("fecha_cambio"),
        client.from("estadoorden").select("*").order("id_estado"),
      ]);
      for (const response of [
        orderResponse, peopleResponse, employeeResponse, employeePeopleResponse,
        serviceResponse, upholsteryResponse, productResponse, quoteResponse,
        materialResponse, consumedResponse, assignmentsResponse, qualityResponse,
        historyResponse, statusResponse,
      ]) {
        if (response.error) throw response.error;
      }
      if (!orderResponse.data) {
        setError("La orden solicitada no existe o no tienes permiso para verla.");
        setSelectedOrder(null);
        return;
      }
      setSelectedOrder(orderResponse.data as Row);
      setPeople((peopleResponse.data ?? []) as Row[]);
      setEmployees((employeeResponse.data ?? []) as Row[]);
      setEmployeePeople((employeePeopleResponse.data ?? []) as Row[]);
      setServiceTypes((serviceResponse.data ?? []) as Row[]);
      setUpholsteryTypes((upholsteryResponse.data ?? []) as Row[]);
      setProducts((productResponse.data ?? []) as Row[]);
      setQuotes((quoteResponse.data ?? []) as Row[]);
      setMaterials((materialResponse.data ?? []) as Row[]);
      setOrderMaterials((consumedResponse.data ?? []) as Row[]);
      setAssignments((assignmentsResponse.data ?? []) as Row[]);
      setQuality((qualityResponse.data ?? []) as Row[]);
      setHistory((historyResponse.data ?? []) as Row[]);
      setHistoryStates((statusResponse.data ?? []) as Row[]);
      setStatuses((statusResponse.data ?? []) as Row[]);
    } catch (caught) {
      setError(caught instanceof Error
        ? `No fue posible cargar el detalle: ${caught.message}`
        : "No fue posible cargar el detalle. Comprueba la conexión o tus permisos.");
      setSelectedOrder(null);
    } finally {
      setLoading(false);
    }
  }, [canManageQuotes]);

  useEffect(() => {
    if (id) {
      const orderId = Number(id);
      if (Number.isFinite(orderId)) void loadDetail(orderId);
      else setLoading(false);
    } else {
      void loadKanban();
    }
  }, [id, loadKanban, loadDetail]);

  const peopleById = useMemo(() =>
    new Map(people.map((person) => [text(person.id_persona), person])), [people]);
  const employeesById = useMemo(() =>
    new Map(employees.map((employee) => [text(employee.id_empleado), employee])), [employees]);
  const employeePeopleById = useMemo(() =>
    new Map(employeePeople.map((person) => [text(person.id_persona), person])), [employeePeople]);
  const statusName = (statusId: unknown) =>
    statuses.find((status) => text(status.id_estado) === text(statusId))?.nombre;
  const historyStatusName = (statusId: unknown) =>
    historyStates.find((status) => text(status.id_estado) === text(statusId))?.nombre;

  const moveOrder = async (orderId: number, statusId: number) => {
    if (!canWrite || !supabase) return;
    const previous = orders.map((order) => ({ ...order }));
    setOrders((current) => current.map((order) =>
      text(order.id_orden) === text(orderId) ? { ...order, id_estado: statusId } : order));
    setError("");
    const { error: updateError } = await supabase
      .from("ordentrabajo")
      .update({ id_estado: statusId })
      .eq("id_orden", orderId);
    if (updateError) {
      setOrders(previous);
      setError("No fue posible mover la orden. Se restauró su columna anterior.");
    }
  };

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return orders.filter((order) => {
      const person = peopleById.get(text(order.id_cliente));
      const employee = employeesById.get(text(order.id_responsable));
      const employeePerson = employee
        ? employeePeopleById.get(text(employee.id_persona))
        : undefined;
      const customerName = `${text(person?.nombre)} ${text(person?.apellido1)} ${text(order.codigo_orden)}`.toLocaleLowerCase();
      const matchesSearch = !term || customerName.includes(term);
      const matchesResponsible = !responsibleFilter ||
        text(order.id_responsable) === responsibleFilter;
      const matchesService = !serviceFilter ||
        text(order.id_tipo_servicio) === serviceFilter;
      const matchesTextResponsible = responsibleFilter
        ? text(order.id_responsable) === responsibleFilter
        : true;
      return matchesSearch && matchesResponsible && matchesTextResponsible && matchesService;
    });
  }, [orders, peopleById, employeesById, employeePeopleById, search, responsibleFilter, serviceFilter]);

  if (!id) {
    return (
      <div>
        <section className="page-heading">
          <div><p>Taller</p><h1>Órdenes de trabajo</h1></div>
          {canWrite && <Link className="primary-button compact button-link" to="/admin/ordenes/nueva"><Plus size={18} /> Crear orden</Link>}
        </section>
        <section className="panel">
          <div className="order-filters">
            <label className="search-field"><span className="sr-only">Buscar por código o cliente</span><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar código o cliente" /></label>
            <label><span>Responsable</span><select value={responsibleFilter} onChange={(event) => setResponsibleFilter(event.target.value)}><option value="">Todos</option>{employees.map((employee) => {
              const person = employeePeopleById.get(text(employee.id_persona));
              return <option key={text(employee.id_empleado)} value={text(employee.id_empleado)}>{text(person?.nombre)} {text(person?.apellido1)}</option>;
            })}</select></label>
            <label><span>Tipo de servicio</span><select value={serviceFilter} onChange={(event) => setServiceFilter(event.target.value)}><option value="">Todos</option>{serviceTypes.map((service) => <option key={text(service.id_tipo_servicio)} value={text(service.id_tipo_servicio)}>{text(service.nombre)}</option>)}</select></label>
          </div>
          {loading && <div className="empty-state" role="status">Cargando órdenes...</div>}
          {!loading && error && <div className="inventory-state"><p role="alert">{error}</p><button type="button" className="secondary-button" onClick={() => void loadKanban()}>Reintentar</button></div>}
          {!loading && !error && orders.length === 0 && <div className="empty-state"><h2>Sin órdenes</h2><p>No hay órdenes de trabajo registradas.</p></div>}
          {!loading && !error && orders.length > 0 && filteredOrders.length === 0 && <div className="empty-state"><h2>Sin resultados</h2><p>No hay órdenes que coincidan con los filtros.</p></div>}
          {!loading && !error && orders.length > 0 && (
            <div className="kanban-board" aria-label="Tablero de órdenes de trabajo">
              {statuses.map((status) => {
                const statusId = text(status.id_estado);
                const columnOrders = filteredOrders.filter((order) => text(order.id_estado) === statusId);
                return (
                  <section
                    className="kanban-column"
                    key={statusId}
                    onDragOver={(event) => canWrite && event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      if (!canWrite) return;
                      const orderId = Number(event.dataTransfer.getData("text/work-order"));
                      if (Number.isFinite(orderId)) void moveOrder(orderId, Number(statusId));
                    }}
                  >
                    <header><h2>{text(status.nombre)}</h2><span>{columnOrders.length}</span></header>
                    <div className="kanban-cards">
                      {columnOrders.map((order) => {
                        const person = peopleById.get(text(order.id_cliente));
                        const employee = employeesById.get(text(order.id_responsable));
                        const responsiblePerson = employee
                          ? employeePeopleById.get(text(employee.id_persona))
                          : undefined;
                        const service = serviceTypes.find((item) =>
                          text(item.id_tipo_servicio) === text(order.id_tipo_servicio));
                        const estimated = typeof order.fecha_fin_estimada === "string"
                          ? order.fecha_fin_estimada
                          : "";
                        const isClosed = /entreg|cerrad|finaliz|complet/i.test(text(status.nombre));
                        const expired = Boolean(estimated) &&
                          new Date(`${estimated}T23:59:59`).getTime() < Date.now() &&
                          !isClosed;
                        return (
                          <article
                            className="kanban-card"
                            key={text(order.id_orden)}
                            draggable={canWrite}
                            onDragStart={(event) => {
                              event.dataTransfer.effectAllowed = "move";
                              event.dataTransfer.setData("text/work-order", text(order.id_orden));
                            }}
                            onClick={() => navigate(`/admin/ordenes/${text(order.id_orden)}`)}
                          >
                            <div className="kanban-card-heading">
                              <strong>{text(order.codigo_orden) || `Orden #${text(order.id_orden)}`}</strong>
                              {text(order.prioridad) && <span className={`priority priority-${text(order.prioridad).toLocaleLowerCase()}`}>{text(order.prioridad)}</span>}
                            </div>
                            <p className="kanban-client">{text(person?.nombre)} {text(person?.apellido1)}</p>
                            <p>{text(service?.nombre) || "Servicio sin definir"}</p>
                            <p className="kanban-description">{text(order.descripcion) || "Sin descripción"}</p>
                            {responsiblePerson && <p className="kanban-responsible"><UserRound size={15} /> {text(responsiblePerson.nombre)} {text(responsiblePerson.apellido1)}</p>}
                            <p className={expired ? "kanban-date overdue" : "kanban-date"}><CalendarDays size={15} /> {expired && <AlertTriangle size={15} />} {expired ? "Vencida · " : ""}{displayDate(order.fecha_fin_estimada)}</p>
                            {canWrite && (
                              <label className="move-menu" onClick={(event) => event.stopPropagation()}>
                                <span>Mover a…</span>
                                <select
                                  aria-label={`Mover ${text(order.codigo_orden) || `orden ${text(order.id_orden)}`} a otra columna`}
                                  value={statusId}
                                  onChange={(event) => {
                                    void moveOrder(Number(order.id_orden), Number(event.target.value));
                                  }}
                                >
                                  {statuses.map((target) => <option key={text(target.id_estado)} value={text(target.id_estado)}>{text(target.nombre)}</option>)}
                                </select>
                              </label>
                            )}
                          </article>
                        );
                      })}
                      {columnOrders.length === 0 && <p className="kanban-empty">Sin órdenes</p>}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </section>
      </div>
    );
  }

  if (isCreate || isEdit) {
    return <OrderForm
      mode={isEdit ? "edit" : "create"}
      orderId={isEdit ? Number(id) : undefined}
      canWrite={canWrite}
      people={people}
      employees={employees}
      employeePeople={employeePeople}
      serviceTypes={serviceTypes}
      upholsteryTypes={upholsteryTypes}
      products={products}
      quotes={canManageQuotes ? quotes : []}
      canManageQuotes={canManageQuotes}
      statuses={statuses}
      selectedOrder={selectedOrder}
      locationState={location.state}
      onSaved={(orderId) => navigate(`/admin/ordenes/${orderId}`)}
      onCancel={() => navigate(isEdit && id ? `/admin/ordenes/${id}` : "/admin/ordenes")}
      loadDetail={loadDetail}
      loadKanban={loadKanban}
    />;
  }

  return (
    <OrderDetail
      order={selectedOrder}
      loading={loading}
      error={error}
      canWrite={canWrite}
      canRegisterConsumption={canRegisterConsumption}
      canManageQuotes={canManageQuotes}
      people={people}
      employees={employees}
      employeePeople={employeePeople}
      serviceTypes={serviceTypes}
      upholsteryTypes={upholsteryTypes}
      products={products}
      quotes={canManageQuotes ? quotes : []}
      materials={materials}
      consumed={orderMaterials}
      assignments={assignments}
      quality={quality}
      history={history}
      statuses={statuses}
      historyStatusName={historyStatusName}
      onReload={() => id && void loadDetail(Number(id))}
      onBack={() => navigate("/admin/ordenes")}
    />
  );
}

interface FormProps {
  mode: "create" | "edit";
  orderId?: number;
  canWrite: boolean;
  people: Row[];
  employees: Row[];
  employeePeople: Row[];
  serviceTypes: Row[];
  upholsteryTypes: Row[];
  products: Row[];
  quotes: Row[];
  canManageQuotes: boolean;
  statuses: Row[];
  selectedOrder: Row | null;
  locationState: unknown;
  onSaved: (orderId: number) => void;
  onCancel: () => void;
  loadDetail: (orderId: number) => Promise<void>;
  loadKanban: () => Promise<void>;
}

function OrderForm(props: FormProps) {
  const state = props.locationState as Row | null;
  const quote = props.canManageQuotes && props.mode === "create" && state?.quote
    ? state.quote as Row
    : null;
  const order = props.selectedOrder;
  const [loading, setLoading] = useState(props.mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [quickPerson, setQuickPerson] = useState(false);
  const [personSearch, setPersonSearch] = useState("");
  const [clientId, setClientId] = useState("");
  const [cedula, setCedula] = useState("");
  const quoteName = quote ? text(quote.nombre_cliente).trim().split(/\s+/) : [];
  const [nombre, setNombre] = useState(quoteName[0] ?? "");
  const [apellido1, setApellido1] = useState(quoteName[1] ?? "");
  const [apellido2, setApellido2] = useState("");
  const [telefono, setTelefono] = useState(text(quote?.telefono));
  const [serviceId, setServiceId] = useState(text(quote?.tipo_solicitud ? "" : getValue(order ?? {}, ["id_tipo_servicio"])));
  const [upholsteryId, setUpholsteryId] = useState(text(getValue(order ?? {}, ["id_tipo_tapizado"])));
  const [productId, setProductId] = useState(text(quote?.id_producto ?? getValue(order ?? {}, ["id_producto"])));
  const [quoteId, setQuoteId] = useState(text(quote?.id_cotizacion));
  const [responsibleId, setResponsibleId] = useState(text(getValue(order ?? {}, ["id_responsable"])));
  const [startDate, setStartDate] = useState(text(getValue(order ?? {}, ["fecha_inicio"])));
  const [estimatedDate, setEstimatedDate] = useState(text(getValue(order ?? {}, ["fecha_fin_estimada"])));
  const [priority, setPriority] = useState(text(getValue(order ?? {}, ["prioridad"])) || "");
  const [description, setDescription] = useState(text(getValue(order ?? {}, ["descripcion"])));
  const [observations, setObservations] = useState(text(getValue(order ?? {}, ["observaciones"])));

  useEffect(() => {
    if (props.mode === "edit" && props.orderId) void props.loadDetail(props.orderId);
  }, [props.mode, props.orderId, props.loadDetail]);

  useEffect(() => {
    if (props.selectedOrder && props.mode === "edit") {
      const data = props.selectedOrder;
      setClientId(text(getValue(data, ["id_cliente"])));
      setServiceId(text(getValue(data, ["id_tipo_servicio"])));
      setUpholsteryId(text(getValue(data, ["id_tipo_tapizado"])));
      setProductId(text(getValue(data, ["id_producto"])));
      setQuoteId(text(getValue(data, ["id_cotizacion"])));
      setResponsibleId(text(getValue(data, ["id_responsable"])));
      setStartDate(text(getValue(data, ["fecha_inicio"])));
      setEstimatedDate(text(getValue(data, ["fecha_fin_estimada"])));
      setPriority(text(getValue(data, ["prioridad"])));
      setDescription(text(getValue(data, ["descripcion"])));
      setObservations(text(getValue(data, ["observaciones"])));
      setLoading(false);
    }
  }, [props.selectedOrder, props.mode]);

  if (!props.canWrite) {
    return <div className="standalone-card"><h1>Acceso denegado</h1><p>Solo administradores y supervisores pueden crear o editar órdenes.</p><button className="secondary-button" type="button" onClick={props.onCancel}>Volver</button></div>;
  }

  const employeePeopleById = new Map(props.employeePeople.map((person) =>
    [text(person.id_persona), person]));
  const filteredPeople = props.people.filter((person) => {
    const term = personSearch.trim().toLocaleLowerCase();
    return !term || `${text(person.nombre)} ${text(person.apellido1)} ${text(person.cedula)} ${text(person.telefono)}`.toLocaleLowerCase().includes(term);
  });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) {
      setError("La conexión con Supabase no está configurada.");
      return;
    }
    if (!clientId && !quickPerson) {
      setError("Selecciona un cliente o crea una persona rápida.");
      return;
    }
    if (!serviceId || !upholsteryId) {
      setError("Selecciona el tipo de servicio y el tipo de tapizado.");
      return;
    }
    if (!window.confirm(props.mode === "edit" ? "¿Guardar los cambios de esta orden?" : "¿Confirmar la creación de esta orden?")) return;

    setSaving(true);
    setError("");
    try {
      let finalClientId = clientId;
      if (quickPerson) {
        if (!cedula.trim() || !nombre.trim() || !apellido1.trim()) {
          setError("Cédula, nombre y primer apellido son obligatorios.");
          setSaving(false);
          return;
        }
        const { data: person, error: personError } = await supabase
          .from("persona")
          .insert({
            cedula: cedula.trim(),
            nombre: nombre.trim(),
            apellido1: apellido1.trim(),
            apellido2: apellido2.trim() || null,
            telefono: telefono.trim() || null,
          })
          .select("id_persona")
          .single();
        if (personError) throw personError;
        finalClientId = text(person.id_persona);
      }

      const payload = {
        id_cliente: Number(finalClientId),
        id_tipo_servicio: Number(serviceId),
        id_tipo_tapizado: Number(upholsteryId),
        id_producto: productId ? Number(productId) : null,
        id_cotizacion: quoteId ? Number(quoteId) : null,
        id_responsable: responsibleId ? Number(responsibleId) : null,
        fecha_inicio: startDate || null,
        fecha_fin_estimada: estimatedDate || null,
        prioridad: priority || null,
        descripcion: description.trim(),
        observaciones: observations.trim() || null,
      };

      if (props.mode === "edit" && props.orderId) {
        const { id_cliente: _client, ...editablePayload } = payload;
        void _client;
        const { error: updateError } = await supabase
          .from("ordentrabajo")
          .update(editablePayload)
          .eq("id_orden", props.orderId);
        if (updateError) throw updateError;
        props.onSaved(props.orderId);
      } else {
        const firstStatus = [...props.statuses].sort((a, b) =>
          Number(a.id_estado) - Number(b.id_estado))[0];
        if (!firstStatus) throw new Error("No hay estados de orden configurados.");
        const { data: created, error: createError } = await supabase
          .from("ordentrabajo")
          .insert({ ...payload, id_estado: Number(firstStatus.id_estado) })
          .select("id_orden")
          .single();
        if (createError) throw createError;
        props.onSaved(Number(created.id_orden));
      }
    } catch (caught) {
      setError(caught instanceof Error
        ? `No fue posible guardar la orden: ${caught.message}`
        : "No fue posible guardar la orden. Comprueba la conexión o tus permisos.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="empty-state" role="status">Cargando formulario...</div>;

  return (
    <div>
      <section className="page-heading">
        <div><p>Taller</p><h1>{props.mode === "edit" ? "Editar orden" : "Crear orden"}</h1></div>
        <button type="button" className="secondary-button" onClick={props.onCancel}><ArrowLeft size={17} /> Cancelar</button>
      </section>
      {quote && <p className="proposal-note">Solicitud precargada: {text(quote.nombre_cliente)}. Revisa y confirma todos los datos antes de crear la orden.</p>}
      {error && <div className="alert error" role="alert">{error}</div>}
      <form className="panel order-form" onSubmit={submit}>
        {props.mode === "create" ? (
          <fieldset className="order-client-fieldset">
            <legend>Cliente</legend>
            <div className="choice-fieldset">
              <label className="radio-option"><input type="radio" checked={!quickPerson} onChange={() => setQuickPerson(false)} /> Persona existente</label>
              <label className="radio-option"><input type="radio" checked={quickPerson} onChange={() => setQuickPerson(true)} /> Crear persona rápida</label>
            </div>
            {!quickPerson ? (
              <>
                <label>Buscar persona<input value={personSearch} onChange={(event) => setPersonSearch(event.target.value)} placeholder="Nombre, cédula o teléfono" /></label>
                <label>Cliente existente
                  <select value={clientId} onChange={(event) => setClientId(event.target.value)} required>
                    <option value="">Seleccione una persona</option>
                    {filteredPeople.map((person) => <option key={text(person.id_persona)} value={text(person.id_persona)}>{text(person.nombre)} {text(person.apellido1)} — {text(person.cedula)}</option>)}
                  </select>
                </label>
              </>
            ) : (
              <div className="order-form-grid">
                <label>Cédula<input value={cedula} onChange={(event) => setCedula(event.target.value)} required /></label>
                <label>Nombre<input value={nombre || text(quote?.nombre_cliente).split(" ")[0]} onChange={(event) => setNombre(event.target.value)} required /></label>
                <label>Primer apellido<input value={apellido1} onChange={(event) => setApellido1(event.target.value)} required /></label>
                <label>Segundo apellido<input value={apellido2} onChange={(event) => setApellido2(event.target.value)} /></label>
                <label>Teléfono<input value={telefono} onChange={(event) => setTelefono(event.target.value)} /></label>
              </div>
            )}
          </fieldset>
        ) : (
          <div className="order-edit-client">
            <strong>Cliente</strong>
            <span>{text(props.people.find((person) => text(person.id_persona) === clientId)?.nombre)} {text(props.people.find((person) => text(person.id_persona) === clientId)?.apellido1)}</span>
            <p className="field-hint">PROPUESTA: el cliente no se cambia una vez la orden está en proceso.</p>
          </div>
        )}

        <div className="order-form-grid">
          <label>Tipo de servicio<select value={serviceId} onChange={(event) => setServiceId(event.target.value)} required><option value="">Seleccione</option>{props.serviceTypes.map((service) => <option key={text(service.id_tipo_servicio)} value={text(service.id_tipo_servicio)}>{text(service.nombre)}</option>)}</select></label>
          <label>Tipo de tapizado<select value={upholsteryId} onChange={(event) => setUpholsteryId(event.target.value)} required><option value="">Seleccione</option>{props.upholsteryTypes.map((type) => <option key={text(type.id_tipo_tapizado)} value={text(type.id_tipo_tapizado)}>{text(type.nombre)}</option>)}</select></label>
          <label>Producto relacionado (opcional)<select value={productId} onChange={(event) => setProductId(event.target.value)}><option value="">Sin producto</option>{props.products.map((product) => <option key={text(product.id_producto)} value={text(product.id_producto)}>{text(product.nombre)}</option>)}</select></label>
          {props.canManageQuotes && <label>Cotización de origen (opcional)<select value={quoteId} onChange={(event) => setQuoteId(event.target.value)}><option value="">Sin cotización</option>{props.quotes.map((quote) => <option key={text(quote.id_cotizacion)} value={text(quote.id_cotizacion)}>{text(quote.nombre_cliente)}</option>)}</select></label>}
          <label>Responsable<select value={responsibleId} onChange={(event) => setResponsibleId(event.target.value)}><option value="">Sin asignar</option>{props.employees.map((employee) => {
            const person = employeePeopleById.get(text(employee.id_persona));
            return <option key={text(employee.id_empleado)} value={text(employee.id_empleado)}>{text(person?.nombre)} {text(person?.apellido1)}</option>;
          })}</select></label>
          <label>Prioridad — propuesta<select value={priority} onChange={(event) => setPriority(event.target.value)}><option value="">Sin prioridad</option><option>Baja</option><option>Media</option><option>Alta</option></select></label>
          <label>Fecha de inicio<input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
          <label>Fecha de entrega estimada<input type="date" value={estimatedDate} onChange={(event) => setEstimatedDate(event.target.value)} /></label>
        </div>
        <label>Descripción<textarea value={description} onChange={(event) => setDescription(event.target.value)} required /></label>
        <label>Observaciones<textarea value={observations} onChange={(event) => setObservations(event.target.value)} /></label>
        <div className="form-actions">
          <button type="button" className="secondary-button" onClick={props.onCancel}>Cancelar</button>
          <button type="submit" className="primary-button" disabled={saving}>{saving ? "Guardando..." : props.mode === "edit" ? "Guardar" : "Crear orden"}</button>
        </div>
      </form>
    </div>
  );
}

interface DetailProps {
  order: Row | null;
  loading: boolean;
  error: string;
  canWrite: boolean;
  canRegisterConsumption: boolean;
  canManageQuotes: boolean;
  people: Row[];
  employees: Row[];
  employeePeople: Row[];
  serviceTypes: Row[];
  upholsteryTypes: Row[];
  products: Row[];
  quotes: Row[];
  materials: Row[];
  consumed: Row[];
  assignments: Row[];
  quality: Row[];
  history: Row[];
  statuses: Row[];
  historyStatusName: (statusId: unknown) => unknown;
  onReload: () => void;
  onBack: () => void;
}

function OrderDetail(props: DetailProps) {
  const [moving, setMoving] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [materialId, setMaterialId] = useState("");
  const [materialQuantity, setMaterialQuantity] = useState("");
  const [observation, setObservation] = useState("");
  const order = props.order;

  if (props.loading) return <div className="empty-state" role="status">Cargando detalle...</div>;
  if (props.error) return <div className="inventory-state"><p role="alert">{props.error}</p><button type="button" className="secondary-button" onClick={props.onReload}>Reintentar</button></div>;
  if (!order) return <div className="empty-state"><h2>Orden no encontrada</h2><button type="button" className="secondary-button" onClick={props.onBack}>Volver al tablero</button></div>;

  const customer = props.people.find((person) => text(person.id_persona) === text(order.id_cliente));
  const responsibleEmployee = props.employees.find((employee) => text(employee.id_empleado) === text(order.id_responsable));
  const responsiblePerson = responsibleEmployee
    ? props.employeePeople.find((person) => text(person.id_persona) === text(responsibleEmployee.id_persona))
    : undefined;
  const service = props.serviceTypes.find((item) => text(item.id_tipo_servicio) === text(order.id_tipo_servicio));
  const upholstery = props.upholsteryTypes.find((item) => text(item.id_tipo_tapizado) === text(order.id_tipo_tapizado));
  const product = props.products.find((item) => text(item.id_producto) === text(order.id_producto));
  const quote = props.quotes.find((item) => text(item.id_cotizacion) === text(order.id_cotizacion));
  const status = props.statuses.find((item) => text(item.id_estado) === text(order.id_estado));

  const changeStatus = async (statusId: number) => {
    if (!props.canWrite || !supabase) return;
    setMoving(true);
    setDetailError("");
    const { error: updateError } = await supabase
      .from("ordentrabajo")
      .update({ id_estado: statusId })
      .eq("id_orden", Number(order.id_orden));
    if (updateError) {
      setDetailError("No fue posible cambiar el estado. Inténtalo de nuevo.");
    } else {
      props.onReload();
    }
    setMoving(false);
  };

  const addConsumedMaterial = async (event: FormEvent) => {
    event.preventDefault();
    if (!props.canRegisterConsumption || !supabase) return;
    const quantity = Number(materialQuantity);
    if (!materialId || !Number.isFinite(quantity) || quantity <= 0) {
      setDetailError("La cantidad debe ser mayor que cero y el material es obligatorio.");
      return;
    }
    if (props.consumed.some((item) => text(item.id_material) === materialId)) {
      setDetailError("Este material ya fue registrado en la orden.");
      return;
    }
    setDetailError("");
    const { error: insertError } = await supabase
      .from("ordentrabajo_material")
      .insert({
        id_orden: Number(order.id_orden),
        id_material: Number(materialId),
        cantidad_consumida: quantity,
      });
    if (insertError) {
      setDetailError("No fue posible registrar el consumo.");
      return;
    }
    setMaterialId("");
    setMaterialQuantity("");
    props.onReload();
  };

  const addObservation = async (event: FormEvent) => {
    event.preventDefault();
    if (!props.canWrite || !supabase || !observation.trim()) return;
    setDetailError("");
    const nextObservation = [text(order.observaciones), observation.trim()].filter(Boolean).join("\n");
    const { error: updateError } = await supabase
      .from("ordentrabajo")
      .update({ observaciones: nextObservation })
      .eq("id_orden", Number(order.id_orden));
    if (updateError) {
      setDetailError("No fue posible agregar la observación.");
    } else {
      setObservation("");
      props.onReload();
    }
  };

  return (
    <div>
      <section className="page-heading">
        <div><p>Detalle de orden</p><h1>{text(order.codigo_orden) || `Orden #${text(order.id_orden)}`}</h1></div>
        <div className="heading-actions">
          <button type="button" className="secondary-button" onClick={props.onBack}><ArrowLeft size={17} /> Volver</button>
          {props.canWrite && <Link className="primary-button compact button-link" to={`/admin/ordenes/${text(order.id_orden)}/editar`}><Pencil size={17} /> Editar</Link>}
        </div>
      </section>
      {(props.error || detailError) && <div className="alert error" role="alert">{detailError || props.error}</div>}
      <section className="panel order-detail-header">
        <span className="status active">{text(status?.nombre) || "Estado sin definir"}</span>
        {props.canWrite && (
          <label>Cambiar estado
            <select
              aria-label="Cambiar estado"
              value={text(order.id_estado)}
              disabled={moving}
              onChange={(event) => void changeStatus(Number(event.target.value))}
            >
              {props.statuses.map((item) => <option key={text(item.id_estado)} value={text(item.id_estado)}>{text(item.nombre)}</option>)}
            </select>
          </label>
        )}
      </section>

      <section className="panel order-detail-section">
        <h2>Datos generales</h2>
        <dl className="inventory-details">
          <div><dt>Cliente</dt><dd>{text(customer?.nombre)} {text(customer?.apellido1)} {text(customer?.apellido2)}</dd></div>
          <div><dt>Tipo de servicio</dt><dd>{text(service?.nombre) || "Sin definir"}</dd></div>
          <div><dt>Tipo de tapizado</dt><dd>{text(upholstery?.nombre) || "Sin definir"}</dd></div>
          <div><dt>Producto relacionado</dt><dd>{text(product?.nombre) || "Sin producto"}</dd></div>
          {props.canManageQuotes && <div><dt>Cotización de origen</dt><dd>{text(quote?.nombre_cliente) || "Sin cotización"}</dd></div>}
          <div><dt>Fecha de inicio</dt><dd>{displayDate(order.fecha_inicio)}</dd></div>
          <div><dt>Entrega estimada</dt><dd>{displayDate(order.fecha_fin_estimada)}</dd></div>
          <div><dt>Fecha real de entrega</dt><dd>{displayDate(order.fecha_entrega_real)}</dd></div>
          <div><dt>Prioridad</dt><dd>{text(order.prioridad) || "Sin prioridad"}</dd></div>
          <div className="detail-wide"><dt>Descripción</dt><dd>{text(order.descripcion) || "Sin descripción"}</dd></div>
          <div className="detail-wide"><dt>Observaciones</dt><dd>{text(order.observaciones) || "Sin observaciones"}</dd></div>
        </dl>
        {props.canWrite && (
          <form className="order-observation-form" onSubmit={addObservation}>
            <label>Agregar observación<textarea value={observation} onChange={(event) => setObservation(event.target.value)} /></label>
            <button type="submit" className="secondary-button" disabled={!observation.trim()}>Agregar observación</button>
          </form>
        )}
      </section>

      <section className="panel order-detail-section">
        <h2>Responsable y personal asignado</h2>
        <p><strong>Responsable:</strong> {responsiblePerson ? `${text(responsiblePerson.nombre)} ${text(responsiblePerson.apellido1)}` : "Sin asignar"}</p>
        {props.assignments.length === 0 ? <p className="muted">No hay personal asignado.</p> : (
          <ul className="order-list">
            {props.assignments.map((assignment) => {
              const employee = props.employees.find((item) => text(item.id_empleado) === text(assignment.id_empleado));
              const person = employee
                ? props.employeePeople.find((item) => text(item.id_persona) === text(employee.id_persona))
                : undefined;
              return <li key={text(assignment.id_ote) || `${text(assignment.id_orden)}-${text(assignment.id_empleado)}`}><strong>{person ? `${text(person.nombre)} ${text(person.apellido1)}` : `Empleado #${text(assignment.id_empleado)}`}</strong>{assignment.rol ? ` — ${text(assignment.rol)}` : ""}</li>;
            })}
          </ul>
        )}
      </section>

      <section className="panel order-detail-section">
        <h2>Materiales consumidos</h2>
        <p className="proposal-note">Nota: registrar consumo no descuenta inventario automáticamente. Esta integración está pendiente de definir.</p>
        {props.consumed.length === 0 ? <p className="muted">No hay materiales registrados.</p> : (
          <ul className="order-list">
            {props.consumed.map((item) => {
              const material = props.materials.find((entry) => text(entry.id_material) === text(item.id_material));
              return <li key={text(item.id_otm) || `${text(item.id_orden)}-${text(item.id_material)}`}><strong>{text(material?.nombre) || `Material #${text(item.id_material)}`}</strong> — {text(item.cantidad_consumida)} {text(material?.unidad_medida)}</li>;
            })}
          </ul>
        )}
        {props.canRegisterConsumption && (
          <form className="order-material-form" onSubmit={addConsumedMaterial}>
            <label>Material<select value={materialId} onChange={(event) => setMaterialId(event.target.value)} required><option value="">Seleccione</option>{props.materials.map((material) => <option key={text(material.id_material)} value={text(material.id_material)}>{text(material.nombre)} ({text(material.unidad_medida)})</option>)}</select></label>
            <label>Cantidad<input type="number" min="0.01" step="0.01" value={materialQuantity} onChange={(event) => setMaterialQuantity(event.target.value)} required /></label>
            <button type="submit" className="secondary-button">Registrar consumo</button>
          </form>
        )}
      </section>

      <section className="panel order-detail-section">
        <h2>Control de calidad</h2>
        {props.quality.length === 0 ? <p className="muted">No hay registros de control de calidad.</p> : (
          <ul className="order-list">
            {props.quality.map((item) => <li key={text(item.id_control_calidad) || text(item.id_control)}>{Object.entries(item).filter(([key]) => key !== "id_orden").map(([key, value]) => <span key={key}><strong>{key.replace(/_/g, " ")}:</strong> {text(value)} </span>)}</li>)}
          </ul>
        )}
      </section>

      <section className="panel order-detail-section">
        <h2>Línea de tiempo</h2>
        {props.history.length === 0 ? <p className="muted">No hay cambios registrados en el historial.</p> : (
          <ol className="order-timeline">
            {[...props.history].sort((a, b) => text(a.fecha_cambio).localeCompare(text(b.fecha_cambio))).map((item) => (
              <li key={text(item.id_historial) || `${text(item.id_orden)}-${text(item.fecha_cambio)}`}>
                <span>{displayDate(item.fecha_cambio)}</span>
                <strong>{text(props.historyStatusName(item.id_estado_anterior)) || "Inicio"} → {text(props.historyStatusName(item.id_estado_nuevo)) || "Estado actualizado"}</strong>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import InventoryMovementDialog from "../components/InventoryMovementDialog";
import { formatInventoryDate, formatQuantity, MOVEMENT_SELECT, type InventoryMovement } from "../lib/inventory";
import { supabase } from "../lib/supabase";

interface MaterialOption {
  id_material: number;
  nombre: string;
}

const PAGE_SIZE = 20;

export default function InventoryMovementsPage() {
  const [searchParams] = useSearchParams();
  const { role } = useAuth();
  const [materials, setMaterials] = useState<MaterialOption[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [responsibles, setResponsibles] = useState<Record<string, string>>({});
  const [typeFilter, setTypeFilter] = useState("");
  const [materialFilter, setMaterialFilter] = useState(() => searchParams.get("material") ?? "");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showMovement, setShowMovement] = useState(false);
  const canWrite = role === "admin" || role === "bodega";
  const materialNames = useMemo(
    () => new Map(materials.map((material) => [material.id_material, material.nombre])),
    [materials],
  );
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const client = supabase;
    if (!client) {
      setError("La conexión con Supabase no está configurada.");
      setLoading(false);
      return;
    }
    if (dateFrom && dateTo && dateFrom > dateTo) {
      setError("La fecha inicial no puede ser posterior a la fecha final.");
      setLoading(false);
      return;
    }

    try {
      let request = client
        .from("movimiento_inventario")
        .select(MOVEMENT_SELECT, { count: "exact" })
        .order("fecha_movimiento", { ascending: false })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
      if (typeFilter) request = request.eq("tipo_movimiento", typeFilter);
      if (materialFilter) request = request.eq("id_material", Number(materialFilter));
      if (dateFrom) request = request.gte("fecha_movimiento", `${dateFrom}T00:00:00.000Z`);
      if (dateTo) request = request.lte("fecha_movimiento", `${dateTo}T23:59:59.999Z`);

      const [movementResponse, materialResponse] = await Promise.all([
        request,
        client.from("material").select("id_material,nombre").order("nombre"),
      ]);
      if (movementResponse.error) throw movementResponse.error;
      if (materialResponse.error) throw materialResponse.error;

      const rows = (movementResponse.data ?? []) as InventoryMovement[];
      const materialOptions = (materialResponse.data ?? []) as MaterialOption[];
      setMovements(rows);
      setMaterials(materialOptions);
      setTotal(movementResponse.count ?? 0);

      const userIds = [...new Set(rows.map((row) => row.id_usuario).filter((value): value is string => Boolean(value)))];
      const names: Record<string, string> = {};
      if (userIds.length > 0) {
        try {
          const { data: systemUsers, error: usersError } = await client
            .from("usuario_sistema")
            .select("id_usuario,id_persona")
            .in("id_usuario", userIds);
          if (!usersError && systemUsers) {
            const personIds = [...new Set(systemUsers.map((user) => user.id_persona).filter((value): value is number => typeof value === "number"))];
            const peopleById = new Map<number, string>();
            if (personIds.length > 0) {
              const { data: people, error: peopleError } = await client
                .from("persona")
                .select("id_persona,nombre,apellido1,apellido2")
                .in("id_persona", personIds);
              if (!peopleError && people) {
                for (const person of people) {
                  const name = [person.nombre, person.apellido1, person.apellido2].filter(Boolean).join(" ");
                  if (name) peopleById.set(person.id_persona, name);
                }
              }
            }
            for (const systemUser of systemUsers) {
              const personName = peopleById.get(systemUser.id_persona);
              if (personName) names[systemUser.id_usuario] = personName;
            }
          }
        } catch {
          // Responsible names are optional; the movement remains available without them.
        }
      }
      setResponsibles(names);
    } catch (caught) {
      setError(caught instanceof Error
        ? `No fue posible cargar los movimientos: ${caught.message}`
        : "No fue posible cargar los movimientos. Comprueba la conexión o tus permisos.");
      setMovements([]);
      setTotal(0);
      setResponsibles({});
    } finally {
      setLoading(false);
    }
  }, [typeFilter, materialFilter, dateFrom, dateTo, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const changeFilter = (setter: (value: string) => void, value: string) => {
    setPage(0);
    setter(value);
  };

  return (
    <div>
      <section className="page-heading">
        <div><p>Inventario</p><h1>Movimientos</h1></div>
        <div className="heading-actions">
          {canWrite && <button className="primary-button compact" type="button" onClick={() => setShowMovement(true)}><Plus size={18} /> Registrar movimiento</button>}
        </div>
      </section>

      {error && !loading && (
        <div className="panel inventory-state" role="alert">
          <p>{error}</p><button className="secondary-button" type="button" onClick={() => void load()}>Reintentar</button>
        </div>
      )}

      <section className="panel">
        <div className="inventory-filters movement-filters">
          <label>
            <span className="sr-only">Filtrar por tipo de movimiento</span>
            <select value={typeFilter} onChange={(event) => changeFilter(setTypeFilter, event.target.value)}>
              <option value="">Todos los tipos</option>
              <option value="ENTRADA">ENTRADA</option>
              <option value="SALIDA">SALIDA</option>
              <option value="AJUSTE">AJUSTE</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Filtrar por material</span>
            <select value={materialFilter} onChange={(event) => changeFilter(setMaterialFilter, event.target.value)}>
              <option value="">Todos los materiales</option>
              {materials.map((material) => <option key={material.id_material} value={material.id_material}>{material.nombre}</option>)}
            </select>
          </label>
          <label>Desde<input type="date" value={dateFrom} onChange={(event) => changeFilter(setDateFrom, event.target.value)} /></label>
          <label>Hasta<input type="date" value={dateTo} onChange={(event) => changeFilter(setDateTo, event.target.value)} /></label>
        </div>

        {loading && <div className="inventory-state" role="status">Cargando movimientos...</div>}
        {!loading && !error && movements.length === 0 && (
          <div className="empty-state"><h2>Sin movimientos</h2><p>No hay movimientos que coincidan con los filtros seleccionados.</p></div>
        )}
        {!loading && !error && movements.length > 0 && (
          <>
            <div className="table-wrap">
              <table>
                <thead><tr>
                  <th scope="col">Fecha</th><th scope="col">Material</th><th scope="col">Tipo</th>
                  <th scope="col">Cantidad</th><th scope="col">Motivo</th><th scope="col">Responsable</th>
                </tr></thead>
                <tbody>{movements.map((movement) => (
                  <tr key={movement.id_movimiento}>
                    <td>{formatInventoryDate(movement.fecha_movimiento)}</td>
                    <td>{materialNames.get(movement.id_material) ?? "—"}</td>
                    <td><span className="movement-type">{movement.tipo_movimiento}</span></td>
                    <td>{formatQuantity(movement.cantidad)}</td>
                    <td>{movement.motivo || "—"}</td>
                    <td>{movement.id_usuario ? responsibles[movement.id_usuario] ?? "—" : "—"}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <nav className="pagination" aria-label="Paginación de movimientos">
              <span>{total} movimiento{total === 1 ? "" : "s"} · Página {page + 1} de {totalPages}</span>
              <div>
                <button className="secondary-button" type="button" disabled={page === 0 || loading} onClick={() => setPage((value) => Math.max(0, value - 1))}>
                  <ArrowLeft size={16} /> Anterior
                </button>
                <button className="secondary-button" type="button" disabled={page + 1 >= totalPages || loading} onClick={() => setPage((value) => value + 1)}>
                  Siguiente <ArrowRight size={16} />
                </button>
              </div>
            </nav>
          </>
        )}
      </section>

      <InventoryMovementDialog
        open={showMovement}
        onClose={() => setShowMovement(false)}
        onSaved={() => { void load(); }}
      />
    </div>
  );
}

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import InventoryMovementDialog from "../components/InventoryMovementDialog";
import {
  attachInventoryRelations,
  formatQuantity,
  INVENTORY_COLUMNS,
  MATERIAL_COLUMNS,
  MATERIAL_TYPE_COLUMNS,
  type InventoryMaterialRow,
  type InventoryRecord,
  type InventoryRecordRow,
  type MaterialType,
} from "../lib/inventory";
import { supabase } from "../lib/supabase";

export default function InventoryEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { role } = useAuth();
  const inventoryId = Number(id);
  const [item, setItem] = useState<InventoryRecord | null>(null);
  const [types, setTypes] = useState<MaterialType[]>([]);
  const [name, setName] = useState("");
  const [typeId, setTypeId] = useState("");
  const [unit, setUnit] = useState("");
  const [minimum, setMinimum] = useState("");
  const [location, setLocation] = useState("");
  const [lot, setLot] = useState("");
  const [recordStatus, setRecordStatus] = useState("");
  const [observations, setObservations] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showMovement, setShowMovement] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const client = supabase;
    if (!client) {
      setError("La conexión con Supabase no está configurada.");
      setLoading(false);
      return;
    }
    if (!Number.isInteger(inventoryId) || inventoryId <= 0) {
      setError("El identificador del artículo no es válido.");
      setLoading(false);
      return;
    }

    try {
      const [inventoryResponse, typeResponse] = await Promise.all([
        client.from("inventario").select(INVENTORY_COLUMNS).eq("id_inventario", inventoryId).maybeSingle(),
        client.from("tipomaterial").select(MATERIAL_TYPE_COLUMNS).order("nombre"),
      ]);
      if (inventoryResponse.error) throw inventoryResponse.error;
      if (typeResponse.error) throw typeResponse.error;
      if (!inventoryResponse.data) {
        setItem(null);
        setError("No se encontró el artículo solicitado.");
        setLoading(false);
        return;
      }

      const baseRecord = inventoryResponse.data as InventoryRecordRow;
      const { data: materialData, error: materialError } = await client
        .from("material")
        .select(MATERIAL_COLUMNS)
        .eq("id_material", baseRecord.id_material)
        .maybeSingle();
      if (materialError) throw materialError;
      if (!materialData) {
        setItem(null);
        setError("No fue posible resolver el material asociado a este registro.");
        setLoading(false);
        return;
      }
      const material = materialData as InventoryMaterialRow;
      const loadedTypes = (typeResponse.data ?? []) as MaterialType[];
      const record = attachInventoryRelations([baseRecord], [material], loadedTypes)[0];
      if (!record.material) throw new Error("No fue posible resolver el tipo de material.");
      setItem(record);
      setTypes(loadedTypes);
      setName(record.material.nombre);
      setTypeId(String(record.material.id_tipo_material));
      setUnit(record.material.unidad_medida);
      setMinimum(record.material.stock_minimo === null ? "" : String(record.material.stock_minimo));
      setLocation(record.ubicacion ?? "");
      setLot(record.lote ?? "");
      setRecordStatus(record.estado ?? "");
      setObservations(record.observaciones ?? "");
    } catch (caught) {
      setError(caught instanceof Error
        ? `No fue posible cargar el artículo: ${caught.message}`
        : "No fue posible cargar el artículo. Comprueba la conexión o tus permisos.");
      setItem(null);
    } finally {
      setLoading(false);
    }
  }, [inventoryId]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!item) return;
    const minimumValue = Number(minimum);
    if (!name.trim() || !typeId || !unit.trim()) {
      setError("Completa el nombre, el tipo y la unidad de medida.");
      return;
    }
    if (!minimum.trim() || !Number.isFinite(minimumValue) || minimumValue < 0) {
      setError("El nivel mínimo debe ser un número igual o mayor que cero.");
      return;
    }

    const client = supabase;
    if (!client) {
      setError("La conexión con Supabase no está configurada.");
      return;
    }

    setSaving(true);
    try {
      const { data: updatedMaterial, error: materialError } = await client
        .from("material")
        .update({
          nombre: name.trim(),
          id_tipo_material: Number(typeId),
          unidad_medida: unit.trim(),
          stock_minimo: minimumValue,
        })
        .eq("id_material", item.id_material)
        .select("id_material")
        .maybeSingle();
      if (materialError) throw materialError;
      if (!updatedMaterial) throw new Error("No se pudo actualizar el material; revisa tus permisos.");

      const { data: updatedInventory, error: inventoryError } = await client
        .from("inventario")
        .update({
          ubicacion: location.trim() || null,
          lote: lot.trim() || null,
          estado: recordStatus.trim() || null,
          observaciones: observations.trim() || null,
        })
        .eq("id_inventario", item.id_inventario)
        .select("id_inventario")
        .maybeSingle();
      if (inventoryError) {
        throw new Error(`El material se actualizó, pero no se pudo actualizar el registro de inventario: ${inventoryError.message}`);
      }
      if (!updatedInventory) {
        throw new Error("El material se actualizó, pero no se pudo actualizar el registro de inventario.");
      }
      navigate(`/admin/inventario/${item.id_inventario}`, { replace: true });
    } catch (caught) {
      setError(caught instanceof Error
        ? `No fue posible guardar los cambios: ${caught.message}`
        : "No fue posible guardar los cambios. Comprueba los datos e inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  };

  if (role !== "admin" && role !== "bodega") {
    return <section className="panel inventory-state" role="alert"><h1>Acceso denegado</h1><p>No tienes permiso para editar artículos.</p></section>;
  }

  return (
    <div>
      <section className="page-heading">
        <div><p>Inventario</p><h1>Editar artículo</h1></div>
        <div className="heading-actions">
          <Link className="secondary-button button-link" to={item ? `/admin/inventario/${item.id_inventario}` : "/admin/inventario"}>Cancelar</Link>
          {item && <button className="primary-button compact" type="button" onClick={() => setShowMovement(true)}>Registrar movimiento</button>}
        </div>
      </section>

      {loading && <div className="panel inventory-state" role="status">Cargando artículo...</div>}
      {!loading && error && (
        <div className="panel inventory-state" role="alert">
          <p>{error}</p><button className="secondary-button" type="button" onClick={() => void load()}>Reintentar</button>
        </div>
      )}
      {!loading && item && (
        <section className="panel inventory-form-panel">
          <form onSubmit={save} noValidate>
            <label htmlFor="edit-material-name">Nombre del material</label>
            <input id="edit-material-name" value={name} onChange={(event) => setName(event.target.value)} required />
            <label htmlFor="edit-material-type">Tipo de material</label>
            <select id="edit-material-type" value={typeId} onChange={(event) => setTypeId(event.target.value)} required>
              <option value="">Selecciona un tipo</option>
              {types.map((type) => <option key={type.id_tipo_material} value={type.id_tipo_material}>{type.nombre}</option>)}
            </select>
            <label htmlFor="edit-material-unit">Unidad de medida</label>
            <input id="edit-material-unit" value={unit} onChange={(event) => setUnit(event.target.value)} required />
            <label htmlFor="edit-material-minimum">Nivel mínimo</label>
            <input id="edit-material-minimum" type="number" min="0" step="any" value={minimum} onChange={(event) => setMinimum(event.target.value)} required />
            <label htmlFor="edit-quantity">Cantidad (solo lectura)</label>
            <input id="edit-quantity" value={formatQuantity(item.cantidad)} readOnly />
            <p className="field-hint">La cantidad se modifica mediante movimientos para conservar el historial del inventario.</p>
            <label htmlFor="edit-inventory-location">Ubicación</label>
            <input id="edit-inventory-location" value={location} onChange={(event) => setLocation(event.target.value)} />
            <label htmlFor="edit-inventory-lot">Lote</label>
            <input id="edit-inventory-lot" value={lot} onChange={(event) => setLot(event.target.value)} />
            <label htmlFor="edit-record-status">Estado del registro</label>
            <input id="edit-record-status" value={recordStatus} onChange={(event) => setRecordStatus(event.target.value)} />
            <p className="field-hint">Este estado del registro no sustituye al estado de existencia, que se calcula con la cantidad y el nivel mínimo.</p>
            <label htmlFor="edit-inventory-observations">Observaciones</label>
            <textarea id="edit-inventory-observations" value={observations} onChange={(event) => setObservations(event.target.value)} />
            {error && <div className="alert error" role="alert">{error}</div>}
            <div className="form-actions">
              <Link className="secondary-button button-link" to={`/admin/inventario/${item.id_inventario}`}>Cancelar</Link>
              <button className="primary-button" type="submit" disabled={saving}>{saving ? "Guardando..." : "Guardar cambios"}</button>
            </div>
          </form>
        </section>
      )}
      {item && (
        <InventoryMovementDialog
          open={showMovement}
          initialInventoryId={item.id_inventario}
          onClose={() => setShowMovement(false)}
          onSaved={() => { void load(); }}
        />
      )}
    </div>
  );
}

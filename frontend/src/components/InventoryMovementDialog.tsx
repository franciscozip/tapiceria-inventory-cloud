import { useCallback, useEffect, useState, type FormEvent } from "react";
import { INVENTORY_COLUMNS } from "../lib/inventory";
import { supabase } from "../lib/supabase";

interface InventoryOption {
  id_inventario: number;
  id_material: number;
  ubicacion: string | null;
  nombre_material: string;
}

interface Props {
  open: boolean;
  initialInventoryId?: number;
  onClose: () => void;
  onSaved: () => void;
}

export default function InventoryMovementDialog({
  open,
  initialInventoryId,
  onClose,
  onSaved,
}: Props) {
  const [inventory, setInventory] = useState<InventoryOption[]>([]);
  const [inventoryId, setInventoryId] = useState("");
  const [type, setType] = useState<"ENTRADA" | "SALIDA" | "AJUSTE">("ENTRADA");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadInventory = useCallback(async () => {
    setLoadingOptions(true);
    setError("");
    const client = supabase;
    if (!client) {
      setError("La conexión con Supabase no está configurada.");
      setLoadingOptions(false);
      return;
    }

    try {
      const [inventoryResponse, materialResponse] = await Promise.all([
        client.from("inventario").select("id_inventario,id_material,ubicacion").order("id_inventario"),
        client.from("material").select("id_material,nombre"),
      ]);
      if (inventoryResponse.error) throw inventoryResponse.error;
      if (materialResponse.error) throw materialResponse.error;
      const names = new Map((materialResponse.data ?? []).map((material) => [material.id_material, material.nombre]));
      const records: InventoryOption[] = (inventoryResponse.data ?? []).map((record) => ({
        id_inventario: record.id_inventario,
        id_material: record.id_material,
        ubicacion: record.ubicacion,
        nombre_material: names.get(record.id_material) ?? "Material",
      }));
      setInventory(records);
      setInventoryId(initialInventoryId
        ? String(initialInventoryId)
        : records[0] ? String(records[0].id_inventario) : "");
    } catch (caught) {
      setInventory([]);
      setError(caught instanceof Error
        ? `No fue posible cargar los artículos: ${caught.message}`
        : "No fue posible cargar los artículos. Intenta de nuevo.");
    } finally {
      setLoadingOptions(false);
    }
  }, [initialInventoryId]);

  useEffect(() => {
    if (open) void loadInventory();
  }, [open, loadInventory]);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const amount = Number(quantity);
    if (!inventoryId) {
      setError("Selecciona un artículo.");
      return;
    }
    if (!Number.isFinite(amount) || amount < 0) {
      setError("La cantidad debe ser un número igual o mayor que cero.");
      return;
    }
    if ((type === "SALIDA" || type === "AJUSTE") && !reason.trim()) {
      setError("El motivo es obligatorio para salidas y ajustes.");
      return;
    }

    const client = supabase;
    if (!client) {
      setError("La conexión con Supabase no está configurada.");
      return;
    }

    setSaving(true);
    try {
      const { error: requestError } = await client.rpc("registrar_movimiento_inventario", {
        p_id_inventario: Number(inventoryId),
        p_tipo: type,
        p_cantidad: amount,
        p_motivo: reason.trim() || null,
        p_id_orden: null,
        p_id_proveedor: null,
      });
      if (requestError) {
        const message = /existencias insuficientes/i.test(requestError.message)
          ? "No se puede registrar la salida: las existencias son insuficientes."
          : `No fue posible registrar el movimiento: ${requestError.message}`;
        throw new Error(message);
      }

      onSaved();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error
        ? caught.message
        : "No fue posible registrar el movimiento. Comprueba los datos e inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="presentation">
      <section className="inventory-modal" role="dialog" aria-modal="true" aria-labelledby="movement-dialog-title">
        <div className="modal-heading">
          <div><p className="eyebrow">Inventario</p><h2 id="movement-dialog-title">Registrar movimiento</h2></div>
          <button className="secondary-button" type="button" onClick={onClose} disabled={saving}>Cerrar</button>
        </div>
        {error && <div className="alert error" role="alert">{error}</div>}
        {loadingOptions && <p className="inventory-state" role="status">Cargando artículos...</p>}
        {!loadingOptions && inventory.length === 0 && error && (
          <button className="secondary-button" type="button" onClick={() => void loadInventory()}>Reintentar carga de artículos</button>
        )}
        {!loadingOptions && inventory.length === 0 && !error && (
          <div className="empty-state"><p>No hay artículos disponibles para registrar movimientos.</p></div>
        )}
        {!loadingOptions && inventory.length > 0 && (
          <form onSubmit={save} noValidate>
            <label htmlFor="movement-inventory">Artículo</label>
            <select id="movement-inventory" value={inventoryId} onChange={(event) => setInventoryId(event.target.value)} required>
              <option value="">Selecciona un artículo</option>
              {inventory.map((item) => (
                <option key={item.id_inventario} value={item.id_inventario}>
                  {item.nombre_material} · {item.ubicacion || `Registro ${item.id_inventario}`}
                </option>
              ))}
            </select>

            <label htmlFor="movement-type">Tipo</label>
            <select id="movement-type" value={type} onChange={(event) => setType(event.target.value as typeof type)}>
              <option value="ENTRADA">ENTRADA</option>
              <option value="SALIDA">SALIDA</option>
              <option value="AJUSTE">AJUSTE</option>
            </select>

            <label htmlFor="movement-quantity">Cantidad</label>
            <input id="movement-quantity" type="number" min="0" step="any" value={quantity} onChange={(event) => setQuantity(event.target.value)} required />

            <label htmlFor="movement-reason">Motivo{type !== "ENTRADA" ? " (obligatorio)" : ""}</label>
            <textarea id="movement-reason" value={reason} onChange={(event) => setReason(event.target.value)} required={type !== "ENTRADA"} />

            <p className="proposal-note">
              Propuesta pendiente de validación: ENTRADA suma, SALIDA resta y AJUSTE fija la existencia contada.
            </p>
            <div className="modal-actions">
              <button className="secondary-button" type="button" onClick={onClose} disabled={saving}>Cancelar</button>
              <button className="primary-button" type="submit" disabled={saving}>
                {saving ? "Registrando..." : "Registrar movimiento"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

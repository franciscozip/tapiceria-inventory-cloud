import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { supabase } from "../lib/supabase";
import type { MaterialType } from "../lib/inventory";

interface MaterialOption {
  id_material: number;
  nombre: string;
  id_tipo_material: number;
  unidad_medida: string;
  stock_minimo: number | null;
}

export default function InventoryCreatePage() {
  const { role } = useAuth();
  const navigate = useNavigate();
  const [materials, setMaterials] = useState<MaterialOption[]>([]);
  const [types, setTypes] = useState<MaterialType[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingError, setLoadingError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [createMaterial, setCreateMaterial] = useState(false);
  const [existingMaterialId, setExistingMaterialId] = useState("");
  const [name, setName] = useState("");
  const [typeId, setTypeId] = useState("");
  const [unit, setUnit] = useState("");
  const [minimum, setMinimum] = useState("");
  const [initialQuantity, setInitialQuantity] = useState("");
  const [location, setLocation] = useState("");
  const [lot, setLot] = useState("");
  const [observations, setObservations] = useState("");

  const loadOptions = async () => {
    setLoading(true);
    setLoadingError("");
    const client = supabase;
    if (!client) {
      setLoadingError("La conexión con Supabase no está configurada.");
      setLoading(false);
      return;
    }

    try {
      const [materialResponse, typeResponse] = await Promise.all([
        client.from("material").select("id_material,nombre,id_tipo_material,unidad_medida,stock_minimo").order("nombre"),
        client.from("tipomaterial").select("id_tipo_material,nombre").order("nombre"),
      ]);
      if (materialResponse.error) throw materialResponse.error;
      if (typeResponse.error) throw typeResponse.error;
      const availableMaterials = (materialResponse.data ?? []) as MaterialOption[];
      setMaterials(availableMaterials);
      setTypes((typeResponse.data ?? []) as MaterialType[]);
      if (availableMaterials.length === 0) setCreateMaterial(true);
      if (!existingMaterialId && availableMaterials.length > 0) {
        setExistingMaterialId(String(availableMaterials[0].id_material));
      }
    } catch (caught) {
      setLoadingError(caught instanceof Error
        ? `No fue posible cargar los datos necesarios: ${caught.message}`
        : "No fue posible cargar los tipos y materiales. Comprueba la conexión e inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOptions();
  }, []);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!initialQuantity.trim()) {
      setError("Ingresa la cantidad inicial.");
      return;
    }
    const amount = Number(initialQuantity);
    const minimumValue = Number(minimum);
    if (!Number.isFinite(amount) || amount < 0) {
      setError("La cantidad inicial debe ser un número igual o mayor que cero.");
      return;
    }
    if (createMaterial && (!minimum.trim() || !Number.isFinite(minimumValue) || minimumValue < 0)) {
      setError("El nivel mínimo debe ser un número igual o mayor que cero.");
      return;
    }
    if (createMaterial && !name.trim()) {
      setError("Ingresa el nombre del material.");
      return;
    }
    if (createMaterial && !typeId) {
      setError("Selecciona el tipo de material.");
      return;
    }
    if (createMaterial && !unit.trim()) {
      setError("Ingresa la unidad de medida.");
      return;
    }
    if (!createMaterial && !existingMaterialId) {
      setError("Selecciona un material existente o crea uno nuevo.");
      return;
    }

    const client = supabase;
    if (!client) {
      setError("La conexión con Supabase no está configurada.");
      return;
    }

    setSaving(true);
    let materialId = Number(existingMaterialId);
    let newMaterialCreated = false;
    let inventoryId: number | null = null;
    try {
      if (createMaterial) {
        const { data, error: materialError } = await client
          .from("material")
          .insert({
            nombre: name.trim(),
            id_tipo_material: Number(typeId),
            unidad_medida: unit.trim(),
            stock_minimo: minimumValue,
          })
          .select("id_material")
          .single();
        if (materialError) throw materialError;
        if (!data) throw new Error("No se recibió el identificador del material creado.");
        materialId = data.id_material;
        newMaterialCreated = true;
      }

      const { data: inventoryData, error: inventoryError } = await client
        .from("inventario")
        .insert({
          id_material: materialId,
          cantidad: 0,
          ubicacion: location.trim() || null,
          lote: lot.trim() || null,
          observaciones: observations.trim() || null,
        })
        .select("id_inventario")
        .single();
      if (inventoryError) {
        if (newMaterialCreated) {
          navigate("/admin/inventario", {
            replace: true,
            state: { inventoryNotice: `El material "${name.trim()}" se creó, pero no se pudo crear su registro de inventario. Verifica los datos antes de volver a intentarlo. ${inventoryError.message}` },
          });
          return;
        }
        throw inventoryError;
      }
      if (!inventoryData) throw new Error("No se recibió el identificador del registro de inventario.");
      inventoryId = inventoryData.id_inventario;

      const { error: movementError } = await client.rpc("registrar_movimiento_inventario", {
        p_id_inventario: inventoryId,
        p_tipo: "ENTRADA",
        p_cantidad: amount,
        p_motivo: "Existencia inicial",
        p_id_orden: null,
        p_id_proveedor: null,
      });
      if (movementError) {
        navigate(`/admin/inventario/${inventoryId}`, {
          replace: true,
          state: {
            inventoryNotice: `El artículo se creó con cantidad cero, pero no se pudo registrar la entrada inicial: ${movementError.message}`,
          },
        });
        return;
      }

      navigate(`/admin/inventario/${inventoryId}`, { replace: true });
    } catch (caught) {
      setError(caught instanceof Error
        ? `No fue posible crear el artículo: ${caught.message}`
        : "No fue posible crear el artículo. Comprueba los datos e inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  };

  if (role !== "admin" && role !== "bodega") {
    return <section className="panel inventory-state" role="alert"><h1>Acceso denegado</h1><p>No tienes permiso para crear artículos.</p></section>;
  }

  return (
    <div>
      <section className="page-heading">
        <div><p>Inventario</p><h1>Agregar artículo</h1></div>
        <Link className="secondary-button button-link" to="/admin/inventario">Volver al inventario</Link>
      </section>

      {loading && <div className="panel inventory-state" role="status">Cargando materiales y tipos...</div>}
      {!loading && loadingError && (
        <div className="panel inventory-state" role="alert">
          <p>{loadingError}</p><button className="secondary-button" type="button" onClick={() => void loadOptions()}>Reintentar</button>
        </div>
      )}
      {!loading && !loadingError && (
        <section className="panel inventory-form-panel">
          {error && <div className="alert error" role="alert">{error}</div>}
          {createMaterial && types.length === 0 && (
            <div className="alert warning" role="status">No hay tipos de material disponibles; no se puede crear un material nuevo hasta que se registren tipos.</div>
          )}
          {materials.length > 0 && (
            <fieldset className="choice-fieldset">
              <legend>Material</legend>
              <label className="radio-option"><input type="radio" name="material-mode" checked={!createMaterial} onChange={() => setCreateMaterial(false)} /> Elegir material existente</label>
              <label className="radio-option"><input type="radio" name="material-mode" checked={createMaterial} onChange={() => setCreateMaterial(true)} /> Crear material nuevo</label>
            </fieldset>
          )}
          <form onSubmit={save} noValidate>
            {!createMaterial && materials.length > 0 && (
              <>
                <label htmlFor="existing-material">Material existente</label>
                <select id="existing-material" value={existingMaterialId} onChange={(event) => setExistingMaterialId(event.target.value)} required>
                  <option value="">Selecciona un material</option>
                  {materials.map((material) => <option key={material.id_material} value={material.id_material}>{material.nombre}</option>)}
                </select>
                {materials.find((material) => String(material.id_material) === existingMaterialId) && (
                  <p className="field-hint">
                    Unidad: {materials.find((material) => String(material.id_material) === existingMaterialId)?.unidad_medida || "—"} ·
                    Nivel mínimo: {materials.find((material) => String(material.id_material) === existingMaterialId)?.stock_minimo ?? "—"}
                  </p>
                )}
              </>
            )}
            {createMaterial && (
              <>
                <label htmlFor="new-material-name">Nombre del material</label>
                <input id="new-material-name" value={name} onChange={(event) => setName(event.target.value)} required />
                <label htmlFor="new-material-type">Tipo de material</label>
                <select id="new-material-type" value={typeId} onChange={(event) => setTypeId(event.target.value)} required>
                  <option value="">Selecciona un tipo</option>
                  {types.map((type) => <option key={type.id_tipo_material} value={type.id_tipo_material}>{type.nombre}</option>)}
                </select>
                <label htmlFor="new-material-unit">Unidad de medida</label>
                <input id="new-material-unit" value={unit} onChange={(event) => setUnit(event.target.value)} required />
                <label htmlFor="new-material-minimum">Nivel mínimo</label>
                <input id="new-material-minimum" type="number" min="0" step="any" value={minimum} onChange={(event) => setMinimum(event.target.value)} required />
              </>
            )}
            <label htmlFor="initial-quantity">Cantidad inicial</label>
            <input id="initial-quantity" type="number" min="0" step="any" value={initialQuantity} onChange={(event) => setInitialQuantity(event.target.value)} required />
            <label htmlFor="inventory-location">Ubicación</label>
            <input id="inventory-location" value={location} onChange={(event) => setLocation(event.target.value)} />
            <label htmlFor="inventory-lot">Lote</label>
            <input id="inventory-lot" value={lot} onChange={(event) => setLot(event.target.value)} />
            <label htmlFor="inventory-observations">Observaciones</label>
            <textarea id="inventory-observations" value={observations} onChange={(event) => setObservations(event.target.value)} />
            <div className="form-actions">
              <Link className="secondary-button button-link" to="/admin/inventario">Cancelar</Link>
              <button className="primary-button" type="submit" disabled={saving || (createMaterial && types.length === 0)}>
                {saving ? "Guardando..." : "Guardar artículo"}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}

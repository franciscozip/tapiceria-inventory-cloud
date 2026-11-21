export interface MaterialType {
  id_tipo_material: number;
  nombre: string;
}

export interface InventoryMaterial {
  id_material: number;
  nombre: string;
  id_tipo_material: number;
  unidad_medida: string;
  stock_minimo: number | null;
  estado: string | null;
  tipomaterial: MaterialType | null;
}

export interface InventoryRecord {
  id_inventario: number;
  id_material: number;
  cantidad: number;
  ubicacion: string | null;
  lote: string | null;
  fecha_entrada: string | null;
  fecha_salida: string | null;
  estado: string | null;
  observaciones: string | null;
  material: InventoryMaterial | null;
}

export type InventoryRecordRow = Omit<InventoryRecord, "material">;
export type InventoryMaterialRow = Omit<InventoryMaterial, "tipomaterial">;

export interface InventoryMovement {
  id_movimiento: number;
  id_inventario: number;
  id_material: number;
  tipo_movimiento: string;
  cantidad: number;
  motivo: string | null;
  fecha_movimiento: string;
  id_usuario: string | null;
}

export type ExistenceStatus = "Sin existencias" | "Bajo" | "Disponible";

export const INVENTORY_COLUMNS =
  "id_inventario,id_material,cantidad,ubicacion,lote,fecha_entrada,fecha_salida,estado,observaciones" as const;
export const MATERIAL_COLUMNS =
  "id_material,nombre,id_tipo_material,unidad_medida,stock_minimo,estado" as const;
export const MATERIAL_TYPE_COLUMNS = "id_tipo_material,nombre" as const;

export function attachInventoryRelations(
  records: InventoryRecordRow[],
  materials: InventoryMaterialRow[],
  types: MaterialType[],
): InventoryRecord[] {
  const materialsById = new Map(materials.map((material) => [material.id_material, material]));
  const typesById = new Map(types.map((type) => [type.id_tipo_material, type]));
  return records.map((record) => {
    const material = materialsById.get(record.id_material);
    return {
      ...record,
      material: material
        ? { ...material, tipomaterial: typesById.get(material.id_tipo_material) ?? null }
        : null,
    };
  });
}

export const MOVEMENT_SELECT =
  "id_movimiento,id_inventario,id_material,tipo_movimiento,cantidad,motivo,fecha_movimiento,id_usuario";

export function getExistenceStatus(quantity: number, minimum: number | null | undefined): ExistenceStatus {
  if (quantity === 0) return "Sin existencias";
  if (minimum !== null && minimum !== undefined && quantity < minimum) return "Bajo";
  return "Disponible";
}

export function formatQuantity(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toLocaleString("es")
    : "—";
}

export function formatInventoryDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("es");
}


import { getExistenceStatus } from "../lib/inventory";

export default function InventoryStatus({
  quantity,
  minimum,
}: {
  quantity: number;
  minimum: number | null | undefined;
}) {
  const status = getExistenceStatus(quantity, minimum);
  const className = status === "Sin existencias"
    ? "inventory-status no-stock"
    : status === "Bajo"
      ? "inventory-status low-stock"
      : "inventory-status available";

  return <span className={className}>{status}</span>;
}

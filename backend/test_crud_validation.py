import unittest

from fastapi.testclient import TestClient
from pydantic import ValidationError

from main import (
    app,
    EmployeeCreate,
    InventoryCreate,
    InventoryUpdate,
    SupplierCreate,
    WorkOrderCreate,
    WorkOrderMaterialUpdate,
)


class CRUDValidationTests(unittest.TestCase):
    def test_inventory_create_rejects_negative_quantity_in_pydantic_model(self) -> None:
        with self.assertRaises(ValidationError):
            InventoryCreate(id_material=1, cantidad=-1)

    def test_inventory_update_quantity_must_be_numeric(self) -> None:
        with self.assertRaises(ValidationError):
            InventoryUpdate(cantidad="invalid")

    def test_supplier_create_requires_person_and_supplier_fields(self) -> None:
        with self.assertRaises(ValidationError):
            SupplierCreate(
                cedula="",
                nombre="",
                apellido1="",
                contacto="",
                direccion="",
            )

    def test_work_order_create_requires_status_and_upholstery_type(self) -> None:
        with self.assertRaises(ValidationError):
            WorkOrderCreate(descripcion="Sin catálogos")

    def test_employee_create_requires_identity_and_position(self) -> None:
        with self.assertRaises(ValidationError):
            EmployeeCreate(cedula="", nombre="", apellido1="", puesto="")

    def test_work_order_material_update_rejects_negative_quantity(self) -> None:
        with self.assertRaises(ValidationError):
            WorkOrderMaterialUpdate(cantidad_consumida=-1)

    def test_operational_routes_require_authentication(self) -> None:
        client = TestClient(app)
        for method, path in (
            ("get", "/materials"),
            ("get", "/inventory"),
            ("get", "/suppliers"),
            ("get", "/work-orders"),
            ("get", "/dashboard/summary"),
        ):
            with self.subTest(path=path):
                response = getattr(client, method)(path)
                self.assertEqual(response.status_code, 401)


if __name__ == "__main__":
    unittest.main()

import os
import unittest
from unittest.mock import patch

from fastapi import Request
from fastapi.testclient import TestClient

import main


class FakeCursor:
    description = []

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        return False

    def execute(self, query, params=None):
        self.query = query
        self.params = params

    def fetchone(self):
        return (1,)

    def fetchall(self):
        return []


class FakeConnection:
    def __init__(self):
        self.fake_cursor = FakeCursor()

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        return False

    def cursor(self):
        return self.fake_cursor


class RBACAuthorizationTests(unittest.TestCase):
    MATERIAL = {
        "nombre": "Tela de prueba",
        "id_tipo_material": 1,
        "unidad_medida": "m",
    }
    INVENTORY = {"id_material": 1, "cantidad": 5}
    SUPPLIER = {
        "cedula": "test-id",
        "nombre": "Proveedor",
        "apellido1": "Prueba",
        "contacto": "Contacto",
        "direccion": "Dirección de prueba",
    }
    WORK_ORDER = {
        "id_cliente": 1,
        "descripcion": "Orden de prueba",
        "fecha_creacion": "2026-01-01",
        "fecha_inicio": "2026-01-02",
        "fecha_fin_estimada": "2026-01-03",
        "id_estado": 1,
        "id_tipo_tapizado": 1,
        "prioridad": "Normal",
        "observaciones": "Prueba",
    }
    CONSUMPTION = {
        "id_material": 1,
        "cantidad_consumida": 1,
        "unidad_medida": "m",
    }
    ASSIGNMENT = {"id_empleado": 1, "rol": "Tapicero"}
    SUPPLIER_MATERIAL = {
        "id_material": 1,
        "precio_unitario": 1,
        "tiempo_entrega_dias": 1,
        "condiciones": "Prueba",
    }
    EMPLOYEE = {
        "cedula": "test-id",
        "nombre": "Empleado",
        "apellido1": "Prueba",
        "puesto": "Tapicero",
    }

    def setUp(self):
        self.original_overrides = main.app.dependency_overrides.copy()
        main.app.dependency_overrides[main.get_current_application_user] = (
            self._current_user
        )
        self.env_patch = patch.dict(
            os.environ,
            {"DATABASE_URL": "postgresql://test"},
            clear=False,
        )
        self.env_patch.start()
        self.connect_patch = patch.object(
            main.psycopg,
            "connect",
            side_effect=lambda *args, **kwargs: FakeConnection(),
        )
        self.connect_mock = self.connect_patch.start()
        self.client = TestClient(main.app)

    def tearDown(self):
        self.client.close()
        self.connect_patch.stop()
        self.env_patch.stop()
        main.app.dependency_overrides.clear()
        main.app.dependency_overrides.update(self.original_overrides)

    @staticmethod
    def _current_user(request: Request) -> dict:
        return {
            "id_usuario": "test-user",
            "id_persona": 99,
            "role": request.headers.get("X-Test-Role", "admin"),
            "activo": True,
        }

    def request_as(self, role, method, path, body=None, headers=None):
        request_headers = {"X-Test-Role": role}
        if headers:
            request_headers.update(headers)
        kwargs = {"headers": request_headers}
        if body is not None:
            kwargs["json"] = body
        return getattr(self.client, method)(path, **kwargs)

    def assert_allowed(self, role, method, path, body=None):
        response = self.request_as(role, method, path, body)
        self.assertEqual(
            response.status_code,
            200,
            f"{role} {method.upper()} {path}: {response.text}",
        )

    def assert_forbidden_without_database(self, role, method, path, body=None):
        connect_calls = self.connect_mock.call_count
        response = self.request_as(role, method, path, body)
        self.assertEqual(
            response.status_code,
            403,
            f"{role} {method.upper()} {path}: {response.text}",
        )
        self.assertEqual(self.connect_mock.call_count, connect_calls)

    def test_admin_can_execute_all_authorized_operations(self):
        cases = (
            ("get", "/employees", None),
            ("post", "/employees", self.EMPLOYEE),
            ("patch", "/employees/1", {"estado": "Activo"}),
            ("post", "/employees/1/deactivate", None),
            ("get", "/materials", None),
            ("post", "/materials", self.MATERIAL),
            ("patch", "/materials/1", {"nombre": "Tela actualizada"}),
            ("delete", "/materials/1", None),
            ("get", "/suppliers", None),
            ("post", "/suppliers", self.SUPPLIER),
            ("patch", "/suppliers/1", {"nombre": "Proveedor actualizado"}),
            ("delete", "/suppliers/1", None),
            ("get", "/suppliers/1/materials", None),
            ("post", "/suppliers/1/materials", self.SUPPLIER_MATERIAL),
            ("get", "/work-orders", None),
            ("get", "/work-orders/1", None),
            ("post", "/work-orders", self.WORK_ORDER),
            ("patch", "/work-orders/1", {"prioridad": "Alta"}),
            ("delete", "/work-orders/1", None),
            ("post", "/work-orders/1/materials", self.CONSUMPTION),
            (
                "patch",
                "/work-orders/1/materials/1",
                {"cantidad_consumida": 2},
            ),
            ("post", "/work-orders/1/employees", self.ASSIGNMENT),
            ("patch", "/work-orders/1/employees/1", {"rol": "Supervisor"}),
            ("get", "/inventory", None),
            ("post", "/inventory", self.INVENTORY),
            ("patch", "/inventory/1", {"cantidad": 6}),
            ("delete", "/inventory/1", None),
        )
        for method, path, body in cases:
            with self.subTest(method=method, path=path):
                self.assert_allowed("admin", method, path, body)

    def test_supervisor_can_manage_work_orders_and_assignments(self):
        cases = (
            ("get", "/materials", None),
            ("get", "/inventory", None),
            ("get", "/work-orders", None),
            ("get", "/work-orders/1", None),
            ("post", "/work-orders", self.WORK_ORDER),
            ("patch", "/work-orders/1", {"prioridad": "Alta"}),
            ("post", "/work-orders/1/employees", self.ASSIGNMENT),
            ("patch", "/work-orders/1/employees/1", {"rol": "Supervisor"}),
        )
        for method, path, body in cases:
            with self.subTest(method=method, path=path):
                self.assert_allowed("supervisor", method, path, body)

    def test_bodega_can_manage_inventory_materials_suppliers_and_register_consumption(self):
        cases = (
            ("get", "/materials", None),
            ("post", "/materials", self.MATERIAL),
            ("patch", "/materials/1", {"nombre": "Tela actualizada"}),
            ("get", "/inventory", None),
            ("post", "/inventory", self.INVENTORY),
            ("patch", "/inventory/1", {"cantidad": 6}),
            ("delete", "/inventory/1", None),
            ("get", "/suppliers", None),
            ("post", "/suppliers", self.SUPPLIER),
            ("patch", "/suppliers/1", {"nombre": "Proveedor actualizado"}),
            ("delete", "/suppliers/1", None),
            ("get", "/suppliers/1/materials", None),
            ("post", "/suppliers/1/materials", self.SUPPLIER_MATERIAL),
            ("get", "/work-orders", None),
            ("get", "/work-orders/1", None),
            ("post", "/work-orders/1/materials", self.CONSUMPTION),
        )
        for method, path, body in cases:
            with self.subTest(method=method, path=path):
                self.assert_allowed("bodega", method, path, body)

    def test_supervisor_is_denied_inventory_supplier_and_consumption_writes(self):
        cases = (
            ("post", "/materials", self.MATERIAL),
            ("patch", "/materials/1", {"nombre": "No permitido"}),
            ("delete", "/materials/1", None),
            ("get", "/suppliers", None),
            ("post", "/suppliers", self.SUPPLIER),
            ("patch", "/suppliers/1", {"nombre": "No permitido"}),
            ("delete", "/suppliers/1", None),
            ("get", "/suppliers/1/materials", None),
            ("post", "/suppliers/1/materials", self.SUPPLIER_MATERIAL),
            ("post", "/inventory", self.INVENTORY),
            ("patch", "/inventory/1", {"cantidad": 6}),
            ("delete", "/inventory/1", None),
            ("delete", "/work-orders/1", None),
            ("post", "/work-orders/1/materials", self.CONSUMPTION),
            (
                "patch",
                "/work-orders/1/materials/1",
                {"cantidad_consumida": 2},
            ),
            ("get", "/employees", None),
        )
        for method, path, body in cases:
            with self.subTest(method=method, path=path):
                self.assert_forbidden_without_database(
                    "supervisor", method, path, body
                )

    def test_bodega_is_denied_order_and_assignment_changes_and_consumption_edits(self):
        cases = (
            ("delete", "/materials/1", None),
            ("post", "/work-orders", self.WORK_ORDER),
            ("patch", "/work-orders/1", {"prioridad": "Alta"}),
            ("delete", "/work-orders/1", None),
            ("patch", "/work-orders/1/materials/1", {"cantidad_consumida": 2}),
            ("post", "/work-orders/1/employees", self.ASSIGNMENT),
            ("patch", "/work-orders/1/employees/1", {"rol": "Supervisor"}),
            ("get", "/employees", None),
        )
        for method, path, body in cases:
            with self.subTest(method=method, path=path):
                self.assert_forbidden_without_database("bodega", method, path, body)

    def test_cliente_cannot_access_internal_routes_or_text_to_sql(self):
        cases = (
            ("get", "/materials", None),
            ("post", "/inventory", self.INVENTORY),
            ("get", "/work-orders", None),
            ("get", "/suppliers", None),
            ("post", "/api/text-to-sql", {"pregunta": "Consulta de prueba"}),
        )
        for method, path, body in cases:
            with self.subTest(method=method, path=path):
                self.assert_forbidden_without_database("cliente", method, path, body)

    def test_missing_and_invalid_authentication_return_401(self):
        override = main.app.dependency_overrides.pop(
            main.get_current_application_user
        )
        connect_calls = self.connect_mock.call_count
        try:
            missing = self.client.get("/materials")
            invalid = self.client.get(
                "/materials",
                headers={"Authorization": "Bearer invalid"},
            )
        finally:
            main.app.dependency_overrides[
                main.get_current_application_user
            ] = override

        self.assertEqual(missing.status_code, 401)
        self.assertEqual(invalid.status_code, 401)
        self.assertEqual(self.connect_mock.call_count, connect_calls)

    def test_authenticated_role_without_permission_returns_403(self):
        self.assert_forbidden_without_database(
            "supervisor",
            "post",
            "/inventory",
            self.INVENTORY,
        )


if __name__ == "__main__":
    unittest.main()

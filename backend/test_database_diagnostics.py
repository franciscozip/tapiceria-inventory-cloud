import asyncio
import os
import unittest
from unittest.mock import patch

from fastapi import HTTPException

import main


class FakeDiagnostic:
    message_primary = (
        "invalid connection for user=demo password=topsecret "
        "email=jane@example.com token=eyJheader.eyJpayload.eyJsignature "
        "postgresql://dbuser:dbpassword@db.example.test/app "
        "phone=+1 (555) 123-4567"
    )


class FakeDatabaseError(Exception):
    diag = FakeDiagnostic()
    sqlstate = "08001"


class FakeColumn:
    def __init__(self, name):
        self.name = name


class SupplierQueryCursor:
    description = [
        FakeColumn(name)
        for name in (
            "id_proveedor",
            "id_persona",
            "contacto",
            "telefono",
            "email",
            "direccion",
            "estado",
            "created_at",
            "cedula",
            "nombre",
            "apellido1",
            "apellido2",
        )
    ]

    def __init__(self):
        self.query = ""
        self.params = None

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        return False

    def execute(self, query, params):
        self.query = query
        self.params = params

    def fetchall(self):
        return [(
            3,
            7,
            "Contacto de prueba",
            "555-0100",
            "supplier@example.test",
            "Dirección de prueba",
            "Activo",
            "2026-01-01",
            "test-id",
            "Proveedor",
            "Prueba",
            "Apellido",
        )]


class SupplierQueryConnection:
    def __init__(self, cursor):
        self.fake_cursor = cursor

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        return False

    def cursor(self):
        return self.fake_cursor


class DatabaseDiagnosticTests(unittest.TestCase):
    def test_log_redacts_connection_credentials_tokens_and_personal_data(self):
        with self.assertLogs(main.logger, level="ERROR") as captured:
            main.log_database_diagnostic("supplier_query", FakeDatabaseError())

        message = captured.output[0]
        self.assertIn("stage=supplier_query", message)
        self.assertIn("exception_class=FakeDatabaseError", message)
        self.assertIn("sqlstate=08001", message)
        self.assertIn("invalid connection", message)
        for sensitive_value in (
            "demo",
            "topsecret",
            "jane@example.com",
            "eyJheader",
            "dbuser",
            "dbpassword",
            "db.example.test",
            "555",
            "123-4567",
        ):
            self.assertNotIn(sensitive_value, message)

    def test_user_resolution_logs_diagnostic_and_preserves_http_response(self):
        error = main.psycopg.OperationalError(
            "connection failed for password=secret at postgresql://db:secret@host/app"
        )
        with (
            patch.dict(os.environ, {"DATABASE_URL": "postgresql://test"}),
            patch.object(main.psycopg, "connect", side_effect=error),
            self.assertLogs(main.logger, level="ERROR") as captured,
            self.assertRaises(HTTPException) as raised,
        ):
            main.resolve_application_user({"sub": "test-user"})

        self.assertEqual(raised.exception.status_code, 503)
        self.assertEqual(raised.exception.detail, "No fue posible consultar el usuario de aplicación")
        self.assertIn("stage=user_resolution", captured.output[0])
        self.assertIn("exception_class=OperationalError", captured.output[0])
        self.assertNotIn("secret", captured.output[0])

    def test_supplier_query_logs_diagnostic_and_preserves_http_response(self):
        error = main.psycopg.OperationalError(
            "connection failed for password=secret at postgresql://db:secret@host/app"
        )
        with (
            patch.dict(os.environ, {"DATABASE_URL": "postgresql://test"}),
            patch.object(main.psycopg, "connect", side_effect=error),
            self.assertLogs(main.logger, level="ERROR") as captured,
            self.assertRaises(HTTPException) as raised,
        ):
            asyncio.run(main.list_suppliers(search="", estado="", user={"role": "admin"}))

        self.assertEqual(raised.exception.status_code, 503)
        self.assertEqual(raised.exception.detail, "No fue posible consultar los proveedores")
        self.assertIn("stage=supplier_query", captured.output[0])
        self.assertIn("exception_class=OperationalError", captured.output[0])
        self.assertNotIn("secret", captured.output[0])

    def test_supplier_query_uses_persona_contact_columns_and_preserves_response(self):
        cursor = SupplierQueryCursor()
        connection = SupplierQueryConnection(cursor)
        with (
            patch.dict(os.environ, {"DATABASE_URL": "postgresql://test"}),
            patch.object(main.psycopg, "connect", return_value=connection),
        ):
            suppliers = asyncio.run(
                main.list_suppliers(
                    search="cuero",
                    estado="Activo",
                    user={"role": "admin"},
                )
            )

        self.assertIn("JOIN persona p ON p.id_persona = pr.id_persona", cursor.query)
        self.assertIn("p.telefono", cursor.query)
        self.assertIn("p.email", cursor.query)
        self.assertIn("LOWER(p.email)", cursor.query)
        self.assertNotRegex(cursor.query, r"\bpr\.(?:telefono|email)\b")
        self.assertEqual(
            cursor.params,
            ("cuero", "%cuero%", "%cuero%", "%cuero%", "%cuero%", "Activo", "Activo"),
        )
        self.assertEqual(
            suppliers[0],
            {
                "id_proveedor": 3,
                "id_persona": 7,
                "contacto": "Contacto de prueba",
                "telefono": "555-0100",
                "email": "supplier@example.test",
                "direccion": "Dirección de prueba",
                "estado": "Activo",
                "created_at": "2026-01-01",
                "cedula": "test-id",
                "nombre": "Proveedor",
                "apellido1": "Prueba",
                "apellido2": "Apellido",
            },
        )


if __name__ == "__main__":
    unittest.main()

import unittest

from sql_validator import SQLValidationError, validate_sql


class SQLValidatorTests(unittest.TestCase):
    def assertRejected(self, sql: str) -> None:
        with self.assertRaises(SQLValidationError):
            validate_sql(sql)

    def test_allows_authorized_view(self) -> None:
        self.assertEqual(
            validate_sql("SELECT * FROM ai_text2sql.ai_v_stock_critico;"),
            "SELECT * FROM ai_text2sql.ai_v_stock_critico",
        )

    def test_allows_authorized_aggregate_and_set_operation(self) -> None:
        sql = (
            "SELECT count(*) FROM ai_text2sql.ai_v_stock_critico "
            "UNION ALL "
            "SELECT count(*) FROM ai_text2sql.ai_v_ordenes_activas"
        )
        self.assertEqual(validate_sql(sql), sql)

    def test_rejects_multiple_statements(self) -> None:
        self.assertRejected(
            "SELECT * FROM ai_text2sql.ai_v_stock_critico; SELECT 1"
        )

    def test_rejects_unauthorized_nested_relation(self) -> None:
        self.assertRejected(
            "SELECT * FROM ai_text2sql.ai_v_stock_critico "
            "WHERE id IN (SELECT id FROM public.secret)"
        )

    def test_rejects_unauthorized_set_operation_branch(self) -> None:
        self.assertRejected(
            "SELECT * FROM ai_text2sql.ai_v_stock_critico "
            "UNION SELECT * FROM public.secret"
        )

    def test_rejects_cte_and_select_into(self) -> None:
        self.assertRejected(
            "WITH allowed AS (SELECT * FROM ai_text2sql.ai_v_stock_critico) "
            "SELECT * FROM allowed"
        )
        self.assertRejected(
            "SELECT * INTO TEMP stolen FROM ai_text2sql.ai_v_stock_critico"
        )

    def test_rejects_row_locking(self) -> None:
        self.assertRejected(
            "SELECT * FROM ai_text2sql.ai_v_stock_critico FOR UPDATE"
        )
        self.assertRejected(
            "SELECT * FROM ai_text2sql.ai_v_stock_critico "
            "UNION SELECT * FROM ai_text2sql.ai_v_ordenes_activas FOR UPDATE"
        )

    def test_rejects_catalog_and_schema_qualified_relations(self) -> None:
        self.assertRejected(
            "SELECT * FROM pg_catalog.pg_class"
        )
        self.assertRejected(
            "SELECT * FROM public.ai_v_stock_critico"
        )

    def test_rejects_unknown_and_qualified_functions(self) -> None:
        self.assertRejected(
            "SELECT pg_sleep(1) FROM ai_text2sql.ai_v_stock_critico"
        )
        self.assertRejected(
            "SELECT pg_catalog.count(*) FROM ai_text2sql.ai_v_stock_critico"
        )

    def test_requires_an_authorized_relation(self) -> None:
        self.assertRejected("SELECT 1")


if __name__ == "__main__":
    unittest.main()

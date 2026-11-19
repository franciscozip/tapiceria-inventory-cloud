import unittest
from fastapi.testclient import TestClient

from main import NO_SUPPORTED_QUERY, app, normalize_generated_sql


class TextToSQLResponseTests(unittest.TestCase):
    def test_detects_exact_unsupported_query_sentinel(self) -> None:
        self.assertEqual(normalize_generated_sql(NO_SUPPORTED_QUERY), NO_SUPPORTED_QUERY)

    def test_detects_sentinel_inside_markdown_fence(self) -> None:
        self.assertEqual(
            normalize_generated_sql(f"```sql\n{NO_SUPPORTED_QUERY}\n```"),
            NO_SUPPORTED_QUERY,
        )

    def test_missing_bearer_token_is_rejected(self) -> None:
        response = TestClient(app).post(
            "/api/text-to-sql",
            json={"pregunta": "¿Qué materiales tienen stock crítico?"},
        )
        self.assertEqual(response.status_code, 401)


if __name__ == "__main__":
    unittest.main()

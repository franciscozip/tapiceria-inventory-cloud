"""AST-based validation for the read-only Text-to-SQL endpoint."""

import json
from collections.abc import Iterator
from typing import Any

from pglast.parser import parse_sql_json


ALLOWED_SCHEMA = "ai_text2sql"
ALLOWED_VIEWS = frozenset(
    {
        "ai_v_stock_critico",
        "ai_v_ordenes_activas",
        "ai_v_consumo_por_orden",
    }
)
ALLOWED_FUNCTIONS = frozenset(
    {
        "avg",
        "coalesce",
        "count",
        "date_trunc",
        "lower",
        "max",
        "min",
        "nullif",
        "round",
        "sum",
        "upper",
    }
)
MAX_SQL_LENGTH = 5000


class SQLValidationError(ValueError):
    """Raised when generated SQL violates the Text-to-SQL policy."""


def _walk(node: Any) -> Iterator[tuple[str, dict[str, Any]]]:
    """Yield every named AST node, including nodes nested in set operations."""
    if isinstance(node, dict):
        if "op" in node and "limitOption" in node:
            yield "SelectStmt", node
        for key, value in node.items():
            if len(key) and isinstance(value, dict):
                yield key, value
            yield from _walk(value)
    elif isinstance(node, list):
        for item in node:
            yield from _walk(item)


def _function_name(function_node: dict[str, Any]) -> str:
    names = function_node.get("funcname", [])
    if len(names) != 1:
        raise SQLValidationError("No se permiten funciones cualificadas.")

    name = names[0].get("String", {}).get("sval")
    if not isinstance(name, str) or not name:
        raise SQLValidationError("El nombre de la función no es válido.")
    return name.lower()


def _validate_select(select_node: dict[str, Any]) -> None:
    if select_node.get("withClause") is not None:
        raise SQLValidationError("Las expresiones WITH/CTE no están permitidas.")
    if select_node.get("intoClause") is not None:
        raise SQLValidationError("SELECT INTO no está permitido.")
    if select_node.get("lockingClause"):
        raise SQLValidationError("Las cláusulas de bloqueo no están permitidas.")


def validate_sql(sql: str) -> str:
    """Validate and normalize one read-only SELECT statement.

    All relation and function nodes are inspected recursively. Set-operation
    branches and nested subqueries therefore receive the same policy.
    """
    if not isinstance(sql, str):
        raise SQLValidationError("La consulta debe ser texto.")

    sql = sql.strip()
    if not sql:
        raise SQLValidationError("La consulta está vacía.")
    if len(sql) > MAX_SQL_LENGTH:
        raise SQLValidationError("La consulta supera el tamaño permitido.")

    try:
        parsed = json.loads(parse_sql_json(sql))
    except Exception as exc:
        raise SQLValidationError("La sintaxis SQL no es válida.") from exc

    statements = parsed.get("stmts", [])
    if len(statements) != 1:
        raise SQLValidationError("Solo se permite una sentencia SQL.")

    statement = statements[0].get("stmt", {})
    root = statement.get("SelectStmt")
    if not isinstance(root, dict):
        raise SQLValidationError("Solo se permiten consultas SELECT.")

    relations = 0
    for node_type, node in _walk({"SelectStmt": root}):
        if node_type == "SelectStmt":
            _validate_select(node)
        elif node_type == "RangeVar":
            relations += 1
            if (
                node.get("catalogname") is not None
                or node.get("schemaname") != ALLOWED_SCHEMA
                or node.get("relname") not in ALLOWED_VIEWS
            ):
                raise SQLValidationError("La consulta referencia una relación no autorizada.")
        elif node_type == "FuncCall":
            function_name = _function_name(node)
            if function_name not in ALLOWED_FUNCTIONS:
                raise SQLValidationError(f"Función SQL no autorizada: {function_name}")

    if relations == 0:
        raise SQLValidationError("La consulta debe utilizar una vista autorizada.")

    return sql.rstrip(";").strip()

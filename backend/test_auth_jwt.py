import asyncio
import os
import unittest
from unittest.mock import Mock, patch

import jwt
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials

import main


class SupabaseJWTTests(unittest.TestCase):
    def credentials(self, token: str = "test-token") -> HTTPAuthorizationCredentials:
        return HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)

    def test_es256_selects_jwks_verification(self) -> None:
        signing_key = Mock()
        signing_key.key = "public-key"
        jwks_client = Mock()
        jwks_client.get_signing_key_from_jwt.return_value = signing_key

        with (
            patch.dict(
                os.environ,
                {"SUPABASE_URL": "https://project.supabase.co"},
                clear=True,
            ),
            patch.object(main.jwt, "get_unverified_header", return_value={"alg": "ES256"}),
            patch.object(main, "PyJWKClient", return_value=jwks_client) as jwks_class,
            patch.object(
                main.jwt,
                "decode",
                return_value={"sub": "auth-user-id"},
            ) as decode,
        ):
            payload = asyncio.run(
                main.get_authenticated_user(self.credentials())
            )

        jwks_class.assert_called_once_with(
            "https://project.supabase.co/auth/v1/.well-known/jwks.json"
        )
        decode.assert_called_once_with(
            "test-token",
            "public-key",
            algorithms=["ES256"],
            audience="authenticated",
            issuer="https://project.supabase.co/auth/v1",
        )
        self.assertEqual(payload["sub"], "auth-user-id")

    def test_hs256_selects_legacy_secret_only_for_hs256(self) -> None:
        with (
            patch.dict(
                os.environ,
                {
                    "SUPABASE_URL": "https://project.supabase.co",
                    "SUPABASE_JWT_SECRET": "legacy-secret",
                },
                clear=True,
            ),
            patch.object(main.jwt, "get_unverified_header", return_value={"alg": "HS256"}),
            patch.object(
                main.jwt,
                "decode",
                return_value={"sub": "auth-user-id"},
            ) as decode,
        ):
            payload = asyncio.run(main.get_authenticated_user(self.credentials()))

        decode.assert_called_once_with(
            "test-token",
            "legacy-secret",
            algorithms=["HS256"],
            audience="authenticated",
            issuer="https://project.supabase.co/auth/v1",
        )
        self.assertEqual(payload["sub"], "auth-user-id")

    def test_unsupported_algorithm_returns_401(self) -> None:
        with (
            patch.dict(os.environ, {}, clear=True),
            patch.object(main.jwt, "get_unverified_header", return_value={"alg": "none"}),
        ):
            with self.assertRaises(HTTPException) as caught:
                asyncio.run(main.get_authenticated_user(self.credentials()))

        self.assertEqual(caught.exception.status_code, 401)

    def test_missing_es256_configuration_returns_503(self) -> None:
        with (
            patch.dict(os.environ, {}, clear=True),
            patch.object(main.jwt, "get_unverified_header", return_value={"alg": "ES256"}),
        ):
            with self.assertRaises(HTTPException) as caught:
                asyncio.run(main.get_authenticated_user(self.credentials()))

        self.assertEqual(caught.exception.status_code, 503)

    def test_missing_hs256_secret_returns_503(self) -> None:
        with (
            patch.dict(
                os.environ,
                {"SUPABASE_URL": "https://project.supabase.co"},
                clear=True,
            ),
            patch.object(main.jwt, "get_unverified_header", return_value={"alg": "HS256"}),
        ):
            with self.assertRaises(HTTPException) as caught:
                asyncio.run(main.get_authenticated_user(self.credentials()))

        self.assertEqual(caught.exception.status_code, 503)

    def test_invalid_signature_returns_401(self) -> None:
        signing_key = Mock()
        signing_key.key = "public-key"
        jwks_client = Mock()
        jwks_client.get_signing_key_from_jwt.return_value = signing_key

        with (
            patch.dict(
                os.environ,
                {"SUPABASE_URL": "https://project.supabase.co"},
                clear=True,
            ),
            patch.object(main.jwt, "get_unverified_header", return_value={"alg": "ES256"}),
            patch.object(main, "PyJWKClient", return_value=jwks_client),
            patch.object(
                main.jwt,
                "decode",
                side_effect=jwt.InvalidSignatureError("invalid"),
            ),
        ):
            with self.assertRaises(HTTPException) as caught:
                asyncio.run(main.get_authenticated_user(self.credentials()))

        self.assertEqual(caught.exception.status_code, 401)

    def test_malformed_token_returns_401(self) -> None:
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(HTTPException) as caught:
                asyncio.run(main.get_authenticated_user(self.credentials("invalid.local-token")))

        self.assertEqual(caught.exception.status_code, 401)

    def test_valid_jwt_preserves_application_user_resolution(self) -> None:
        payload = {"sub": "auth-user-id"}
        resolved = {
            "id_usuario": "auth-user-id",
            "id_persona": 3,
            "role": "admin",
            "activo": True,
        }

        signing_key = Mock()
        signing_key.key = "public-key"
        jwks_client = Mock()
        jwks_client.get_signing_key_from_jwt.return_value = signing_key

        with (
            patch.dict(
                os.environ,
                {"SUPABASE_URL": "https://project.supabase.co"},
                clear=True,
            ),
            patch.object(main.jwt, "get_unverified_header", return_value={"alg": "ES256"}),
            patch.object(main, "PyJWKClient", return_value=jwks_client),
            patch.object(main.jwt, "decode", return_value=payload),
            patch.object(main, "resolve_application_user", return_value=resolved) as resolver,
        ):
            authenticated = asyncio.run(main.get_authenticated_user(self.credentials()))
            current = asyncio.run(main.get_current_application_user(authenticated))

        resolver.assert_called_once_with(payload)
        self.assertEqual(current, resolved)


if __name__ == "__main__":
    unittest.main()

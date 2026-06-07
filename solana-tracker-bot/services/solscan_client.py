from __future__ import annotations

import os
from typing import Any, Dict, List, Optional

import httpx

BASE_URL = "https://pro-api.solscan.io"


class SolscanClient:
    def __init__(self, api_key: Optional[str] = None) -> None:
        self.api_key = api_key or os.getenv("SOLSCAN_API_KEY")
        if not self.api_key:
            raise ValueError("SOLSCAN_API_KEY belum di-set")
        self._client = httpx.AsyncClient(base_url=BASE_URL, headers={"token": self.api_key})

    async def close(self) -> None:
        await self._client.aclose()

    async def _get(self, path: str, params: Optional[Dict[str, Any]] = None) -> Any:
        try:
            response = await self._client.get(path, params=params, timeout=20)
            response.raise_for_status()
            data = response.json()
            return data.get("data", data)
        except httpx.HTTPStatusError as exc:
            if exc.response.status_code == 404:
                return []
            raise RuntimeError(f"Solscan API error: {exc}") from exc
        except httpx.HTTPError as exc:
            raise RuntimeError(f"Solscan API error: {exc}") from exc

    async def _with_fallback(self, path: str, wallet: str, limit: Optional[int] = None) -> Any:
        params_primary = {"account": wallet}
        if limit is not None:
            params_primary["limit"] = limit
        data = await self._get(path, params_primary)
        if data:
            return data
        params_secondary = {"address": wallet}
        if limit is not None:
            params_secondary["limit"] = limit
        data = await self._get(path, params_secondary)
        return data

    async def get_transactions(self, wallet: str, limit: int = 40) -> List[Dict[str, Any]]:
        data = await self._with_fallback("/v2/account/transactions", wallet, limit=limit)
        return data if isinstance(data, list) else []

    async def get_created_tokens(self, wallet: str) -> List[Dict[str, Any]]:
        data = await self._with_fallback("/v2/account/createdTokens", wallet)
        return data if isinstance(data, list) else []

    async def get_token_holders(self, mint: str) -> Dict[str, Any]:
        params = {"tokenAddress": mint, "limit": 20}
        data = await self._get("/v2/token/holders", params)
        return data if isinstance(data, dict) else {}

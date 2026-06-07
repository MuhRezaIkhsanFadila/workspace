from __future__ import annotations

import asyncio
import os
from typing import Any, Dict, List, Optional

import httpx
from dotenv import load_dotenv

from services.analysis import summarize_created_tokens, summarize_funding
from services.solscan_client import SolscanClient

load_dotenv()

BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
if not BOT_TOKEN:
    raise ValueError("TELEGRAM_BOT_TOKEN belum diatur dalam .env")

TELEGRAM_API_URL = f"https://api.telegram.org/bot{BOT_TOKEN}"
solscan_client = SolscanClient()


async def send_message(client: httpx.AsyncClient, chat_id: int, text: str, parse_mode: Optional[str] = None) -> None:
    payload = {"chat_id": chat_id, "text": text}
    if parse_mode:
        payload["parse_mode"] = parse_mode
    await client.post(f"{TELEGRAM_API_URL}/sendMessage", json=payload, timeout=30)


def parse_command(text: str) -> tuple[str, List[str]]:
    if not text:
        return "", []
    parts = text.strip().split()
    cmd = parts[0].lower()
    args = parts[1:]
    return cmd, args


def help_text() -> str:
    return (
        "👋 Selamat datang di Solana Tracker Bot.\n\n"
        "Perintah:\n"
        "• /track <wallet> — ringkasan token & dana\n"
        "• /funds <wallet> — fokus aliran dana\n"
        "• /token <wallet> — daftar token yang pernah dibuat"
    )


async def handle_track(wallet: str) -> str:
    tokens = await solscan_client.get_created_tokens(wallet)
    txs = await solscan_client.get_transactions(wallet)
    token_text = summarize_created_tokens(tokens)
    funding_text = summarize_funding(txs, wallet)
    return f"Wallet: `{wallet}`\n\n📦 Token yang dibuat:\n{token_text}\n\n💸 Ringkasan dana:\n{funding_text}"


async def handle_funds(wallet: str) -> str:
    txs = await solscan_client.get_transactions(wallet, limit=100)
    funding_text = summarize_funding(txs, wallet)
    return f"Wallet: `{wallet}`\n\n{funding_text}"


async def handle_token(wallet: str) -> str:
    tokens = await solscan_client.get_created_tokens(wallet)
    token_text = summarize_created_tokens(tokens)
    return f"Wallet: `{wallet}`\n\n{token_text}"


async def poll_updates() -> None:
    offset: Optional[int] = None
    async with httpx.AsyncClient() as tg_client:
        while True:
            try:
                params = {"timeout": 25}
                if offset is not None:
                    params["offset"] = offset
                resp = await tg_client.get(f"{TELEGRAM_API_URL}/getUpdates", params=params, timeout=30)
                resp.raise_for_status()
                data = resp.json()
                updates = data.get("result", [])
                for update in updates:
                    offset = update["update_id"] + 1
                    await process_update(tg_client, update)
            except Exception as exc:
                print(f"[polling] error: {exc}")
                await asyncio.sleep(3)


async def process_update(client: httpx.AsyncClient, update: Dict[str, Any]) -> None:
    message = update.get("message") or update.get("edited_message")
    if not message:
        return
    chat_id = message["chat"]["id"]
    text = message.get("text", "")
    cmd, args = parse_command(text)

    if cmd in {"/start", "/help"}:
        await send_message(client, chat_id, help_text())
        return

    if cmd in {"/track", "/funds", "/token"}:
        if not args:
            await send_message(client, chat_id, "Masukkan alamat wallet setelah perintah.")
            return
        wallet = args[0]
        await send_message(client, chat_id, "Sedang memproses ...")
        try:
            if cmd == "/track":
                text = await handle_track(wallet)
            elif cmd == "/funds":
                text = await handle_funds(wallet)
            else:
                text = await handle_token(wallet)
            await send_message(client, chat_id, text, parse_mode="Markdown")
        except Exception as exc:
            await send_message(client, chat_id, f"Terjadi kesalahan: {exc}")
        return

    await send_message(client, chat_id, "Perintah tidak dikenal. Gunakan /help untuk daftar perintah.")


async def main() -> None:
    print("Bot siap. Menunggu perintah...")
    await poll_updates()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    finally:
        asyncio.run(solscan_client.close())

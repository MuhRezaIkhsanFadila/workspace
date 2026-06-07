from __future__ import annotations

from collections import Counter, defaultdict
from typing import Any, Dict, List


def summarize_created_tokens(tokens: List[Dict[str, Any]]) -> str:
    if not tokens:
        return "Wallet ini belum terdeteksi membuat token apa pun (via Solscan)."
    lines = []
    for token in tokens[:8]:
        symbol = token.get("symbol") or "-"
        address = token.get("tokenAddress") or token.get("mintAddress", "?")
        supply = token.get("supply") or token.get("totalSupply") or "?"
        lines.append(f"• {symbol} ({address}) — supply awal {supply}")
    if len(tokens) > 8:
        lines.append(f"• ... {len(tokens) - 8} token lain")
    return "\n".join(lines)


def summarize_funding(transactions: List[Dict[str, Any]], wallet: str) -> str:
    if not transactions:
        return "Belum ada data transaksi yang diterima dari Solscan."
    inbound = Counter()
    outbound = Counter()
    for tx in transactions:
        src = tx.get("src", "").lower()
        dst = tx.get("dst", "").lower()
        lamport = tx.get("lamport", 0)
        amount_sol = lamport / 1_000_000_000 if lamport else 0
        if dst == wallet.lower() and src:
            inbound[src] += amount_sol
        elif src == wallet.lower() and dst:
            outbound[dst] += amount_sol
    if not inbound and not outbound:
        return "Tidak ada catatan inflow/outflow sederhana dari API ini."

    lines = ["-- Top Inflow --"]
    for addr, amount in inbound.most_common(5):
        lines.append(f"• {addr[:8]}... -> {amount:.3f} SOL")
    if not inbound:
        lines.append("• Tidak ada inflow terdeteksi")
    lines.append("\n-- Top Outflow --")
    for addr, amount in outbound.most_common(5):
        lines.append(f"• {addr[:8]}... -> {amount:.3f} SOL")
    if not outbound:
        lines.append("• Tidak ada outflow terdeteksi")
    return "\n".join(lines)

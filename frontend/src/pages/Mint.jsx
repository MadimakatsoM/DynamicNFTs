import { useState } from "react";
import { useAccount, useWriteContract, useReadContract, useWaitForTransactionReceipt } from "wagmi";
import { formatEther } from "viem";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../contract.js";

export default function Mint() {
  const { address } = useAccount();
  const [tokenId, setTokenId] = useState("1");
  const [amount, setAmount]   = useState("1");
  const tid = BigInt(tokenId || 1);
  const amt = BigInt(amount  || 1);
  const { data: price }   = useReadContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "mintPrice",   args: [tid] });
  const { data: supply }  = useReadContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "totalSupply", args: [tid] });
  const { data: cap }     = useReadContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "maxSupply",   args: [tid] });
  const { data: balance } = useReadContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "balanceOf",   args: [address, tid] });
  const { data: paused }  = useReadContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "paused" });
  const totalCost = price ? price * amt : 0n;
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: confirming, isSuccess } = useWaitForTransactionReceipt({ hash });
  function mint() {
    writeContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "publicMint", args: [tid, amt, "0x"], value: totalCost });
  }
  const busy = isPending || confirming;
  const priceLabel = price !== undefined ? (price === 0n ? "FREE" : formatEther(price) + " ETH") : "—";
  const costLabel  = price !== undefined ? (totalCost === 0n ? "FREE" : formatEther(totalCost) + " ETH") : "—";
  return (
    <div>
      <h1 className="page-title">
        <span className="page-title-accent">◈</span> Mint
        {paused && <span className="badge red" style={{ marginLeft:"0.75rem" }}>paused</span>}
      </h1>
      <div className="g2" style={{ alignItems:"start" }}>
        <div>
          <div className="mint-hero">
            <div className="card-label">Token price</div>
            <div className="price-display">{priceLabel}</div>
            <div className="price-label">per token · total {costLabel}</div>
          </div>
          <div className="card">
            <div className="card-label">Configure mint</div>
            <div className="g2">
              <div className="field"><label>Token ID</label><input type="number" min="1" value={tokenId} onChange={e => setTokenId(e.target.value)} /></div>
              <div className="field"><label>Amount</label><input type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} /></div>
            </div>
            <div style={{ marginBottom:"1.25rem" }}>
              <div className="stat"><span className="stat-k">Your balance</span><span className="stat-v purple">{balance?.toString() ?? "—"}</span></div>
              <div className="stat"><span className="stat-k">Minted</span><span className="stat-v">{supply?.toString() ?? "—"}</span></div>
              <div className="stat"><span className="stat-k">Cap</span><span className="stat-v">{cap === 0n ? "∞ unlimited" : cap?.toString() ?? "—"}</span></div>
            </div>
            <button className="btn btn-full" onClick={mint} disabled={busy || !!paused}>
              {busy ? (confirming ? "⟳ confirming…" : "⟳ check wallet…") : paused ? "contract paused" : "Mint now →"}
            </button>
            {isSuccess && <div className="status ok">✓ Minted!<div className="tx-link"><a href={`https://sepolia.etherscan.io/tx/${hash}`} target="_blank" rel="noreferrer">View on Etherscan ↗</a></div></div>}
            {confirming && !isSuccess && <div className="status wait">⟳ Waiting for confirmation…</div>}
            {error && <div className="status err">✗ {error.shortMessage || error.message}</div>}
          </div>
        </div>
        <div>
          <div className="card">
            <div className="card-label">Contract info</div>
            <div className="stat"><span className="stat-k">Network</span><span className="stat-v green">Sepolia testnet</span></div>
            <div className="stat"><span className="stat-k">Standard</span><span className="stat-v">ERC-1155</span></div>
            <div className="stat"><span className="stat-k">Proxy</span><span className="stat-v">UUPS</span></div>
            <div className="stat"><span className="stat-k">Status</span><span className="stat-v" style={{ color: paused ? "var(--red)" : "var(--accent)" }}>{paused ? "⏸ paused" : "● live"}</span></div>
            <div className="contract-addr"><a href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`} target="_blank" rel="noreferrer">{CONTRACT_ADDRESS} ↗</a></div>
          </div>
          <div className="card">
            <div className="card-label">How it works</div>
            <ul className="step-list">
              <li><span className="step-num">1</span> Pick a token ID and how many you want</li>
              <li><span className="step-num">2</span> Check the price and total cost above</li>
              <li><span className="step-num">3</span> Hit mint — confirm in your wallet</li>
              <li><span className="step-num">4</span> Find your NFTs in the My NFTs tab</li>
            </ul>
          </div>
          <div className="card">
            <div className="card-label">About dynamic NFTs</div>
            <p style={{ fontSize:"0.7rem", color:"var(--dim)", lineHeight:1.9 }}>These tokens have on-chain traits that can evolve over time. Admins can update metadata, level up tokens, and more — all stored directly on the blockchain.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

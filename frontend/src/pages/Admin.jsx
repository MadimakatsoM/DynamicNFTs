import { useState } from "react";
import { useAccount, useWriteContract, useReadContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther } from "viem";
import { CONTRACT_ADDRESS, CONTRACT_ABI, MINTER_ROLE, DEFAULT_ADMIN, METADATA_ROLE, PAUSER_ROLE } from "../contract.js";

function useTx() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: confirming, isSuccess } = useWaitForTransactionReceipt({ hash });
  return { writeContract, hash, isPending, confirming, isSuccess, error };
}

function Status({ hash, isPending, confirming, isSuccess, error }) {
  if (isSuccess)  return <div className="status ok">✓ Confirmed!<div className="tx-link"><a href={`https://sepolia.etherscan.io/tx/${hash}`} target="_blank" rel="noreferrer">Etherscan ↗</a></div></div>;
  if (confirming) return <div className="status wait">⟳ Confirming…</div>;
  if (isPending)  return <div className="status wait">⟳ Check wallet…</div>;
  if (error)      return <div className="status err">✗ {error.shortMessage || error.message}</div>;
  return null;
}

export default function Admin() {
  const { address } = useAccount();
  const [tab, setTab] = useState("mint");
  const { data: isMinter } = useReadContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "hasRole", args: [MINTER_ROLE,   address] });
  const { data: isAdmin }  = useReadContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "hasRole", args: [DEFAULT_ADMIN, address] });
  const { data: isMeta }   = useReadContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "hasRole", args: [METADATA_ROLE, address] });
  const { data: isPauser } = useReadContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "hasRole", args: [PAUSER_ROLE,   address] });
  const { data: paused }   = useReadContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "paused" });
  const hasAnyRole = isMinter || isAdmin || isMeta || isPauser;
  if (!hasAnyRole) return (
    <div>
      <h1 className="page-title"><span className="page-title-accent">◈</span> Admin</h1>
      <div className="empty"><span className="empty-icon">🔒</span>No admin roles found for this wallet.<br />Connect the deployer wallet to access this panel.</div>
    </div>
  );
  return (
    <div>
      <h1 className="page-title"><span className="page-title-accent">◈</span> Admin</h1>
      <div className="role-chips">
        {isAdmin  && <span className="badge yellow">Admin</span>}
        {isMinter && <span className="badge">Minter</span>}
        {isMeta   && <span className="badge purple">Metadata</span>}
        {isPauser && <span className="badge pink">Pauser</span>}
      </div>
      <div className="tabs">
        {isMinter && <button className={`tab${tab==="mint"    ?" active":""}`} onClick={() => setTab("mint")}>Mint</button>}
        {isMeta   && <button className={`tab${tab==="evolve"  ?" active":""}`} onClick={() => setTab("evolve")}>Evolve</button>}
        {isAdmin  && <button className={`tab${tab==="config"  ?" active":""}`} onClick={() => setTab("config")}>Config</button>}
        {isPauser && <button className={`tab${tab==="pause"   ?" active":""}`} onClick={() => setTab("pause")}>Pause</button>}
        {isAdmin  && <button className={`tab${tab==="withdraw"?" active":""}`} onClick={() => setTab("withdraw")}>Withdraw</button>}
      </div>
      {tab==="mint"     && <MintTab />}
      {tab==="evolve"   && <EvolveTab />}
      {tab==="config"   && <ConfigTab />}
      {tab==="pause"    && <PauseTab paused={paused} />}
      {tab==="withdraw" && <WithdrawTab />}
    </div>
  );
}

function MintTab() {
  const tx = useTx();
  const [to, setTo] = useState(""); const [tid, setTid] = useState("1"); const [amt, setAmt] = useState("1");
  return (
    <div className="card">
      <div className="card-label">Admin mint</div>
      <div className="field"><label>Recipient address</label><input value={to} onChange={e => setTo(e.target.value)} placeholder="0x…" /></div>
      <div className="g2">
        <div className="field"><label>Token ID</label><input type="number" min="1" value={tid} onChange={e => setTid(e.target.value)} /></div>
        <div className="field"><label>Amount</label><input type="number" min="1" value={amt} onChange={e => setAmt(e.target.value)} /></div>
      </div>
      <button className="btn btn-full" onClick={() => tx.writeContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "adminMint", args: [to, BigInt(tid), BigInt(amt), "0x"] })} disabled={tx.isPending||tx.confirming||!to}>
        {tx.isPending||tx.confirming ? "⟳ processing…" : "Mint →"}
      </button>
      <Status {...tx} />
    </div>
  );
}

function EvolveTab() {
  const tx = useTx();
  const [tid, setTid] = useState("1"); const [tt, setTt] = useState(""); const [tv, setTv] = useState(""); const [lvl, setLvl] = useState("1");
  return (
    <div className="card">
      <div className="card-label">Evolve token</div>
      <div className="field"><label>Token ID</label><input type="number" min="1" value={tid} onChange={e => setTid(e.target.value)} /></div>
      <div className="g2">
        <div className="field"><label>Trait type</label><input value={tt} onChange={e => setTt(e.target.value)} placeholder="e.g. Power" /></div>
        <div className="field"><label>Trait value</label><input value={tv} onChange={e => setTv(e.target.value)} placeholder="e.g. Fire" /></div>
      </div>
      <div className="field"><label>New level</label><input type="number" min="1" value={lvl} onChange={e => setLvl(e.target.value)} /></div>
      <button className="btn btn-full" onClick={() => tx.writeContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "evolveToken", args: [BigInt(tid), tt, tv, BigInt(lvl)] })} disabled={tx.isPending||tx.confirming}>
        {tx.isPending||tx.confirming ? "⟳ processing…" : "Evolve ✦"}
      </button>
      <Status {...tx} />
    </div>
  );
}

function ConfigTab() {
  const s = useTx(); const p = useTx(); const u = useTx();
  const [sid, setSid] = useState("1"); const [max, setMax] = useState("");
  const [pid, setPid] = useState("1"); const [price, setPrice] = useState("");
  const [uid, setUid] = useState("1"); const [uri, setUri] = useState("");
  return (
    <div>
      <div className="card">
        <div className="card-label">Max supply</div>
        <div className="g2">
          <div className="field"><label>Token ID</label><input type="number" value={sid} onChange={e => setSid(e.target.value)} /></div>
          <div className="field"><label>Max (0 = unlimited)</label><input type="number" value={max} onChange={e => setMax(e.target.value)} /></div>
        </div>
        <button className="btn" onClick={() => s.writeContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "setMaxSupply", args: [BigInt(sid), BigInt(max||0)] })} disabled={s.isPending||s.confirming}>{s.isPending||s.confirming ? "⟳ saving…" : "Set supply"}</button>
        <Status {...s} />
      </div>
      <div className="card">
        <div className="card-label">Mint price</div>
        <div className="g2">
          <div className="field"><label>Token ID</label><input type="number" value={pid} onChange={e => setPid(e.target.value)} /></div>
          <div className="field"><label>Price (ETH)</label><input type="number" step="0.001" value={price} onChange={e => setPrice(e.target.value)} placeholder="0.01" /></div>
        </div>
        <button className="btn" onClick={() => p.writeContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "setMintPrice", args: [BigInt(pid), parseEther(price||"0")] })} disabled={p.isPending||p.confirming}>{p.isPending||p.confirming ? "⟳ saving…" : "Set price"}</button>
        <Status {...p} />
      </div>
      <div className="card">
        <div className="card-label">On-chain URI</div>
        <div className="field"><label>Token ID</label><input type="number" value={uid} onChange={e => setUid(e.target.value)} /></div>
        <div className="field"><label>URI</label><input value={uri} onChange={e => setUri(e.target.value)} placeholder="ipfs://Qm… or data:application/json;base64,…" /></div>
        <button className="btn" onClick={() => u.writeContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "setOnChainURI", args: [BigInt(uid), uri] })} disabled={u.isPending||u.confirming}>{u.isPending||u.confirming ? "⟳ saving…" : "Set URI"}</button>
        <Status {...u} />
      </div>
    </div>
  );
}

function PauseTab({ paused }) {
  const tx = useTx();
  return (
    <div className="card">
      <div className="card-label">Contract status</div>
      <div className="stat" style={{ marginBottom:"1.5rem" }}>
        <span className="stat-k">Current state</span>
        <span className="stat-v" style={{ color: paused ? "var(--red)" : "var(--accent)" }}>{paused ? "⏸ Paused" : "● Active"}</span>
      </div>
      <p style={{ fontSize:"0.65rem", color:"var(--dim)", marginBottom:"1.25rem", lineHeight:1.8 }}>{paused ? "Contract is paused. No minting or transfers are possible." : "Contract is live. Pausing will halt all minting and transfers immediately."}</p>
      <button className={`btn${paused ? "" : " btn-red"}`} onClick={() => tx.writeContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: paused ? "unpause" : "pause", args: [] })} disabled={tx.isPending||tx.confirming}>
        {tx.isPending||tx.confirming ? "⟳ processing…" : paused ? "Unpause contract" : "Pause contract"}
      </button>
      <Status {...tx} />
    </div>
  );
}

function WithdrawTab() {
  const tx = useTx();
  const { address } = useAccount();
  const [to, setTo] = useState("");
  return (
    <div className="card">
      <div className="card-label">Withdraw ETH</div>
      <div className="field"><label>Recipient (blank = your wallet)</label><input value={to} onChange={e => setTo(e.target.value)} placeholder={address} /></div>
      <button className="btn btn-full" onClick={() => tx.writeContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "withdraw", args: [to || address] })} disabled={tx.isPending||tx.confirming}>
        {tx.isPending||tx.confirming ? "⟳ processing…" : "Withdraw all ETH →"}
      </button>
      <Status {...tx} />
    </div>
  );
}

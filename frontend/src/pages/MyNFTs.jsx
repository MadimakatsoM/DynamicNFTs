import { useState } from "react";
import { useAccount, useReadContract } from "wagmi";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../contract.js";

const KNOWN_IDS = [1,2,3,4,5,6,7,8,9,10];

function NFTCard({ tokenId, address }) {
  const { data: balance } = useReadContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "balanceOf",      args: [address, BigInt(tokenId)] });
  const { data: traits }  = useReadContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "getTokenTraits", args: [BigInt(tokenId)] });
  const { data: uri }     = useReadContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: "uri",            args: [BigInt(tokenId)] });
  if (!balance || balance === 0n) return null;
  return (
    <div className="nft-card">
      <div className="nft-num">#{tokenId}</div>
      <div className="nft-bal">× {balance.toString()} owned</div>
      {traits?.evolved && <div className="evolved-badge">✦ evolved</div>}
      {traits?.evolved ? (
        <>
          <div className="trait"><span className="trait-k">Type</span><span className="trait-v">{traits.traitType || "—"}</span></div>
          <div className="trait"><span className="trait-k">Value</span><span className="trait-v">{traits.traitValue || "—"}</span></div>
          <div className="trait"><span className="trait-k">Level</span><span className="trait-v" style={{ color:"var(--purple)" }}>{traits.level?.toString()}</span></div>
        </>
      ) : (
        <div className="trait"><span className="trait-k">Status</span><span className="trait-v" style={{ color:"var(--dim)" }}>not yet evolved</span></div>
      )}
      {uri && <div style={{ marginTop:"0.9rem" }}><a href={uri} target="_blank" rel="noreferrer" style={{ fontSize:"0.58rem", color:"var(--accent)", letterSpacing:"0.12em", textDecoration:"none", textTransform:"uppercase" }}>metadata ↗</a></div>}
    </div>
  );
}

export default function MyNFTs() {
  const { address } = useAccount();
  const [customId, setCustomId] = useState("");
  const [extra, setExtra]       = useState([]);
  const allIds = [...new Set([...KNOWN_IDS, ...extra])];
  function addId() {
    const n = Number(customId);
    if (n > 0 && !allIds.includes(n)) setExtra(s => [...s, n]);
    setCustomId("");
  }
  return (
    <div>
      <h1 className="page-title"><span className="page-title-accent">◈</span> My NFTs</h1>
      <div className="card" style={{ marginBottom:"1.5rem" }}>
        <div className="card-label">Look up a token</div>
        <div style={{ display:"flex", gap:"0.75rem", alignItems:"flex-end" }}>
          <div className="field" style={{ flex:1, marginBottom:0 }}>
            <label>Token ID</label>
            <input type="number" min="1" placeholder="e.g. 42" value={customId} onChange={e => setCustomId(e.target.value)} onKeyDown={e => e.key === "Enter" && addId()} />
          </div>
          <button className="btn" onClick={addId}>Check</button>
        </div>
      </div>
      <div className="g3">
        {allIds.map(id => <NFTCard key={id} tokenId={id} address={address} />)}
      </div>
      <div className="empty">
        <span className="empty-icon">🎴</span>
        Scanning token IDs 1–10 by default.<br />Use the lookup above to check any ID.
      </div>
    </div>
  );
}

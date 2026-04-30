import { Routes, Route, NavLink } from "react-router-dom";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";
import Mint from "./pages/Mint.jsx";
import MyNFTs from "./pages/MyNFTs.jsx";
import Admin from "./pages/Admin.jsx";
import "./App.css";

export default function App() {
  const { isConnected } = useAccount();
  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <span className="logo">◈ dNFT</span>
          {isConnected && (
            <nav className="nav">
              <NavLink to="/" end className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>Mint</NavLink>
              <NavLink to="/my-nfts" className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>My NFTs</NavLink>
              <NavLink to="/admin"   className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>Admin</NavLink>
            </nav>
          )}
        </div>
        <ConnectButton showBalance={false} chainStatus="icon" />
      </header>
      <main className="main">
        {!isConnected ? (
          <div className="wall">
            <div className="wall-inner">
              <span className="wall-emoji">🧬</span>
              <h1 className="wall-title">
                <span className="line1">Dynamic</span>
                <span className="line2">NFTs.</span>
              </h1>
              <div className="wall-tags">
                <span className="wall-tag">ERC-1155</span>
                <span className="wall-tag">Upgradeable</span>
                <span className="wall-tag">On-chain traits</span>
                <span className="wall-tag">Sepolia</span>
              </div>
              <p className="wall-sub">Tokens that evolve. Traits that update.<br />Connect your wallet to get started.</p>
              <ConnectButton />
            </div>
          </div>
        ) : (
          <Routes>
            <Route path="/"        element={<Mint />} />
            <Route path="/my-nfts" element={<MyNFTs />} />
            <Route path="/admin"   element={<Admin />} />
          </Routes>
        )}
      </main>
    </div>
  );
}

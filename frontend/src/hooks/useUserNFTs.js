import { useEffect, useState } from "react";
import { readContract } from "wagmi/actions";
import { CONTRACT_ABI, CONTRACT_ADDRESS } from "../contract";

export function useUserNFTs(address) {
  const [nfts, setNfts] = useState([]);

  useEffect(() => {
    if (!address) return;

    const fetchNFTs = async () => {
      let results = [];
      for (let tokenId = 0; tokenId < 50; tokenId++) {
  try {
    const balance = await readContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "balanceOf",
      args: [address, tokenId],
    });

    if (balance > 0n) {
      const uri = await readContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "uri",
        args: [tokenId],
      });

      results.push({
        tokenId,
        uri,
        balance: balance.toString(),
      });
    }
  } catch (e) {
    console.error("Failed to load token:", tokenId, e);
  }
}

























      setNfts(results);
    };

    fetchNFTs();
  }, [address]);

  return nfts;
}
const hre = require("hardhat");

async function main() {
  const contractAddress = "0xFFB0Cf9A112bd84702aA6c2cB04766936E95D0A0";

  const nft = await hre.ethers.getContractAt(
    "DynamicNFT1155",
    contractAddress
  );

  console.log("Setting level URIs...");

  await nft.setLevelURI(
    1,
    "ipfs://QmSxoy2HyWqfEYHkxicLiRjYGe3z7sCf4StMLTmR96JTQY"
  );

  await nft.setLevelURI(
    2,
    "ipfs://QmbvpjwE6Jj8yPAXudsfCCNmwboW9MWuztH4LYfCqEn9e2"
  );

  await nft.setLevelURI(
    3,
    "ipfs://QmPmZ5HjAL3xuiD5Z4YEQQQXv7BYKV9MWyGc7g59tj5Fe6"
  );

  await nft.setLevelURI(
    4,
    "ipfs://QmWusJXfTrHuAhVtHKVB6oAGYSnETua7BkkR57XMZqKwYk"
  );

  await nft.setLevelURI(
    5,
    "ipfs://QmatpHXQk8P2R7nnynPSwDxrXgbxR15KGv2NToSB73QFua"
  );

  await nft.setLevelURI(
    6,
    "ipfs://QmXjH5ug7GHdRNUujon7jdtT7ir4Jc7titxrXeYjZTPDBE"
  );

  console.log("✅ Levels initialized successfully");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
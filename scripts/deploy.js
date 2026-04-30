const { ethers, upgrades } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("Deploying with:", deployer.address);

  const DynamicNFT = await ethers.getContractFactory("DynamicNFT1155");

  const proxy = await upgrades.deployProxy(
    DynamicNFT,
    [
      "DynamicNFT1155",
      "DNFT",
      "ipfs://QmUCmue3rHnC3xTNL74uaxmJ1FgXoGi79i6g1ebGcb77RP/",
      deployer.address,
    ],
    {
      initializer: "initialize",
    }
  );

  await proxy.waitForDeployment();

  const address = await proxy.getAddress();

  console.log("✅ Proxy deployed to:", address);
  console.log("📌 Save this address in frontend contract.js");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
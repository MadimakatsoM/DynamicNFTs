const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("DynamicNFT1155", function () {
  let contract;
  let owner, minter, pauser, metadata, user1, user2;

  const BASE_URI = "ipfs://QmUCmue3rHnC3xTNL74uaxmJ1FgXoGi79i6g1ebGcb77RP/";
  const TOKEN_ID = 1n;
  const TOKEN_ID_2 = 2n;

  const MINTER_ROLE   = ethers.keccak256(ethers.toUtf8Bytes("MINTER_ROLE"));
  const PAUSER_ROLE   = ethers.keccak256(ethers.toUtf8Bytes("PAUSER_ROLE"));
  const UPGRADER_ROLE = ethers.keccak256(ethers.toUtf8Bytes("UPGRADER_ROLE"));
  const METADATA_ROLE = ethers.keccak256(ethers.toUtf8Bytes("METADATA_ROLE"));
  const DEFAULT_ADMIN = ethers.ZeroHash;

  beforeEach(async function () {
    [owner, minter, pauser, metadata, user1, user2] = await ethers.getSigners();

    const Factory = await ethers.getContractFactory("DynamicNFT1155");

    contract = await upgrades.deployProxy(
      Factory,
      ["DynamicNFT1155", "DNFT", BASE_URI, owner.address],
      { initializer: "initialize" }
    );

    await contract.waitForDeployment();

    await contract.grantRole(MINTER_ROLE,   minter.address);
    await contract.grantRole(PAUSER_ROLE,   pauser.address);
    await contract.grantRole(METADATA_ROLE, metadata.address);
  });

  describe("Initialization", function () {
    it("sets name and symbol", async function () {
      expect(await contract.name()).to.equal("DynamicNFT1155");
      expect(await contract.symbol()).to.equal("DNFT");
    });

    it("grants all roles to admin", async function () {
      expect(await contract.hasRole(DEFAULT_ADMIN,  owner.address)).to.be.true;
      expect(await contract.hasRole(MINTER_ROLE,    owner.address)).to.be.true;
      expect(await contract.hasRole(PAUSER_ROLE,    owner.address)).to.be.true;
      expect(await contract.hasRole(UPGRADER_ROLE,  owner.address)).to.be.true;
      expect(await contract.hasRole(METADATA_ROLE,  owner.address)).to.be.true;
    });

    it("starts unpaused", async function () {
      expect(await contract.paused()).to.be.false;
    });

    it("reverts if admin is zero address", async function () {
      const Factory = await ethers.getContractFactory("DynamicNFT1155");
      await expect(
        upgrades.deployProxy(
          Factory,
          ["DynamicNFT1155", "DNFT", BASE_URI, ethers.ZeroAddress],
          { initializer: "initialize" }
        )
      ).to.be.revertedWithCustomError(contract, "ZeroAddress");
    });
  });

  describe("adminMint", function () {
    it("mints tokens to a user", async function () {
      await contract.connect(minter).adminMint(user1.address, TOKEN_ID, 5n, "0x");
      expect(await contract.balanceOf(user1.address, TOKEN_ID)).to.equal(5n);
    });

    it("emits TokenMinted event", async function () {
      await expect(
        contract.connect(minter).adminMint(user1.address, TOKEN_ID, 3n, "0x")
      )
        .to.emit(contract, "TokenMinted")
        .withArgs(user1.address, TOKEN_ID, 3n);
    });

    it("reverts if caller lacks MINTER_ROLE", async function () {
      await expect(
        contract.connect(user1).adminMint(user1.address, TOKEN_ID, 1n, "0x")
      ).to.be.reverted;
    });

    it("reverts on zero address recipient", async function () {
      await expect(
        contract.connect(minter).adminMint(ethers.ZeroAddress, TOKEN_ID, 1n, "0x")
      ).to.be.revertedWithCustomError(contract, "ZeroAddress");
    });

    it("reverts on zero amount", async function () {
      await expect(
        contract.connect(minter).adminMint(user1.address, TOKEN_ID, 0n, "0x")
      ).to.be.revertedWithCustomError(contract, "InvalidAmount");
    });

    it("respects maxSupply cap", async function () {
      await contract.setMaxSupply(TOKEN_ID, 5n);
      await contract.connect(minter).adminMint(user1.address, TOKEN_ID, 5n, "0x");
      await expect(
        contract.connect(minter).adminMint(user1.address, TOKEN_ID, 1n, "0x")
      ).to.be.revertedWithCustomError(contract, "MaxSupplyExceeded");
    });

    it("reverts when paused", async function () {
      await contract.connect(pauser).pause();
      await expect(
        contract.connect(minter).adminMint(user1.address, TOKEN_ID, 1n, "0x")
      ).to.be.reverted;
    });
  });

  describe("adminMintBatch", function () {
    it("mints multiple token types at once", async function () {
      await contract.connect(minter).adminMintBatch(
        user1.address,
        [TOKEN_ID, TOKEN_ID_2],
        [3n, 7n],
        "0x"
      );
      expect(await contract.balanceOf(user1.address, TOKEN_ID)).to.equal(3n);
      expect(await contract.balanceOf(user1.address, TOKEN_ID_2)).to.equal(7n);
    });

    it("reverts if any token exceeds maxSupply", async function () {
      await contract.setMaxSupply(TOKEN_ID, 2n);
      await expect(
        contract.connect(minter).adminMintBatch(
          user1.address,
          [TOKEN_ID, TOKEN_ID_2],
          [5n, 1n],
          "0x"
        )
      ).to.be.revertedWithCustomError(contract, "MaxSupplyExceeded");
    });
  });

  describe("publicMint", function () {
    const PRICE = ethers.parseEther("0.01");

    beforeEach(async function () {
      await contract.setMintPrice(TOKEN_ID, PRICE);
    });

    it("mints when correct ETH is sent", async function () {
      await contract.connect(user1).publicMint(TOKEN_ID, 2n, "0x", {
        value: PRICE * 2n,
      });
      expect(await contract.balanceOf(user1.address, TOKEN_ID)).to.equal(2n);
    });

    it("accepts overpayment", async function () {
      await contract.connect(user1).publicMint(TOKEN_ID, 1n, "0x", {
        value: PRICE * 5n,
      });
      expect(await contract.balanceOf(user1.address, TOKEN_ID)).to.equal(1n);
    });

    it("reverts on insufficient payment", async function () {
      await expect(
        contract.connect(user1).publicMint(TOKEN_ID, 2n, "0x", { value: PRICE })
      ).to.be.revertedWithCustomError(contract, "InsufficientPayment");
    });

    it("reverts on zero amount", async function () {
      await expect(
        contract.connect(user1).publicMint(TOKEN_ID, 0n, "0x", { value: 0n })
      ).to.be.revertedWithCustomError(contract, "InvalidAmount");
    });

    it("reverts when paused", async function () {
      await contract.connect(pauser).pause();
      await expect(
        contract.connect(user1).publicMint(TOKEN_ID, 1n, "0x", { value: PRICE })
      ).to.be.reverted;
    });

    it("accumulates ETH in the contract", async function () {
      await contract.connect(user1).publicMint(TOKEN_ID, 3n, "0x", {
        value: PRICE * 3n,
      });
      const bal = await ethers.provider.getBalance(await contract.getAddress());
      expect(bal).to.equal(PRICE * 3n);
    });
  });

  describe("evolveToken", function () {
    beforeEach(async function () {
      await contract.adminMint(user1.address, TOKEN_ID, 1n, "0x");
    });

    it("updates token traits", async function () {
      await contract.connect(metadata).evolveToken(TOKEN_ID, "Power", "Fire", 5n);
      const traits = await contract.getTokenTraits(TOKEN_ID);
      expect(traits.traitType).to.equal("Power");
      expect(traits.traitValue).to.equal("Fire");
      expect(traits.level).to.equal(5n);
      expect(traits.evolved).to.be.true;
    });

    it("emits TokenEvolved event", async function () {
      await expect(
        contract.connect(metadata).evolveToken(TOKEN_ID, "Speed", "Lightning", 10n)
      )
        .to.emit(contract, "TokenEvolved")
        .withArgs(TOKEN_ID, "Lightning", 10n);
    });

    it("reverts on non-existent token", async function () {
      await expect(
        contract.connect(metadata).evolveToken(999n, "Type", "Val", 1n)
      ).to.be.revertedWithCustomError(contract, "TokenDoesNotExist");
    });

    it("reverts without METADATA_ROLE", async function () {
      await expect(
        contract.connect(user1).evolveToken(TOKEN_ID, "Type", "Val", 1n)
      ).to.be.reverted;
    });

    it("records lastUpdated timestamp", async function () {
      const tx = await contract.connect(metadata).evolveToken(TOKEN_ID, "X", "Y", 1n);
      const receipt = await tx.wait();
      const block = await ethers.provider.getBlock(receipt.blockNumber);
      const traits = await contract.getTokenTraits(TOKEN_ID);
      expect(traits.lastUpdated).to.equal(BigInt(block.timestamp));
    });
  });

  describe("setOnChainURI / uri", function () {
    it("sets and returns on-chain URI", async function () {
      const dataURI = "data:application/json;base64,eyJuYW1lIjoidGVzdCJ9";
      await contract.connect(metadata).setOnChainURI(TOKEN_ID, dataURI);
      expect(await contract.uri(TOKEN_ID)).to.equal(dataURI);
    });

    it("emits MetadataUpdated event", async function () {
      await expect(contract.connect(metadata).setOnChainURI(TOKEN_ID, "ipfs://Qm123"))
        .to.emit(contract, "MetadataUpdated")
        .withArgs(TOKEN_ID, "ipfs://Qm123");
    });

    it("reverts without METADATA_ROLE", async function () {
      await expect(
        contract.connect(user1).setOnChainURI(TOKEN_ID, "ipfs://Qm123")
      ).to.be.reverted;
    });
  });

  describe("Pause", function () {
    it("pauses and unpauses", async function () {
      await contract.connect(pauser).pause();
      expect(await contract.paused()).to.be.true;
      await contract.connect(pauser).unpause();
      expect(await contract.paused()).to.be.false;
    });

    it("blocks transfers while paused", async function () {
      await contract.adminMint(user1.address, TOKEN_ID, 5n, "0x");
      await contract.connect(pauser).pause();
      await expect(
        contract.connect(user1).safeTransferFrom(
          user1.address, user2.address, TOKEN_ID, 1n, "0x"
        )
      ).to.be.reverted;
    });

    it("reverts pause without PAUSER_ROLE", async function () {
      await expect(contract.connect(user1).pause()).to.be.reverted;
    });
  });

  describe("withdraw", function () {
    const PRICE = ethers.parseEther("0.05");

    beforeEach(async function () {
      await contract.setMintPrice(TOKEN_ID, PRICE);
      await contract.connect(user1).publicMint(TOKEN_ID, 1n, "0x", { value: PRICE });
    });

    it("sends contract balance to recipient", async function () {
      const before = await ethers.provider.getBalance(user2.address);
      await contract.withdraw(user2.address);
      const after = await ethers.provider.getBalance(user2.address);
      expect(after - before).to.equal(PRICE);
    });

    it("emits Withdrawn event", async function () {
      await expect(contract.withdraw(user2.address))
        .to.emit(contract, "Withdrawn")
        .withArgs(user2.address, PRICE);
    });

    it("reverts on zero address", async function () {
      await expect(
        contract.withdraw(ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(contract, "ZeroAddress");
    });

    it("reverts without DEFAULT_ADMIN_ROLE", async function () {
      await expect(contract.connect(user1).withdraw(user1.address)).to.be.reverted;
    });
  });

  describe("Config", function () {
    it("setMaxSupply updates mapping", async function () {
      await contract.setMaxSupply(TOKEN_ID, 100n);
      expect(await contract.maxSupply(TOKEN_ID)).to.equal(100n);
    });

    it("setMintPrice updates mapping", async function () {
      const price = ethers.parseEther("0.1");
      await contract.setMintPrice(TOKEN_ID, price);
      expect(await contract.mintPrice(TOKEN_ID)).to.equal(price);
    });

    it("setBaseURI reverts without admin role", async function () {
      await expect(
        contract.connect(user1).setBaseURI("ipfs://new/")
      ).to.be.reverted;
    });
  });

  describe("supportsInterface", function () {
    it("supports ERC1155", async function () {
      expect(await contract.supportsInterface("0xd9b67a26")).to.be.true;
    });

    it("supports AccessControl", async function () {
      expect(await contract.supportsInterface("0x7965db0b")).to.be.true;
    });

    it("supports ERC165", async function () {
      expect(await contract.supportsInterface("0x01ffc9a7")).to.be.true;
    });
  });
});

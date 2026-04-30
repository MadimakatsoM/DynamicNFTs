// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "@openzeppelin/contracts-upgradeable/token/ERC1155/ERC1155Upgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/security/PausableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/security/ReentrancyGuardUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/token/ERC1155/extensions/ERC1155SupplyUpgradeable.sol";

contract DynamicNFT1155 is
    Initializable,
    ERC1155Upgradeable,
    ERC1155SupplyUpgradeable,
    AccessControlUpgradeable,
    PausableUpgradeable,
    ReentrancyGuardUpgradeable,
    UUPSUpgradeable
{
    bytes32 public constant MINTER_ROLE   = keccak256("MINTER_ROLE");
    bytes32 public constant PAUSER_ROLE   = keccak256("PAUSER_ROLE");
    bytes32 public constant UPGRADER_ROLE = keccak256("UPGRADER_ROLE");
    bytes32 public constant METADATA_ROLE = keccak256("METADATA_ROLE");

    string public name;
    string public symbol;

    mapping(uint256 => uint256) public maxSupply;
    mapping(uint256 => uint256) public mintPrice;
    mapping(uint256 => uint256) public tokenLevel;
    mapping(uint256 => string) public levelURI;

    struct TokenTraits {
        string traitType;
        string traitValue;
        uint256 level;
        uint256 lastUpdated;
        bool evolved;
    }

    mapping(uint256 => TokenTraits) private _tokenTraits;
    mapping(uint256 => string) private _onChainURI;

    event TokenMinted(address indexed to, uint256 indexed tokenId, uint256 amount);
    event TokenEvolved(uint256 indexed tokenId, string newTrait, uint256 newLevel);
    event MetadataUpdated(uint256 indexed tokenId, string uri);
    event Withdrawn(address indexed to, uint256 amount);

    error MaxSupplyExceeded(uint256 tokenId, uint256 requested, uint256 remaining);
    error InsufficientPayment(uint256 required, uint256 sent);
    error WithdrawFailed();
    error TokenDoesNotExist(uint256 tokenId);
    error ZeroAddress();
    error InvalidAmount();

    constructor() {
        _disableInitializers();
    }

    function initialize(
        string memory _name,
        string memory _symbol,
        string memory _baseURI,
        address admin
    ) public initializer {
        if (admin == address(0)) revert ZeroAddress();

        __ERC1155_init(_baseURI);
        __ERC1155Supply_init();
        __AccessControl_init();
        __Pausable_init();
        __ReentrancyGuard_init();
        __UUPSUpgradeable_init();

        name = _name;
        symbol = _symbol;

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(MINTER_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
        _grantRole(UPGRADER_ROLE, admin);
        _grantRole(METADATA_ROLE, admin);
    }


    function adminMint(
        address to,
        uint256 tokenId,
        uint256 amount,
        bytes calldata data
    ) external onlyRole(MINTER_ROLE) whenNotPaused {
        if (to == address(0)) revert ZeroAddress();
        if (amount == 0) revert InvalidAmount();

        _checkMaxSupply(tokenId, amount);
        _mint(to, tokenId, amount, data);

        emit TokenMinted(to, tokenId, amount);
    }

    function setLevelURI(uint256 level, string calldata uri) external onlyRole(DEFAULT_ADMIN_ROLE) {
    levelURI[level] = uri;
    }

    function publicMint(
        uint256 tokenId,
        uint256 amount,
        bytes calldata data
    ) external payable whenNotPaused nonReentrant {
        if (amount == 0) revert InvalidAmount();

        uint256 required = mintPrice[tokenId] * amount;
        if (msg.value < required) revert InsufficientPayment(required, msg.value);

        _checkMaxSupply(tokenId, amount);
        _mint(msg.sender, tokenId, amount, data);

        emit TokenMinted(msg.sender, tokenId, amount);
    }

    function adminMintBatch(
        address to,
        uint256[] calldata tokenIds,
        uint256[] calldata amounts,
        bytes calldata data
    ) external onlyRole(MINTER_ROLE) whenNotPaused {
        if (to == address(0)) revert ZeroAddress();

        for (uint256 i; i < tokenIds.length; ++i) {
            _checkMaxSupply(tokenIds[i], amounts[i]);
        }

        _mintBatch(to, tokenIds, amounts, data);
    }

    function evolveToken(
    uint256 tokenId,
    string calldata traitType,
    string calldata traitValue,
    uint256 newLevel
    ) external onlyRole(METADATA_ROLE) {

    if (!exists(tokenId)) revert TokenDoesNotExist(tokenId);

    TokenTraits storage t = _tokenTraits[tokenId];

    t.traitType = traitType;
    t.traitValue = traitValue;
    t.level = newLevel;
    t.lastUpdated = block.timestamp;
    t.evolved = true;

    tokenLevel[tokenId] = newLevel;

    emit TokenEvolved(tokenId, traitValue, newLevel);
    }
    function setOnChainURI(uint256 tokenId, string calldata dataURI)
        external
        onlyRole(METADATA_ROLE)
    {
        _onChainURI[tokenId] = dataURI;
        emit MetadataUpdated(tokenId, dataURI);
    }

    function getTokenTraits(uint256 tokenId)
        external
        view
        returns (TokenTraits memory)
    {
        return _tokenTraits[tokenId];
    }
    
    function uri(uint256 tokenId)
    public
    view
    override
    returns (string memory)
    {
    uint256 level = tokenLevel[tokenId];

    string memory levelMetadata = levelURI[level];

    if (bytes(levelMetadata).length > 0) {
        return levelMetadata;
    }

    return super.uri(tokenId);
    }

    function setBaseURI(string calldata newBaseURI)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        _setURI(newBaseURI);
    }


    function setMaxSupply(uint256 tokenId, uint256 _maxSupply)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        maxSupply[tokenId] = _maxSupply;
    }

    function setMintPrice(uint256 tokenId, uint256 price)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        mintPrice[tokenId] = price;
    }


    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    function withdraw(address payable to)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
        nonReentrant
    {
        if (to == address(0)) revert ZeroAddress();

        uint256 balance = address(this).balance;
        (bool ok, ) = to.call{value: balance}("");
        if (!ok) revert WithdrawFailed();

        emit Withdrawn(to, balance);
    }


    function _checkMaxSupply(uint256 tokenId, uint256 amount) internal view {
        uint256 cap = maxSupply[tokenId];
        if (cap > 0) {
            uint256 minted = totalSupply(tokenId);
            if (minted + amount > cap) {
                revert MaxSupplyExceeded(tokenId, amount, cap - minted);
            }
        }
    }


    /**
     * @dev OZ v4 hook — replaces v5's _update().
     *      Satisfies both ERC1155Upgradeable and ERC1155SupplyUpgradeable,
     *      and enforces the pause guard across all mints, burns, and transfers.
     */
    function _beforeTokenTransfer(
        address operator,
        address from,
        address to,
        uint256[] memory ids,
        uint256[] memory amounts,
        bytes memory data
    )
        internal
        override(ERC1155Upgradeable, ERC1155SupplyUpgradeable)
        whenNotPaused
    {
        super._beforeTokenTransfer(operator, from, to, ids, amounts, data);
    }

    function _authorizeUpgrade(address newImplementation)
        internal
        override
        onlyRole(UPGRADER_ROLE)
    {}

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC1155Upgradeable, AccessControlUpgradeable)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
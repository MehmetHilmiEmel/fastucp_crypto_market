// utils/contract.js

export const CONTRACT_ABI = [
  "function createOrder(string memory orderId, address payable _seller) public payable",
  
  // Other functions
  "function releaseFunds(string memory orderId) public",
  "function refundOrder(string memory orderId) public",
  
  // Events
  "event OrderCreated(string orderId, address buyer, address seller, uint256 amount)",
  "event FundsReleased(string orderId, address seller, uint256 amount)",
  "event OrderRefunded(string orderId, address buyer, uint256 amount)"
];

export const CONTRACT_ADDRESS = "0xDf124B4545f24Dcb5dD2e0fC634F03c5c359CC38";
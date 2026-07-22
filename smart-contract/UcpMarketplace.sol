// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Reentrancy Protection (Simplified version)
abstract contract ReentrancyGuard {
    uint256 private constant _NOT_ENTERED = 1;
    uint256 private constant _ENTERED = 2;
    uint256 private _status;
    constructor() { _status = _NOT_ENTERED; }
    modifier nonReentrant() {
        require(_status != _ENTERED, "ReentrancyGuard: reentrant call");
        _status = _ENTERED;
        _;
        _status = _NOT_ENTERED;
    }
}

contract UcpMarketplace is ReentrancyGuard {
    address public admin; // Backend wallet (The API signer)

    struct Order {
        uint256 amount;
        address payable seller; // Who will receive the funds?
        address payable buyer;  // Who receives the refund if needed?
        bool exists;
        bool released; // Are funds released to seller?
        bool refunded; // Are funds refunded to buyer?
    }

    mapping(string => Order) public orders;

    event OrderCreated(string orderId, address buyer, address seller, uint256 amount);
    event FundsReleased(string orderId, address seller, uint256 amount);
    event OrderRefunded(string orderId, address buyer, uint256 amount);

    constructor() {
        admin = msg.sender; 
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only Admin");
        _;
    }

    // 1. CREATE ORDER (Lock Funds)
    // The buyer calls this function ONCE for the entire cart. 
    // amount = total price of all items.
    function createOrder(string memory orderId, address payable _seller) public payable nonReentrant {
        require(msg.value > 0, "Amount cannot be 0");
        require(!orders[orderId].exists, "Order ID already exists");

        orders[orderId] = Order({
            amount: msg.value,
            seller: _seller,
            buyer: payable(msg.sender), // Store buyer for potential refund
            exists: true,
            released: false,
            refunded: false
        });

        emit OrderCreated(orderId, msg.sender, _seller, msg.value);
    }

    // 2. CONFIRM DELIVERY (Funds to Seller)
    function releaseFunds(string memory orderId) public onlyAdmin nonReentrant {
        Order storage order = orders[orderId];
        require(order.exists, "Order does not exist");
        require(!order.released && !order.refunded, "Transaction already completed");

        order.released = true;
        
        // Send funds to seller
        (bool success, ) = order.seller.call{value: order.amount}("");
        require(success, "Transfer failed");

        emit FundsReleased(orderId, order.seller, order.amount);
    }

    // 3. REFUND MECHANISM (Funds to Buyer) - NEW FEATURE
    // This runs if the seller says "out of stock" or cancels.
    function refundOrder(string memory orderId) public onlyAdmin nonReentrant {
        Order storage order = orders[orderId];
        require(order.exists, "Order does not exist");
        require(!order.released && !order.refunded, "Transaction already completed");

        order.refunded = true;

        // Send funds back to BUYER
        (bool success, ) = order.buyer.call{value: order.amount}("");
        require(success, "Refund failed");

        emit OrderRefunded(orderId, order.buyer, order.amount);
    }
}


// Old contract:
// 0xD932ECF11135dA53c960aB85a0908DAd736dD517
// New contract (Make sure to update this in your frontend/backend config):
// 0xDf124B4545f24Dcb5dD2e0fC634F03c5c359CC38
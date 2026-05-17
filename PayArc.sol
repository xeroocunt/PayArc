// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title PayArc Subscriptions
 * @dev A decentralized recurring payment protocol for the Arc Network.
 * Users authorize a specific monthly allowance in an ERC20 token (e.g. USDC).
 * Vendors can only pull this exact amount once every 30 days.
 */

interface IERC20 {
    function transferFrom(address sender, address recipient, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

contract PayArc {
    IERC20 public paymentToken;

    struct Subscription {
        uint256 amount;          // Monthly allowance (e.g. 15 USDC)
        uint256 lastPaymentTime; // Timestamp of the last successful pull
        bool isActive;           // Status of the subscription
        bool isPaused;           // User can temporarily pause the pull without revoking
    }

    // Mapping: Subscriber -> Vendor -> Subscription Details
    mapping(address => mapping(address => Subscription)) public subscriptions;

    event SubscriptionAuthorized(address indexed subscriber, address indexed vendor, uint256 amount);
    event SubscriptionRevoked(address indexed subscriber, address indexed vendor);
    event SubscriptionPaused(address indexed subscriber, address indexed vendor);
    event SubscriptionResumed(address indexed subscriber, address indexed vendor);
    event PaymentProcessed(address indexed subscriber, address indexed vendor, uint256 amount, uint256 timestamp);

    constructor(address _paymentToken) {
        paymentToken = IERC20(_paymentToken);
    }

    /**
     * @dev Called by the user to authorize a recurring payment.
     * @param vendor The address of the service provider.
     * @param amount The exact amount allowed to be pulled per month.
     */
    function authorizeSubscription(address vendor, uint256 amount) external {
        require(amount > 0, "Amount must be greater than 0");
        
        subscriptions[msg.sender][vendor] = Subscription({
            amount: amount,
            lastPaymentTime: 0, // 0 means no payment has been pulled yet
            isActive: true,
            isPaused: false
        });

        emit SubscriptionAuthorized(msg.sender, vendor, amount);
    }

    /**
     * @dev Called by the user to instantly revoke access to their funds.
     * @param vendor The address of the service provider.
     */
    function revokeSubscription(address vendor) external {
        require(subscriptions[msg.sender][vendor].isActive, "Subscription is not active");
        
        subscriptions[msg.sender][vendor].isActive = false;
        subscriptions[msg.sender][vendor].amount = 0;

        emit SubscriptionRevoked(msg.sender, vendor);
    }

    /**
     * @dev Called by the user to temporarily pause a subscription without destroying its history.
     */
    function pauseSubscription(address vendor) external {
        require(subscriptions[msg.sender][vendor].isActive, "Subscription is not active");
        require(!subscriptions[msg.sender][vendor].isPaused, "Already paused");
        
        subscriptions[msg.sender][vendor].isPaused = true;
        emit SubscriptionPaused(msg.sender, vendor);
    }

    /**
     * @dev Called by the user to resume a paused subscription.
     */
    function resumeSubscription(address vendor) external {
        require(subscriptions[msg.sender][vendor].isActive, "Subscription is not active");
        require(subscriptions[msg.sender][vendor].isPaused, "Not paused");
        
        subscriptions[msg.sender][vendor].isPaused = false;
        emit SubscriptionResumed(msg.sender, vendor);
    }

    /**
     * @dev Called by the VENDOR to pull the authorized funds from the user.
     * Protects the user by enforcing a strict 30-day (2592000 seconds) cooldown.
     * @param subscriber The address of the user who authorized the payment.
     */
    function processPayment(address subscriber) external {
        Subscription storage sub = subscriptions[subscriber][msg.sender];
        
        require(sub.isActive, "Subscription is not active");
        require(!sub.isPaused, "Subscription is currently paused by the user");
        require(block.timestamp >= sub.lastPaymentTime + 30 days, "Payment already processed this month");
        
        // Update state before external call to prevent reentrancy
        sub.lastPaymentTime = block.timestamp;

        // Execute the pull payment
        // NOTE: The subscriber MUST have called `approve()` on the ERC20 token contract
        // allowing this PayArc contract to spend their tokens.
        bool success = paymentToken.transferFrom(subscriber, msg.sender, sub.amount);
        require(success, "Token transfer failed. Check user balance and allowance.");

        emit PaymentProcessed(subscriber, msg.sender, sub.amount, block.timestamp);
    }

    /**
     * @dev Helper function to check how much time is left before the next payment.
     */
    function timeUntilNextPayment(address subscriber, address vendor) external view returns (uint256) {
        Subscription memory sub = subscriptions[subscriber][vendor];
        if (!sub.isActive) return 0;
        
        uint256 nextAvailableTime = sub.lastPaymentTime + 30 days;
        if (block.timestamp >= nextAvailableTime) {
            return 0; // Ready to be pulled right now
        } else {
            return nextAvailableTime - block.timestamp;
        }
    }
}

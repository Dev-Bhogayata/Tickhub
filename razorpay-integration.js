// Razorpay Payment Integration - Backend and Frontend

// Backend: Order Creation and Verification
const express = require('express');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const mongoose = require('mongoose');

// Initialize Razorpay with your key (in production, use environment variables)
const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_XXXXXXXXXXXXXXXX', // Test key
    key_secret: process.env.RAZORPAY_KEY_SECRET || 'rzp_test_XXXXXXXXXXXXXXXX' // Test secret
});

// Payment Order Creation Endpoint
app.post('/create-order', async (req, res) => {
    try {
        const { amount, currency, movieDetails, userDetails } = req.body;
        
        // Validate input
        if (!amount || !movieDetails || !userDetails) {
            return res.status(400).json({ 
                error: 'Missing required fields' 
            });
        }
        
        // Create Razorpay order
        const options = {
            amount: amount * 100, // Convert to paise
            currency: currency || 'INR',
            receipt: `order_${Date.now()}`,
            notes: {
                movieName: movieDetails.name,
                theaterName: movieDetails.theater,
                showTime: movieDetails.showTime,
                seats: movieDetails.seats,
                userEmail: userDetails.email,
                userName: userDetails.name
            },
            payment_capture: 1
        };
        
        const order = await razorpay.orders.create(options);
        
        // Store order in database
        const paymentRecord = new Payment({
            orderId: order.id,
            receipt: order.receipt,
            amount: amount,
            currency: currency,
            movieDetails,
            userDetails,
            status: 'created',
            createdAt: new Date()
        });
        
        await paymentRecord.save();
        
        res.json({
            success: true,
            order: order,
            key_id: process.env.RAZORPAY_KEY_ID
        });
        
    } catch (error) {
        console.error('Order creation error:', error);
        res.status(500).json({ 
            error: 'Failed to create payment order' 
        });
    }
});

// Payment Verification Endpoint
app.post('/verify-payment', async (req, res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature
        } = req.body;
        
        // Verify signature
        const secret = process.env.RAZORPAY_KEY_SECRET || 'rzp_test_XXXXXXXXXXXXXXXX';
        const body = razorpay_order_id + '|' + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac('sha256', secret)
            .update(body.toString())
            .digest('hex');
        
        const isAuthentic = expectedSignature === razorpay_signature;
        
        if (isAuthentic) {
            // Update payment record
            await Payment.findOneAndUpdate(
                { orderId: razorpay_order_id },
                { 
                    status: 'success',
                    paymentId: razorpay_payment_id,
                    signature: razorpay_signature,
                    verifiedAt: new Date()
                }
            );
            
            // Update booking status
            await Booking.findOneAndUpdate(
                { paymentOrderId: razorpay_order_id },
                { 
                    status: 'confirmed',
                    paymentStatus: 'success',
                    paymentId: razorpay_payment_id
                }
            );
            
            // Send confirmation email/SMS
            await sendConfirmationEmail(req.body.userDetails);
            
            res.json({
                success: true,
                message: 'Payment verified successfully'
            });
        } else {
            // Payment failed
            await Payment.findOneAndUpdate(
                { orderId: razorpay_order_id },
                { 
                    status: 'failed',
                    failureReason: 'Invalid signature'
                }
            );
            
            res.status(400).json({
                success: false,
                error: 'Payment verification failed'
            });
        }
        
    } catch (error) {
        console.error('Payment verification error:', error);
        res.status(500).json({ 
            error: 'Payment verification failed' 
        });
    }
});

// Razorpay Webhook Handler
app.post('/razorpay-webhook', (req, res) => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const receivedSignature = req.headers['x-razorpay-signature'];
    
    // Verify webhook signature
    const body = JSON.stringify(req.body);
    const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(body)
        .digest('hex');
    
    if (receivedSignature === expectedSignature) {
        const event = req.body.event;
        
        switch (event) {
            case 'payment.captured':
                // Payment successfully captured
                handlePaymentSuccess(req.body.payload.payment.entity);
                break;
                
            case 'payment.failed':
                // Payment failed
                handlePaymentFailure(req.body.payload.payment.entity);
                break;
                
            case 'order.paid':
                // Order paid
                handleOrderPaid(req.body.payload.order.entity);
                break;
        }
        
        res.json({ status: 'ok' });
    } else {
        res.status(400).json({ error: 'Invalid webhook signature' });
    }
});

// Helper Functions
async function handlePaymentSuccess(payment) {
    try {
        await Payment.findOneAndUpdate(
            { paymentId: payment.id },
            { 
                status: 'success',
                capturedAt: new Date(),
                method: payment.method,
                bank: payment.bank
            }
        );
        
        console.log('Payment successful:', payment.id);
    } catch (error) {
        console.error('Error handling payment success:', error);
    }
}

async function handlePaymentFailure(payment) {
    try {
        await Payment.findOneAndUpdate(
            { paymentId: payment.id },
            { 
                status: 'failed',
                failureReason: payment.error_description,
                errorCode: payment.error_code
            }
        );
        
        console.log('Payment failed:', payment.id, payment.error_description);
    } catch (error) {
        console.error('Error handling payment failure:', error);
    }
}

async function sendConfirmationEmail(userDetails) {
    // Email sending logic here
    console.log('Confirmation email sent to:', userDetails.email);
}

// Frontend: Razorpay Integration
class RazorpayPayment {
    constructor() {
        this.razorpay = null;
        this.orderData = null;
        this.movieDetails = null;
        this.userDetails = null;
    }
    
    // Initialize payment with booking details
    async initializePayment(movieDetails, userDetails, amount) {
        try {
            this.movieDetails = movieDetails;
            this.userDetails = userDetails;
            
            // Create order from backend
            const response = await fetch('/create-order', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    amount: amount,
                    currency: 'INR',
                    movieDetails: movieDetails,
                    userDetails: userDetails
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.orderData = data.order;
                this.setupRazorpay(data.key_id);
                return true;
            } else {
                console.error('Failed to create order:', data.error);
                return false;
            }
        } catch (error) {
            console.error('Payment initialization error:', error);
            return false;
        }
    }
    
    // Setup Razorpay instance
    setupRazorpay(keyId) {
        const options = {
            key: keyId,
            amount: this.orderData.amount,
            currency: this.orderData.currency,
            name: 'TickHub',
            description: `Movie: ${this.movieDetails.name}`,
            image: '/images/logo.png',
            order_id: this.orderData.id,
            handler: (response) => {
                this.handlePaymentSuccess(response);
            },
            prefill: {
                name: this.userDetails.name,
                email: this.userDetails.email,
                contact: this.userDetails.phone
            },
            notes: {
                movieName: this.movieDetails.name,
                theaterName: this.movieDetails.theater,
                showTime: this.movieDetails.showTime,
                seats: this.movieDetails.seats
            },
            theme: {
                color: '#ff3d3d',
                backdrop_color: '#0f0f0f'
            },
            modal: {
                ondismiss: () => {
                    this.handlePaymentDismiss();
                },
                escape: true,
                handleback: true,
                confirm_close: true,
                persist: 'none'
            }
        };
        
        this.razorpay = new Razorpay(options);
    }
    
    // Open Razorpay payment modal
    openPaymentModal() {
        if (this.razorpay) {
            this.razorpay.open();
            this.showPaymentProcessing();
        }
    }
    
    // Handle successful payment
    async handlePaymentSuccess(response) {
        try {
            // Verify payment on backend
            const verifyResponse = await fetch('/verify-payment', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature
                })
            });
            
            const data = await verifyResponse.json();
            
            if (data.success) {
                this.showPaymentSuccess();
                this.downloadTicket();
            } else {
                this.showPaymentError('Payment verification failed');
            }
        } catch (error) {
            console.error('Payment success handling error:', error);
            this.showPaymentError('Payment processing error');
        }
    }
    
    // Handle payment dismissal
    handlePaymentDismiss() {
        this.showPaymentError('Payment was cancelled');
    }
    
    // UI State Methods
    showPaymentProcessing() {
        const btn = document.querySelector('.confirm-btn');
        if (btn) {
            btn.classList.add('loading');
            btn.innerHTML = '<i class="fas fa-spinner"></i> Processing...';
            btn.disabled = true;
        }
        
        this.updatePaymentStatus('Processing payment...');
    }
    
    showPaymentSuccess() {
        const successOverlay = document.getElementById('successOverlay');
        const paymentStatus = document.querySelector('.payment-status');
        
        if (successOverlay) {
            successOverlay.classList.add('show');
        }
        
        if (paymentStatus) {
            paymentStatus.classList.remove('waiting');
            paymentStatus.classList.add('success');
            paymentStatus.innerHTML = '<i class="fas fa-check-circle"></i> Payment Successful!';
        }
        
        this.hidePaymentProcessing();
    }
    
    showPaymentError(message) {
        const paymentStatus = document.querySelector('.payment-status');
        
        if (paymentStatus) {
            paymentStatus.classList.remove('waiting');
            paymentStatus.classList.add('failed');
            paymentStatus.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
        }
        
        this.showRetryOption();
        this.hidePaymentProcessing();
    }
    
    showRetryOption() {
        const btn = document.querySelector('.confirm-btn');
        if (btn) {
            btn.classList.remove('loading');
            btn.innerHTML = '<i class="fas fa-redo"></i> Retry Payment';
            btn.disabled = false;
            btn.onclick = () => this.openPaymentModal();
        }
    }
    
    hidePaymentProcessing() {
        const btn = document.querySelector('.confirm-btn');
        if (btn) {
            btn.classList.remove('loading');
            btn.disabled = false;
        }
    }
    
    updatePaymentStatus(message) {
        const statusElement = document.querySelector('.payment-status');
        if (statusElement) {
            statusElement.innerHTML = `<i class="fas fa-clock"></i> ${message}`;
        }
    }
    
    async downloadTicket() {
        try {
            // Generate and download ticket
            const response = await fetch('/generate-ticket', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    orderId: this.orderData.id,
                    userDetails: this.userDetails
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Download PDF ticket
                const link = document.createElement('a');
                link.href = data.ticketUrl;
                link.download = `ticket_${this.orderData.id}.pdf`;
                link.click();
            }
        } catch (error) {
            console.error('Ticket download error:', error);
        }
    }
}

// Initialize payment system
document.addEventListener('DOMContentLoaded', function() {
    // Get booking details from URL parameters or localStorage
    const urlParams = new URLSearchParams(window.location.search);
    const movieName = urlParams.get('movieName') || localStorage.getItem('movieName');
    const theaterName = urlParams.get('theaterName') || localStorage.getItem('theaterName');
    const showTime = urlParams.get('showTime') || localStorage.getItem('showTime');
    const seats = urlParams.get('seats') || localStorage.getItem('seats');
    const amount = urlParams.get('amount') || localStorage.getItem('amount') || '850';
    
    // User details (from auth)
    const userDetails = {
        name: localStorage.getItem('userName') || 'John Doe',
        email: localStorage.getItem('userEmail') || 'john@example.com',
        phone: localStorage.getItem('userPhone') || '+919876543210'
    };
    
    const movieDetails = {
        name: movieName,
        theater: theaterName,
        showTime: showTime,
        seats: seats
    };
    
    // Initialize payment system
    window.razorpayPayment = new RazorpayPayment();
    
    // Update UI with booking details
    updateBookingUI(movieDetails, userDetails, amount);
    
    // Setup payment button
    const payButton = document.querySelector('.confirm-btn');
    if (payButton) {
        payButton.addEventListener('click', async () => {
            const initialized = await window.razorpayPayment.initializePayment(
                movieDetails, 
                userDetails, 
                parseFloat(amount)
            );
            
            if (initialized) {
                window.razorpayPayment.openPaymentModal();
            }
        });
    }
    
    console.log('💳 Razorpay Payment System Initialized');
});

// Update UI with booking details
function updateBookingUI(movieDetails, userDetails, amount) {
    // Update movie name
    const movieNameElement = document.getElementById('movieName');
    if (movieNameElement) {
        movieNameElement.textContent = movieDetails.name;
    }
    
    // Update theater name
    const theaterNameElement = document.getElementById('theaterName');
    if (theaterNameElement) {
        theaterNameElement.textContent = movieDetails.theater;
    }
    
    // Update show time
    const showTimeElement = document.getElementById('showTime');
    if (showTimeElement) {
        showTimeElement.textContent = `Screen: AUDI 1, Time: ${movieDetails.showTime}`;
    }
    
    // Update seats
    const seatsElement = document.getElementById('selectedSeats');
    if (seatsElement) {
        seatsElement.textContent = movieDetails.seats;
    }
    
    // Update amount
    const amountElement = document.getElementById('totalAmount');
    if (amountElement) {
        amountElement.textContent = amount;
    }
    
    // Update seat chips
    const seats = movieDetails.seats.split(',').map(s => s.trim());
    const seatChip1 = document.getElementById('seatChip1');
    const seatChip2 = document.getElementById('seatChip2');
    const seatChip3 = document.getElementById('seatChip3');
    
    if (seatChip1 && seats[0]) seatChip1.textContent = seats[0];
    if (seatChip2 && seats[1]) seatChip2.textContent = seats[1];
    if (seatChip3 && seats[2]) seatChip3.textContent = seats[2];
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { RazorpayPayment };
}

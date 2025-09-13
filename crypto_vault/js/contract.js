// contract.js - CryptoVault Contract Integration
class CryptoVaultContract {
    constructor() {
        // Your deployed contract address on Avalanche Fuji
        this.contractAddress = "0x738ef9fe7ca3D75F95106DC6b380dDF6B0568A96";
        this.contract = null;
        this.signer = null;
        this.provider = null;
        
        // Contract ABI (Application Binary Interface)
        this.contractABI = [
            {
                "inputs": [],
                "stateMutability": "nonpayable",
                "type": "constructor"
            },
            {
                "anonymous": false,
                "inputs": [
                    {"indexed": true, "internalType": "address", "name": "owner", "type": "address"},
                    {"indexed": true, "internalType": "address", "name": "approved", "type": "address"},
                    {"indexed": true, "internalType": "uint256", "name": "tokenId", "type": "uint256"}
                ],
                "name": "Approval",
                "type": "event"
            },
            {
                "anonymous": false,
                "inputs": [
                    {"indexed": true, "internalType": "address", "name": "owner", "type": "address"},
                    {"indexed": true, "internalType": "address", "name": "operator", "type": "address"},
                    {"indexed": false, "internalType": "bool", "name": "approved", "type": "bool"}
                ],
                "name": "ApprovalForAll",
                "type": "event"
            },
            {
                "anonymous": false,
                "inputs": [
                    {"indexed": true, "internalType": "uint256", "name": "tokenId", "type": "uint256"},
                    {"indexed": false, "internalType": "string", "name": "title", "type": "string"},
                    {"indexed": false, "internalType": "string", "name": "receiptHash", "type": "string"},
                    {"indexed": false, "internalType": "address", "name": "uploader", "type": "address"},
                    {"indexed": false, "internalType": "uint256", "name": "timestamp", "type": "uint256"}
                ],
                "name": "ReceiptUploaded",
                "type": "event"
            },
            {
                "anonymous": false,
                "inputs": [
                    {"indexed": true, "internalType": "uint256", "name": "tokenId", "type": "uint256"},
                    {"indexed": false, "internalType": "address", "name": "verifier", "type": "address"}
                ],
                "name": "ReceiptVerified",
                "type": "event"
            },
            {
                "inputs": [
                    {"internalType": "string", "name": "_title", "type": "string"},
                    {"internalType": "string", "name": "_receiptHash", "type": "string"},
                    {"internalType": "string", "name": "_ipfsHash", "type": "string"}
                ],
                "name": "uploadReceipt",
                "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
                "stateMutability": "nonpayable",
                "type": "function"
            },
            {
                "inputs": [{"internalType": "uint256", "name": "_tokenId", "type": "uint256"}],
                "name": "verifyReceipt",
                "outputs": [],
                "stateMutability": "nonpayable",
                "type": "function"
            },
            {
                "inputs": [{"internalType": "uint256", "name": "_tokenId", "type": "uint256"}],
                "name": "getReceipt",
                "outputs": [
                    {
                        "components": [
                            {"internalType": "uint256", "name": "tokenId", "type": "uint256"},
                            {"internalType": "string", "name": "title", "type": "string"},
                            {"internalType": "string", "name": "receiptHash", "type": "string"},
                            {"internalType": "uint256", "name": "timestamp", "type": "uint256"},
                            {"internalType": "address", "name": "uploader", "type": "address"},
                            {"internalType": "string", "name": "ipfsHash", "type": "string"},
                            {"internalType": "bool", "name": "isVerified", "type": "bool"}
                        ],
                        "internalType": "struct CryptoVault.Receipt",
                        "name": "",
                        "type": "tuple"
                    }
                ],
                "stateMutability": "view",
                "type": "function"
            },
            {
                "inputs": [{"internalType": "address", "name": "_user", "type": "address"}],
                "name": "getUserReceipts",
                "outputs": [{"internalType": "uint256[]", "name": "", "type": "uint256[]"}],
                "stateMutability": "view",
                "type": "function"
            }
        ];
        
        // Avalanche Fuji network configuration
        this.network = {
            chainId: '0xA869', // 43113 in hex
            chainName: 'Avalanche Fuji Testnet',
            nativeCurrency: {
                name: 'AVAX',
                symbol: 'AVAX',
                decimals: 18,
            },
            rpcUrls: ['https://api.avax-test.network/ext/bc/C/rpc'],
            blockExplorerUrls: ['https://testnet.snowtrace.io/'],
        };
    }

    // Connect to MetaMask and switch to Avalanche Fuji
    async connectWallet() {
        if (typeof window.ethereum === 'undefined') {
            throw new Error('MetaMask not found. Please install MetaMask.');
        }

        try {
            // Request account access
            await window.ethereum.request({ method: 'eth_requestAccounts' });
            
            // Create provider and signer
            this.provider = new ethers.providers.Web3Provider(window.ethereum);
            this.signer = this.provider.getSigner();
            
            // Check if we're on the correct network
            const network = await this.provider.getNetwork();
            if (network.chainId !== 43113) {
                await this.switchToAvalancheFuji();
            }
            
            // Get user address
            const address = await this.signer.getAddress();
            console.log("Connected to:", address);
            
            // Initialize contract
            this.contract = new ethers.Contract(
                this.contractAddress,
                this.contractABI,
                this.signer
            );
            
            return address;
        } catch (error) {
            console.error("Failed to connect wallet:", error);
            throw error;
        }
    }

    // Switch to Avalanche Fuji network
    async switchToAvalancheFuji() {
        try {
            await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: this.network.chainId }],
            });
        } catch (switchError) {
            // This error code indicates that the chain has not been added to MetaMask
            if (switchError.code === 4902) {
                try {
                    await window.ethereum.request({
                        method: 'wallet_addEthereumChain',
                        params: [this.network],
                    });
                } catch (addError) {
                    throw addError;
                }
            } else {
                throw switchError;
            }
        }
    }

    // Upload receipt to blockchain
    async uploadReceiptToBlockchain(title, receiptHash, ipfsHash) {
        if (!this.contract) {
            throw new Error("Contract not initialized. Connect wallet first.");
        }

        try {
            const tx = await this.contract.uploadReceipt(title, receiptHash, ipfsHash, {
                gasLimit: 300000
            });
            
            console.log("Transaction sent:", tx.hash);
            
            // Wait for confirmation
            const receipt = await tx.wait();
            console.log("Receipt uploaded to blockchain:", receipt);
            
            return receipt;
        } catch (error) {
            console.error("Failed to upload receipt:", error);
            throw error;
        }
    }

    // Verify receipt on blockchain
    async verifyReceipt(tokenId) {
        if (!this.contract) {
            throw new Error("Contract not initialized. Connect wallet first.");
        }

        try {
            const tx = await this.contract.verifyReceipt(tokenId, {
                gasLimit: 100000
            });
            
            console.log("Verification transaction sent:", tx.hash);
            
            const receipt = await tx.wait();
            console.log("Receipt verified:", receipt);
            
            return receipt;
        } catch (error) {
            console.error("Failed to verify receipt:", error);
            throw error;
        }
    }

    // Generate hash for receipt (simple implementation)
    generateReceiptHash(title, timestamp) {
        const data = title + timestamp;
        return ethers.utils.keccak256(ethers.utils.toUtf8Bytes(data));
    }

    // Setup event listeners
    setupEventListeners() {
        if (window.ethereum) {
            window.ethereum.on('accountsChanged', (accounts) => {
                if (accounts.length === 0) {
                    this.contract = null;
                    this.signer = null;
                    location.reload();
                } else {
                    location.reload();
                }
            });

            window.ethereum.on('chainChanged', (chainId) => {
                location.reload();
            });
        }
    }
}

// Create global instance
const cryptoVault = new CryptoVaultContract();

// Export for use in HTML
window.cryptoVault = cryptoVault;

// Setup event listeners when page loads
document.addEventListener('DOMContentLoaded', () => {
    cryptoVault.setupEventListeners();
});
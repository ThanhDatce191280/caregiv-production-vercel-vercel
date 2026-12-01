/**
 * CareGiv Platform — Customer & Caregiver Wallet Service
 */
import api from '../utils/api';

export const walletService = {
  // Get customer wallet balance and transaction logs
  getCustomerWallet: async () => {
    return await api.get('/api/customer/wallet');
  },

  // Create VNPay Demo top-up URL
  topUpCustomerWallet: async (amount, bankCode = '') => {
    let url = `/api/customer/wallet/top-up-vnpay?amount=${amount}`;
    if (bankCode) {
      url += `&bank_code=${encodeURIComponent(bankCode)}`;
    }
    return await api.post(url);
  },

  // Get caregiver wallet balance (available, pending) & history
  getCaregiverWallet: async () => {
    return await api.get('/api/caregiver/wallet');
  },

  // Top up caregiver wallet balance
  topUpCaregiverWallet: async (amount) => {
    return await api.post('/api/caregiver/wallet/topup', { amount });
  },

  // Request caregiver payout withdrawal to Napas 24/7 bank account
  requestWithdrawal: async (withdrawalData) => {
    return await api.post('/api/caregiver/wallet/withdraw', withdrawalData);
  },
};

export default walletService;

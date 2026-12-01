/**
 * CareGiv Platform — Voucher Code Validation Service
 */
import api from '../utils/api';

export const voucherService = {
  // Validate voucher code and compute discount
  validateVoucher: async (code, orderAmount) => {
    return await api.post(`/api/vouchers/validate?code=${encodeURIComponent(code)}&order_amount=${orderAmount}`);
  },
};

export default voucherService;

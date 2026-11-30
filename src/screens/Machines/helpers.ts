import type { MachineRefundRequestInput, MachineServiceRequestInput } from '@/types';


const createServiceRequestBody = (body: MachineServiceRequestInput | MachineRefundRequestInput) => {
  const { phone, ...requestFields } = body;
  return phone?.trim() ? { ...requestFields, phone: phone.trim() } : requestFields;
};

const formatPurchaseDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const Helper = {
  createServiceRequestBody,
  formatPurchaseDate,
};

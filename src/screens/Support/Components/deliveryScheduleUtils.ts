export const formatOrderDate = (yymmdd: number | null) => {
  if (yymmdd === null) return 'Not scheduled';
  const date = String(yymmdd).padStart(6, '0');
  return `${date.slice(4, 6)}/${date.slice(2, 4)}/${date.slice(0, 2)}`;
};

export const isDeliveryEditable = (yymmdd: number | null): boolean => {
  if (yymmdd === null) return false;

  const date = String(yymmdd).padStart(6, '0');
  const year = 2000 + Number(date.slice(0, 2));
  const month = Number(date.slice(2, 4));
  const day = Number(date.slice(4, 6));
  const deliveryDate = new Date(Date.UTC(year, month - 1, day));
  if (
    deliveryDate.getUTCFullYear() !== year ||
    deliveryDate.getUTCMonth() !== month - 1 ||
    deliveryDate.getUTCDate() !== day
  ) {
    return false;
  }

  const today = new Date();
  const todayDate = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const daysUntilDelivery = (deliveryDate.getTime() - todayDate) / 86_400_000;
  return daysUntilDelivery > 3;
};

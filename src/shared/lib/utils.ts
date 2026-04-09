export const getTestNumbers = (count: number = 40): string[] => {
  return Array.from({ length: count }, (_, i) => String(i + 1));
};

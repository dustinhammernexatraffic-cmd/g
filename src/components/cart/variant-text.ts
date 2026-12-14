export const variantText = (v: Record<string, string>) => Object.entries(v).map(([k, x]) => `${k}: ${x}`).join(", ");

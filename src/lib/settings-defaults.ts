export type StoreSettings = {
  brandName: string;
  tagline: string;
  legalName: string;
  gstin: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  storeState: string;
  hours: string;
  instagram: string;
  facebook: string;
  pinterest: string;
  youtube: string;
  freeShippingOver: number;
  shippingStandard: number;
  shippingRemote: number;
  codEnabled: boolean;
  codFee: number;
  codLimit: number;
  returnDays: number;
  dispatchDays: string;
  sampleNotice: boolean;
};

// Money values are in paise. Everything here can be changed in Admin > Settings.
export const DEFAULT_SETTINGS: StoreSettings = {
  brandName: "Vaidurya",
  tagline: "Discover the Beauty of Nature, Crafted into Elegance.",
  legalName: "",
  gstin: "",
  email: "",
  phone: "",
  whatsapp: "",
  address: "",
  storeState: "Rajasthan",
  hours: "Monday to Saturday, 10 am to 7 pm",
  instagram: "",
  facebook: "",
  pinterest: "",
  youtube: "",
  freeShippingOver: 500000,
  shippingStandard: 15000,
  shippingRemote: 25000,
  codEnabled: true,
  codFee: 9900,
  codLimit: 5000000,
  returnDays: 10,
  dispatchDays: "2 to 4 working days",
  sampleNotice: true,
};

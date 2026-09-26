export interface BrandOption {
  value: string;
  enName: string;
  faName: string;
  monogram: string;
  image?: string;
  count?: number;
}

export interface ColorOption {
  value: string;
  label: string;
  swatch: string;
  isLight?: boolean;
  count?: number;
}

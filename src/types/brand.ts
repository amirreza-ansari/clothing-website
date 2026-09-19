export interface Brand {
  id: string;
  /** Stable product/filter value. Display names can change independently. */
  name: string;
  label: string;
  image: string;
  categoryIds: string[];
  showOnHome: boolean;
  active: boolean;
  order: number;
}
export interface BrandCategory { id: string; name: string; slug?: string; parentId: string | null }

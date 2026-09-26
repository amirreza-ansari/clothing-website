import "server-only";
import type { PipelineStage, QueryFilter } from "mongoose";
import { ProductModel, type ProductDocument } from "@/models/Product";
import { colorOption } from "@/lib/product-colors";
import { configureProperties, propertyLabel, SPEC_FIELDS, type CatalogFilterMeta, type CategoryFilterSettings, type PropertyFacet } from "./filter-config";

const text = (input: unknown) => ({ $trim: { input: { $convert: { input, to: "string", onError: "", onNull: "" } } } });

// The same entries drive both option discovery and matching, including label/value pairing.
export const CATALOG_SPEC_EXPRESSION = {
  $filter: {
    input: { $setUnion: [
      Object.keys(SPEC_FIELDS).map((field) => ({ key: `spec:${field}`, value: ["ram", "screenSize"].includes(field)
        ? { $cond: [{ $gt: [`$specs.${field}`, 0] }, text(`$specs.${field}`), ""] } : text(`$specs.${field}`) })),
      { $map: { input: { $ifNull: ["$specs.attributes", []] }, as: "attribute", in: {
        key: { $concat: ["attribute:", text("$$attribute.label")] }, value: text("$$attribute.value"),
      } } },
    ] },
    as: "entry", cond: { $and: [{ $ne: ["$$entry.value", ""] }, { $ne: ["$$entry.key", "attribute:"] }] },
  },
};

export async function discoverCatalogFilters(query: QueryFilter<ProductDocument>, finalPrice: object, settings?: CategoryFilterSettings): Promise<CatalogFilterMeta> {
  const result = await ProductModel.aggregate<{
    prices: { min: number; max: number }[];
    brands: { _id: string; count: number; name: string }[];
    colors: { _id: string; count: number }[];
    properties: { _id: { key: string; value: string }; count: number }[];
  }>([
    { $match: query },
    { $facet: {
      prices: [{ $group: { _id: null, min: { $min: finalPrice }, max: { $max: finalPrice } } }],
      brands: [
        { $group: { _id: { $toLower: text("$brand") }, name: { $first: text("$brand") }, count: { $sum: 1 } } },
        { $match: { _id: { $ne: "" } } }, { $sort: { count: -1, _id: 1 } },
      ],
      colors: [
        { $project: { colors: { $setUnion: [{ $map: { input: { $ifNull: ["$colors", []] }, as: "color", in: { $toLower: text("$$color") } } }, []] } } },
        { $unwind: "$colors" }, { $match: { colors: { $ne: "" } } },
        { $group: { _id: "$colors", count: { $sum: 1 } } }, { $sort: { count: -1, _id: 1 } },
      ],
      properties: [
        { $project: { entries: CATALOG_SPEC_EXPRESSION } }, { $unwind: "$entries" },
        { $group: { _id: "$entries", count: { $sum: 1 } } }, { $sort: { "_id.key": 1, "_id.value": 1 } },
      ],
    } },
  ] as PipelineStage[]);
  const data = result[0];
  const groups = new Map<string, PropertyFacet>();
  for (const { _id: { key, value }, count } of data?.properties ?? []) {
    if (!groups.has(key)) groups.set(key, { key, label: propertyLabel(key), options: [] });
    const label = key === "spec:ram" ? `${Number(value).toLocaleString("fa-IR")} گیگابایت`
      : key === "spec:screenSize" ? `${Number(value).toLocaleString("fa-IR")} اینچ` : value;
    groups.get(key)!.options.push({ value, label, count });
  }
  const properties = [...groups.values()];
  properties.forEach((facet) => facet.options.sort((a, b) => a.value.localeCompare(b.value, "fa", { numeric: true })));
  return {
    minAvailablePrice: data?.prices[0]?.min ?? 0, maxAvailablePrice: data?.prices[0]?.max ?? 0,
    availableBrands: (data?.brands ?? []).map(({ _id, name, count }) => ({ slug: _id, name, count })),
    colors: (data?.colors ?? []).map(({ _id, count }) => ({ ...colorOption(_id), count })),
    properties: configureProperties(properties, settings),
  };
}

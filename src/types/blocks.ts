export type ShapeKind = "rect" | "rounded" | "circle" | "diamond" | "pill" | "callout";

export interface ChartDatum {
  label: string;
  value: number;
}

export interface ChartConfig {
  type: "bar" | "line" | "area" | "pie";
  title: string;
  data: ChartDatum[];
  color: string;
}

export interface InfographicItem {
  metric: string;
  label: string;
  detail: string;
}

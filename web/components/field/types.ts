import type { Domain, Facet } from "@tephra/core/schema";
import type { Wedge } from "../../lib/layout";

/** The static shape of the field: where nodes sit and what connects them. */
export interface FieldGraph {
  nodes: FieldNode[];
  edges: FieldEdge[];
  wedges: Wedge[];
}

export interface FieldNode {
  id: string;
  label: string;
  name: string;
  ring: number;
  domain: Domain | null;
  kind: string;
  /** Central criticality, 1 to 5. */
  crit: number;
  x: number;
  z: number;
  angle: number;
}

export interface FieldEdge {
  from: number;
  to: number;
  facet: Facet;
  /** The failure it causes in `to`, when that is the other facet (forgery that exposes secrets). */
  as?: Facet;
  /** Central weight, 0 to 1. */
  w: number;
  /** A primitive feeding a protocol through its configurations (not an explicit edge). */
  implicit?: boolean;
}

/** One scenario's trajectories, month by month, for drawing. */
export interface FieldRun {
  key: string;
  months: number;
  EC: Float32Array[];
  EA: Float32Array[];
  /** Either failure, before remediation. */
  V: Float32Array[];
  R: Float32Array[];
  X: Float32Array;
  origins: number[];
  arrival: number[];
  peak: number[];
  publicMonth: number;
  fixMonth: number;
}

/** Sample a series at a fractional month. */
export function at(series: ArrayLike<number>, month: number): number {
  const n = series.length;
  if (month <= 0) return series[0] as number;
  if (month >= n - 1) return series[n - 1] as number;
  const lo = Math.floor(month);
  const a = series[lo] as number;
  return a + ((series[lo + 1] as number) - a) * (month - lo);
}

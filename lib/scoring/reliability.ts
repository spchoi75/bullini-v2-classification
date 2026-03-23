import type { Pass1Output, Pass2Output } from "@/lib/schema/classification";

export function calculateReliability(
  pass1: Pass1Output,
  pass2: Pass2Output
): { score: number; grade: "clear" | "conditional" | "manual_review" } {
  const c1 = Math.max(pass1.axis1.confirmed, pass1.axis1.institutional, pass1.axis1.rumor);
  const c2 = Math.max(pass2.axis2.immediate, pass2.axis2.monitoring, pass2.axis2.deepResearch);
  const c3 = Math.max(pass2.axis3.stock, pass2.axis3.sector, pass2.axis3.system);
  const c4 = Math.max(
    pass2.axis4.immediate,
    pass2.axis4.shortTerm,
    pass2.axis4.midTerm,
    pass2.axis4.longTerm
  );
  const c5 = Math.max(
    pass1.axis5.consensus,
    pass1.axis5.slightDeviation,
    pass1.axis5.majorDeviation,
    pass1.axis5.unexpected
  );

  const product = c1 * c2 * c3 * c4 * c5;
  const score = Math.round(Math.pow(product, 0.2) * 100) / 100;

  const grade =
    score >= 0.7 ? "clear" : score >= 0.5 ? "conditional" : "manual_review";

  return { score, grade };
}

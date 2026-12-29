// The case describes separate observations. A common point or order number alone
// cannot establish that a test exercised the same path as an earlier finding.
const evidence = {
  "G1-H":       { path:"primary", files:["T","L1"] },
  "G1-S":       { path:"search", files:["T","S"] },
  N1a:          { path:"stored", files:["L1","D1"] },
  N1b:          { path:"retry", files:["D1","L1"] },
  "N2-Neu":     { path:"newMessage", files:["D2","L2"] },
  "N2-Alt":     { path:"migration", files:["M2","D2","L2"] },
  "N2-Lokal":   { path:"localWorker", files:["J","D2","L2"] },
  "N2-Parallel":{ path:"parallel", files:["J","D2","L2"] },
  "N2-E":       { path:"inputAck", files:["P","D2","L2"] },
  "N3-M":       { path:"migration", files:["M3"] },
  "N3-L":       { path:"stored", files:["L3"] },
  "N3-W":       { path:"retry", files:["D3","L3"] },
  "N3-P":       { path:"parallel", files:["D3","L3"] },
  "N3-E":       { path:"inputAck", files:["P","D3","L3"] },
  "N3-F":       { path:"retryAck", files:["J","D3","L3"] },
  "N3-Z":       { path:"deadline", files:["L","L3"] },
  "N3-S":       { path:"search", files:["S","L3"] },
  Z3:           { path:"tile", files:["B"] },
} as const;

export type FindingPath = (typeof evidence)[keyof typeof evidence]["path"];
export const paths: FindingPath[] = [...new Set(Object.values(evidence).map(e => e.path))];

export function testBasis(test:string) {
  const basis = evidence[test as keyof typeof evidence];
  const covered: FindingPath[] = [basis.path];
  if (test === "N2-Alt") covered.push("stored","retry");
  if (test === "N3-L") covered.push("primary");
  if (test === "N3-W") covered.push("newMessage");
  return { covered, required:[...basis.files] as string[] };
}

export const services = [
  ["Fuel delivery", "Choose petrol or diesel by litre or budget.", 99],
  ["Vehicle towing", "Move a disabled vehicle to a workshop.", 550],
  ["Flat tyre", "Repair a puncture or fit your spare.", 150],
  ["Battery assistance", "Request a jump-start or battery replacement.", 249],
  ["Mechanical breakdown", "Get an on-site diagnosis and minor repairs.", 350],
  ["Vehicle lockout", "Arrange access after an ownership check.", 399],
  ["EV assistance", "Find charging support or an EV recovery truck.", 450],
  ["Accident recovery", "Arrange vehicle recovery once everyone is safe.", 650],
  ["Scheduled servicing", "Plan a maintenance visit for your vehicle.", 500],
];
export function estimate(service, km, amount, unit, fuel) {
  if (!services[service] || !Number.isFinite(km) || km < 0 || km > 20)
    throw Error("Invalid trip");
  const rate = fuel === "Petrol" ? 95 : 88;
  const base = services[service][2];
  const distance = Math.round(km * 15);
  const materials =
    service === 0 ? Math.round(unit === "L" ? amount * rate : amount) : 0;
  if (!Number.isFinite(materials) || materials < 0 || materials > 5000)
    throw Error("Invalid amount");
  return { base, distance, materials, total: base + distance + materials };
}

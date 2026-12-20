export const HdlLanguage = {
  keywords: ["CHIP", "CPU", "IN", "OUT", "PARTS", "BUILTIN", "CLOCKED"],

  chips: [
    "Nand",
    "Not",
    "Not16",
    "And",
    "And16",
    "Or",
    "Or16",
    "Or8Way",
    "XOr",
    "XOr16",
    "Xor",
    "Xor16",
    "Mux",
    "Mux16",
    "Mux4Way16",
    "Mux8Way16",
    "DMux",
    "DMux4Way",
    "DMux8Way",
    "HalfAdder",
    "FullAdder",
    "Add16",
    "Inc16",
    "ALU",
    "ALUNoStat",
    "DFF",
    "Bit",
    "Register",
    "ARegister",
    "DRegister",
    "PC",
    "RAM8",
    "RAM64",
    "RAM512",
    "RAM4K",
    "RAM16K",
    "ROM32K",
    "Screen",
    "Keyboard",
    "CPU",
    "Computer",
    "Memory",
    "ARegister",
    "DRegister",
  ],
};

export const HdlSignatures: Record<string, string> = {
  Add16: "Add16(a= , b= , out= );",
  ALU: "ALU(x= , y= , zx= , nx= , zy= , ny= , f= , no= , out= , zr= , ng= );",
  And: "And(a= , b= , out= );",
  And16: "And16(a= , b= , out= );",
  ARegister: "ARegister(in= , load= , out= );",
  Bit: "Bit(in= , load= , out= );",
  CPU: "CPU(inM= , instruction= , reset= , outM= , writeM= , addressM= , pc= );",
  DFF: "DFF(in= , out= );",
  DMux: "DMux(in= , sel= , a= , b= );",
  DMux4Way: "DMux4Way(in= , sel= , a= , b= , c= , d= );",
  DMux8Way: "DMux8Way(in= , sel= , a= , b= , c= , d= , e= , f= , g= , h= );",
  DRegister: "DRegister(in= , load= , out= );",
  HalfAdder: "HalfAdder(a= , b= , sum= , carry= );",
  FullAdder: "FullAdder(a= , b= , c= , sum= , carry= );",
  Inc16: "Inc16(in= , out= );",
  Keyboard: "Keyboard(out= );",
  Memory: "Memory(in= , load= , address= , out= );",
  Mux: "Mux(a= , b= , sel= , out= );",
  Mux16: "Mux16(a= , b= , sel= , out= );",
  Mux4Way16: "Mux4Way16(a= , b= , c= , d= , sel= , out= );",
  Mux8Way16: "Mux8Way16(a= , b= , c= , d= , e= , f= , g= , h= , sel= , out= );",
  Nand: "Nand(a= , b= , out= );",
  Not16: "Not16(in= , out= );",
  Not: "Not(in= , out= );",
  Or: "Or(a= , b= , out= );",
  Or8Way: "Or8Way(in= , out= );",
  Or16: "Or16(a= , b= , out= );",
  PC: "PC(in= , load= , inc= , reset= , out= );",
  RAM8: "RAM8(in= , load= , address= , out= );",
  RAM64: "RAM64(in= , load= , address= , out= );",
  RAM512: "RAM512(in= , load= , address= , out= );",
  RAM4K: "RAM4K(in= , load= , address= , out= );",
  RAM16K: "RAM16K(in= , load= , address= , out= );",
  Register: "Register(in= , load= , out= );",
  ROM32K: "ROM32K(address= , out= );",
  Screen: "Screen(in= , load= , address= , out= );",
  Xor: "Xor(a= , b= , out= );",
};

const BuiltinChips = [...HdlLanguage.chips];
const BuiltinSignatures = { ...HdlSignatures };

let customChipsAdded = false;

export function registerCustomChip(name: string, signature: string) {
  // Prevent re-registering the built-in chips or overriding them
  if (BuiltinChips.includes(name)) {
    return false;
  }

  let changed = false;
  const chips = HdlLanguage.chips;

  if (!chips.includes(name)) {
    chips.push(name);
    changed = true;
  }
  if (HdlSignatures[name] !== signature) {
    HdlSignatures[name] = signature;
    changed = true;
  }

  if (changed) {
    customChipsAdded = true;
  }
  return changed;
}

export function resetCustomChips() {
  // No custom chips, just return
  if (!customChipsAdded) {
    return false;
  }

  HdlLanguage.chips = [...BuiltinChips];

  // Reset Signatures
  const currentKeys = Object.keys(HdlSignatures);
  for (const key of currentKeys) {
    delete HdlSignatures[key];
  }
  Object.assign(HdlSignatures, BuiltinSignatures);

  customChipsAdded = false;

  return true;
}

const positionThemes = [
  { bg: "bg-[#f7efd8]", text: "text-[#775d20]", border: "border-[#e9dcae]" },
  { bg: "bg-[#eaf3ed]", text: "text-[#245a42]", border: "border-[#cbded1]" },
  { bg: "bg-[#f0f0e9]", text: "text-[#555c48]", border: "border-[#dddfcf]" },
];
export function getThemeForIndex(index: number) {
  return positionThemes[index % positionThemes.length]!;
}

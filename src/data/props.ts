export interface PropDefinition {
  id: string;
  name: {
    pt: string;
    en: string;
  };
  imageUrl: string;
  accentColor: string;
}

export const PROPS: PropDefinition[] = [
  {
    id: "santa-cat",
    name: { pt: "Gato de Gorro", en: "Santa Cat" },
    imageUrl: "/props/santa-cat.svg",
    accentColor: "#fb923c",
  },
  {
    id: "elf",
    name: { pt: "Duende", en: "Christmas Elf" },
    imageUrl: "/props/elf.svg",
    accentColor: "#16a34a",
  },
  {
    id: "candy-cane",
    name: { pt: "Bengala Doce", en: "Candy Cane" },
    imageUrl: "/props/candy-cane.svg",
    accentColor: "#dc4848",
  },
  {
    id: "snowman",
    name: { pt: "Boneco de Neve", en: "Snowman" },
    imageUrl: "/props/snowman.svg",
    accentColor: "#e2e8f0",
  },
  {
    id: "reindeer",
    name: { pt: "Rena", en: "Reindeer" },
    imageUrl: "/props/reindeer.svg",
    accentColor: "#d97706",
  },
  {
    id: "gingerbread",
    name: { pt: "Biscoito", en: "Gingerbread" },
    imageUrl: "/props/gingerbread.svg",
    accentColor: "#b45309",
  },
  {
    id: "gift-box",
    name: { pt: "Presente", en: "Gift Box" },
    imageUrl: "/props/gift-box.svg",
    accentColor: "#c83737",
  },
  {
    id: "jingle-bell",
    name: { pt: "Sino Dourado", en: "Jingle Bell" },
    imageUrl: "/props/jingle-bell.svg",
    accentColor: "#e8b85b",
  },
  {
    id: "penguin",
    name: { pt: "Pinguim", en: "Cozy Penguin" },
    imageUrl: "/props/penguin.svg",
    accentColor: "#60a5fa",
  },
  {
    id: "mini-santa",
    name: { pt: "Mini Papai Noel", en: "Mini Santa" },
    imageUrl: "/props/mini-santa.svg",
    accentColor: "#ef4444",
  },
  {
    id: "ornament",
    name: { pt: "Bola de Natal", en: "Ornament" },
    imageUrl: "/props/ornament.svg",
    accentColor: "#f87171",
  },
  {
    id: "stocking",
    name: { pt: "Meia de Natal", en: "Stocking" },
    imageUrl: "/props/stocking.svg",
    accentColor: "#c83737",
  },
];

export function getPropById(id: string): PropDefinition {
  return PROPS.find((p) => p.id === id) ?? PROPS[0];
}

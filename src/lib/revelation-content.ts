import type { LawEpisode } from "./law-content";

const episodes: LawEpisode[] = [
  { start: 1, end: 3, title: "A Vision of Christ and Letters to Seven Churches", summary: "John sees the risen Christ and writes messages to seven congregations, praising faithfulness and calling communities to repent and endure.", lesson: "Each church is known in its particular situation and called to listen, overcome and remain faithful." },
  { start: 4, end: 7, title: "The Throne, the Scroll and the Lamb", summary: "A heavenly throne room centers worship on God. The Lamb opens the sealed scroll, and visions portray upheaval and a multitude before the throne.", lesson: "The Lamb’s victory reframes power and offers hope to people facing suffering." },
  { start: 8, end: 14, title: "Trumpets, Witness and the Dragon", summary: "Trumpet visions intensify, two witnesses testify, and symbolic scenes show a woman, a dragon and the Lamb with his people.", lesson: "The visions call readers to discern oppressive power and remain loyal to God and the Lamb." },
  { start: 15, end: 22, title: "Babylon Falls and All Things Are Made New", summary: "Judgment falls on Babylon, the Lamb’s victory is celebrated, and John sees a new heaven, a new earth and the holy city.", lesson: "The final vision promises an end to death and grief and invites the thirsty to receive life." },
];

export const revelationContent = {
  Revelation: {
    description: "Apocalyptic visions unveil the Lamb’s victory, challenge imperial power and promise a renewed creation.",
    episodes,
  },
};

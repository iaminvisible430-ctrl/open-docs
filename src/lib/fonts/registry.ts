import { FontDefinition } from "@/types/fonts";

export const SOLAIMAN_LIPI_CDN = "https://fonts.maateen.me/solaiman-lipi/font.css";

export const BENGALI_FONTS: FontDefinition[] = [
  { family: "SolaimanLipi", label: "SolaimanLipi (সোলাইমান লিপি)", category: "sans-serif", script: "bengali", source: "maateen", cdnUrl: SOLAIMAN_LIPI_CDN },
  { family: "Hind Siliguri", label: "Hind Siliguri (হিন্দ শিলিগুড়ি)", category: "sans-serif", script: "bengali", source: "google", weights: [300, 400, 500, 600, 700] },
  { family: "Noto Sans Bengali", label: "Noto Sans Bengali (নোটো স্যান্স)", category: "sans-serif", script: "bengali", source: "google", weights: [300, 400, 500, 600, 700] },
  { family: "Noto Serif Bengali", label: "Noto Serif Bengali (নোটো সেরিফ)", category: "serif", script: "bengali", source: "google", weights: [400, 500, 600, 700] },
  { family: "Tiro Bangla", label: "Tiro Bangla (তিরো বাংলা)", category: "serif", script: "bengali", source: "google", weights: [400] },
  { family: "Anek Bangla", label: "Anek Bangla (অনেক বাংলা)", category: "sans-serif", script: "bengali", source: "google", weights: [300, 400, 500, 600, 700] },
  { family: "Baloo Da 2", label: "Baloo Da 2 (বালু দা ২)", category: "display", script: "bengali", source: "google", weights: [400, 500, 600, 700] },
  { family: "Galada", label: "Galada (গলদা)", category: "handwriting", script: "bengali", source: "google", weights: [400] },
  { family: "Mina", label: "Mina (মিনা)", category: "sans-serif", script: "bengali", source: "google", weights: [400, 700] },
  { family: "Atma", label: "Atma (আত্মা)", category: "handwriting", script: "bengali", source: "google", weights: [400, 500, 600, 700] },
  { family: "Alkatra", label: "Alkatra (আলকাতরা)", category: "display", script: "bengali", source: "google", weights: [400, 500, 600, 700] },
];

const ENGLISH_FONT_NAMES: Array<[string, FontDefinition["category"]]> = [
  ["Inter", "sans-serif"], ["Roboto", "sans-serif"], ["Open Sans", "sans-serif"], ["Lato", "sans-serif"],
  ["Montserrat", "sans-serif"], ["Poppins", "sans-serif"], ["Source Sans 3", "sans-serif"], ["Nunito", "sans-serif"],
  ["Nunito Sans", "sans-serif"], ["Raleway", "sans-serif"], ["Ubuntu", "sans-serif"], ["Rubik", "sans-serif"],
  ["Work Sans", "sans-serif"], ["DM Sans", "sans-serif"], ["Plus Jakarta Sans", "sans-serif"], ["Manrope", "sans-serif"],
  ["Figtree", "sans-serif"], ["Outfit", "sans-serif"], ["Lexend", "sans-serif"], ["Quicksand", "sans-serif"],
  ["Karla", "sans-serif"], ["Mulish", "sans-serif"], ["Fira Sans", "sans-serif"], ["PT Sans", "sans-serif"],
  ["Noto Sans", "sans-serif"], ["Cabin", "sans-serif"], ["Barlow", "sans-serif"], ["Heebo", "sans-serif"],
  ["IBM Plex Sans", "sans-serif"], ["Josefin Sans", "sans-serif"], ["Dosis", "sans-serif"], ["Titillium Web", "sans-serif"],
  ["Hind", "sans-serif"], ["Oxygen", "sans-serif"], ["Varela Round", "sans-serif"], ["Kanit", "sans-serif"],
  ["Mukta", "sans-serif"], ["Asap", "sans-serif"], ["Catamaran", "sans-serif"], ["Exo 2", "sans-serif"],
  ["Maven Pro", "sans-serif"], ["Signika", "sans-serif"], ["Overpass", "sans-serif"], ["Assistant", "sans-serif"],
  ["Space Grotesk", "sans-serif"], ["Albert Sans", "sans-serif"], ["Urbanist", "sans-serif"], ["Sora", "sans-serif"],
  ["Epilogue", "sans-serif"], ["Red Hat Display", "sans-serif"], ["Be Vietnam Pro", "sans-serif"], ["Instrument Sans", "sans-serif"],
  ["Onest", "sans-serif"], ["Public Sans", "sans-serif"], ["Jost", "sans-serif"], ["Questrial", "sans-serif"],
  ["Archivo", "sans-serif"], ["Syne", "display"], ["Bebas Neue", "display"], ["Oswald", "display"],
  ["Righteous", "display"], ["Lobster", "display"], ["Abril Fatface", "display"], ["Comfortaa", "display"],
  ["Fredoka", "display"], ["Anton", "display"], ["Archivo Black", "display"], ["Staatliches", "display"],
  ["Playfair Display", "serif"], ["Merriweather", "serif"], ["Lora", "serif"], ["PT Serif", "serif"],
  ["Noto Serif", "serif"], ["EB Garamond", "serif"], ["Libre Baskerville", "serif"], ["Crimson Pro", "serif"],
  ["Cormorant Garamond", "serif"], ["Source Serif 4", "serif"], ["Bitter", "serif"], ["Spectral", "serif"],
  ["Arvo", "serif"], ["Cardo", "serif"], ["Domine", "serif"], ["Fraunces", "serif"],
  ["Gelasio", "serif"], ["IBM Plex Serif", "serif"], ["Literata", "serif"], ["Newsreader", "serif"],
  ["Rokkitt", "serif"], ["Tinos", "serif"], ["Vollkorn", "serif"], ["Zilla Slab", "serif"],
  ["Instrument Serif", "serif"], ["Alegreya", "serif"], ["Amiri", "serif"], ["Bodoni Moda", "serif"],
  ["Fira Code", "monospace"], ["JetBrains Mono", "monospace"], ["Source Code Pro", "monospace"], ["IBM Plex Mono", "monospace"],
  ["Roboto Mono", "monospace"], ["Space Mono", "monospace"], ["Inconsolata", "monospace"], ["Ubuntu Mono", "monospace"],
  ["Dancing Script", "handwriting"], ["Pacifico", "handwriting"], ["Caveat", "handwriting"], ["Great Vibes", "handwriting"],
  ["Shadows Into Light", "handwriting"], ["Satisfy", "handwriting"], ["Kalam", "handwriting"], ["Patrick Hand", "handwriting"],
];

export const ENGLISH_FONTS: FontDefinition[] = ENGLISH_FONT_NAMES.map(([family, category]) => ({
  family,
  label: family,
  category,
  script: "latin",
  source: "google",
  weights: category === "display" || category === "handwriting" ? [400, 700] : [400, 500, 600, 700],
}));

export const ALL_FONTS: FontDefinition[] = [...BENGALI_FONTS, ...ENGLISH_FONTS];

export function findFont(family: string): FontDefinition | undefined {
  return ALL_FONTS.find((f) => f.family.toLowerCase() === family.toLowerCase());
}

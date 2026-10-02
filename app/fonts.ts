import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono, Roboto } from "next/font/google";

// Display loads as a variable font with the opsz axis so headlines can use
// 'opsz' 96, as in the reference. Weights 500-700 sit inside its range.
export const display = Bricolage_Grotesque({ subsets: ["latin"], axes: ["opsz"], variable: "--font-display" });
export const body = Instrument_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body" });
export const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-mono" });
// Google's sign-in button rules ask for Google Sans, falling back to Roboto 500.
export const roboto = Roboto({ subsets: ["latin"], weight: ["500"], variable: "--font-roboto" });

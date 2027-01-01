import { o, c, INK } from "./ink.js";
// a stand-in until this face is drawn
export const frame = [20, 10, 200], back = "#5d4183";
export const draw = m => o("M40 300C50 220 80 200 120 200S190 220 200 300Z", "#7b5fa2") + c(120, 110, 70, "#e0bf9c", true) + c(95, 105, 7, INK) + c(145, 105, 7, INK);

// The battle screen: the table face to face. The lords stand in niches as painted busts, and lean forward when their cards turn.
import { mountTable } from "./table.js";
import { Board } from "./board.js";

export const screens = { battle: (root, app, params) => mountTable(root, app, params, Board) };

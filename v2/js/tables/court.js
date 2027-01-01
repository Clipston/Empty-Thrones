// Court: the classic table, face to face. The lords stand in niches as painted busts, and lean forward when their cards turn.
import { mountTable } from "../table.js";
import { Board } from "../board.js";

class Court extends Board {
  constructor(t, root) { super(t, root); this.kind = "ct"; this.crop = "bust"; }
}
export const battle = (root, app, params) => mountTable(root, app, params, Court);

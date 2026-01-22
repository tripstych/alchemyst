import { Schema, type } from "@colyseus/schema";

import { TileGrid } from "./TileGrid";
export class MyState extends Schema {

  @type(TileGrid) viewMap: TileGrid;
  @type(TileGrid) map: TileGrid;


}

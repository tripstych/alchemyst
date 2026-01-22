import { ArraySchema, MapSchema, Schema, type } from "@colyseus/schema";
import { TileGrid, Tile } from "./TileGrid2D";
import { Player, EntityObject } from "./EntityObject";


export class GameData extends Schema {
}

export class MyRoomState extends Schema {
  @type(TileGrid) map:TileGrid; 
  @type(TileGrid) viewMap:TileGrid; 
  // @type(GameData) data:GameData = new GameData();
  // @type(MapSchema) data:MapSchema<string> = new MapSchema();
  // constructor() { super(); }
}
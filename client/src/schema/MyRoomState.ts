import { Schema, type } from "@colyseus/schema";
import { Graph, Cell } from "./Graph";


export class MyRoomState extends Schema {
  @type(Graph) map!: Graph; 
  @type(Graph) viewMap!: Graph; 
  
  constructor() {
    super();
  }
}
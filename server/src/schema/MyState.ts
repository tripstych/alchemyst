import { Schema, type } from "@colyseus/schema";

import { Graph } from "./Graph";
export class MyState extends Schema {

  @type(Graph) viewMap: Graph;
  /* we don't need this serialized, only the viewMap */
  map: Graph;

}

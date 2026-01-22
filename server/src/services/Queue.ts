import { EntityObject } from "../schema/EntityObject";
import { MyState } from "../schema/MyState";
import { TileGrid } from "../schema/TileGrid";

const INTERVAL = 50;//ms;
export class Queue {
    constructor() { }

    static init(state:MyState,player:EntityObject) {
        setInterval(()=>{
            state.viewMap=state.viewMap;
            // TileGrid.copyView(state.map, state.viewMap, player.x, player.y);
        }, INTERVAL);
    }

}
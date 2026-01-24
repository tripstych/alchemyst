// TODO - integrate
import { EntityObject } from "../schema/EntityObject";
import { MyState } from "../schema/MyState";
import { Graph } from "../schema/Graph";

const INTERVAL = 50;//ms;
export class Queue {
    constructor() { }

    static init(state:MyState,player:EntityObject) {
        setInterval(()=>{
            state.viewMap=state.viewMap;
            // Graph.createView(state.map, state.viewMap, player.x, player.y);
        }, INTERVAL);
    }

}
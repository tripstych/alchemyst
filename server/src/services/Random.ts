import { Random as RandomJS, MersenneTwister19937 } from "random-js";

import { GameConfig } from "../config/GameConfig";

export class Random extends RandomJS {
    constructor() {
        super(Random.engine());
    }

    private static  _engine = MersenneTwister19937.seed(GameConfig.gameSeed);
    static engine() {
        return this._engine;
    }
}